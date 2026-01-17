"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Star, MapPin, Clock, ArrowLeft, MessageCircle, Coffee, Sun, Moon, Calendar } from "lucide-react";
import { format, addDays } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Header } from "@/components/layout/header";
import { MenuDetailDialog, type BrowseMenu, mealTypeConfig } from "@/components/common/menu-card";
import { PageLoading } from "@/components/common/loading";
import { EmptyState } from "@/components/common/empty-state";
import { PhoneRequiredModal } from "@/components/common/phone-required-modal";
import { AddressSelectionDialog } from "@/components/common/address-selection-dialog";
import { formatRelativeTime, getInitials, formatCurrency } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import Link from "next/link";
import { toast } from "sonner";

interface MenuImage {
  id: string;
  imageUrl: string;
}

interface Menu {
  id: string;
  name: string;
  description?: string;
  price: number;
  mealType: "breakfast" | "lunch" | "dinner";
  isAvailable: boolean;
  images?: MenuImage[];
}

interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user: { name?: string; profilePicture?: string } | null;
}

interface Kitchen {
  id: string;
  title: string;
  description?: string;
  profilePicture?: string;
  region: string;
  city: string;
  avgRating: number;
  reviewCount: number;
  menus: Menu[];
  reviews: Review[];
}

interface Address {
  id: string;
  name: string;
  flatHouseNo: string;
  localityName: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export default function KitchenDetailPage({ params }: { params: { id: string } }) {
  const { user, loading: authLoading } = useAuth();
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [loading, setLoading] = useState(true);
  
  // For MenuDetailDialog
  const [selectedMenu, setSelectedMenu] = useState<BrowseMenu | null>(null);
  const [showMenuDetail, setShowMenuDetail] = useState(false);
  
  // Address selection
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [showAddressDialog, setShowAddressDialog] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  useEffect(() => {
    const fetchKitchen = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/kitchens/${params.id}`);
        const data = await response.json();
        if (data.success) {
          setKitchen(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch kitchen:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchKitchen();
  }, [params.id]);

  useEffect(() => {
    if (user) {
      fetchAddresses();
    }
  }, [user]);

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const response = await fetch("/api/users/addresses");
      const data = await response.json();
      if (data.success) {
        setAddresses(data.data);
        const defaultAddress = data.data.find((a: Address) => a.isDefault);
        if (defaultAddress) {
          setSelectedAddress(defaultAddress);
        } else if (data.data.length > 0) {
          setSelectedAddress(data.data[0]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch addresses:", error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handlePreOrder = (menu: Menu) => {
    if (!user) {
      toast.error("Please login to place a pre-order");
      return;
    }
    
    if (!selectedAddress) {
      setShowAddressDialog(true);
      return;
    }

    if (!kitchen) return;

    // Convert Menu to BrowseMenu format
    const browseMenu: BrowseMenu = {
      scheduleId: "", // Will be set when user selects a date
      availableDate: format(addDays(new Date(), 1), "yyyy-MM-dd"), // Default to tomorrow
      currentOrders: 0,
      slotsRemaining: null,
      menu: {
        id: menu.id,
        name: menu.name,
        description: menu.description,
        price: menu.price,
        mealType: menu.mealType,
        images: menu.images?.map(img => ({ id: img.id, imageUrl: img.imageUrl })) || [],
      },
      kitchen: {
        id: kitchen.id,
        title: kitchen.title,
        profilePicture: kitchen.profilePicture,
        city: kitchen.city,
        region: kitchen.region,
        avgRating: kitchen.avgRating,
        reviewCount: kitchen.reviewCount,
      },
    };

    setSelectedMenu(browseMenu);
    setShowMenuDetail(true);
  };

  const handleAddressSelect = (address: Address) => {
    setSelectedAddress(address);
    setShowAddressDialog(false);
  };

  const handleOrderSuccess = () => {
    toast.success("Pre-order sent successfully! The kitchen will confirm your order soon.");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageLoading />
      </div>
    );
  }

  if (!kitchen) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <EmptyState
          icon={MapPin}
          title="Kitchen not found"
          description="The kitchen you're looking for doesn't exist or has been removed."
          action={{
            label: "Browse Kitchens",
            onClick: () => window.location.href = "/browse",
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PhoneRequiredModal />
      
      {/* Address Selection Dialog */}
      <AddressSelectionDialog
        open={showAddressDialog}
        addresses={addresses}
        loading={loadingAddresses}
        onSelect={handleAddressSelect}
        onAddressCreated={fetchAddresses}
      />

      {/* Menu Detail Dialog */}
      <MenuDetailDialog
        open={showMenuDetail}
        onOpenChange={setShowMenuDetail}
        menu={selectedMenu}
        addressId={selectedAddress?.id || ""}
        onOrderSuccess={handleOrderSuccess}
      />
      
      {/* Hero Section */}
      <div className="relative h-64 md:h-80">
        <img
          src={kitchen.profilePicture || "/placeholder-kitchen.jpg"}
          alt={kitchen.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        
        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="container mx-auto">
            <Link
              href="/browse"
              className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Browse
            </Link>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                {kitchen.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-white/90">
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{kitchen.region}, {kitchen.city}</span>
                </div>
                {kitchen.avgRating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span>{kitchen.avgRating.toFixed(1)}</span>
                    <span className="text-white/60">({kitchen.reviewCount} reviews)</span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Menu Section */}
          <div className="lg:col-span-2">
            {kitchen.description && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
              >
                <h2 className="text-xl font-semibold mb-3">About</h2>
                <p className="text-muted-foreground">{kitchen.description}</p>
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-xl font-semibold mb-4">Menu</h2>
              {kitchen.menus.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No dishes available"
                  description="This kitchen hasn't added any dishes yet. Check back later!"
                />
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {kitchen.menus.map((menu, index) => {
                    const MealIcon = mealTypeConfig[menu.mealType]?.icon || Sun;
                    const mealConfig = mealTypeConfig[menu.mealType];
                    const imageUrl = menu.images?.[0]?.imageUrl || "/placeholder-food.jpg";
                    
                    return (
                      <motion.div
                        key={menu.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Card 
                          className="overflow-hidden h-full flex flex-col hover:shadow-lg transition-shadow cursor-pointer"
                          onClick={() => handlePreOrder(menu)}
                        >
                          <div className="relative">
                            <div className="aspect-[16/10]">
                              <img
                                src={imageUrl}
                                alt={menu.name}
                                className="w-full h-full object-cover transition-transform hover:scale-105"
                              />
                            </div>
                            <Badge 
                              className={`absolute top-2 left-2 ${mealConfig?.color || ""}`}
                              variant="secondary"
                            >
                              <MealIcon className="h-3 w-3 mr-1" />
                              {mealConfig?.label}
                            </Badge>
                            {!menu.isAvailable && (
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                <Badge variant="secondary" className="text-lg">Currently Unavailable</Badge>
                              </div>
                            )}
                          </div>
                          <CardContent className="p-4 flex-1 flex flex-col">
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-semibold text-base line-clamp-2">
                                  {menu.name}
                                </h3>
                                <span className="font-bold text-primary whitespace-nowrap text-lg">
                                  {formatCurrency(menu.price)}
                                </span>
                              </div>
                              {menu.description && (
                                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                                  {menu.description}
                                </p>
                              )}
                            </div>
                            {menu.isAvailable && (
                              <Button 
                                type="button" 
                                className="w-full mt-2"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePreOrder(menu);
                                }}
                              >
                                <Calendar className="h-4 w-4 mr-2" />
                                Pre-order
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>

          {/* Reviews Section */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="sticky top-24 bg-card rounded-lg border p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Reviews</h2>
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  {kitchen.avgRating > 0 ? kitchen.avgRating.toFixed(1) : "No ratings"}
                </Badge>
              </div>

              {kitchen.reviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No reviews yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {kitchen.reviews.map((review) => (
                    <div key={review.id} className="pb-4 border-b last:border-0">
                      <div className="flex items-start gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={review.user?.profilePicture} />
                          <AvatarFallback>
                            {getInitials(review.user?.name || "Anonymous")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm">
                              {review.user?.name || "Anonymous"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatRelativeTime(review.createdAt)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < review.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-muted-foreground"
                                }`}
                              />
                            ))}
                          </div>
                          {review.comment && (
                            <p className="text-sm text-muted-foreground">
                              {review.comment}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}