"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Star, 
  Clock, 
  Plus, 
  Minus, 
  Coffee, 
  Sun, 
  Moon, 
  Users, 
  Calendar, 
  X,
  ChefHat,
  MapPin,
  ExternalLink,
  Loader2,
  MessageCircle
} from "lucide-react";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatRelativeTime, getInitials } from "@/lib/utils";

interface MenuImage {
  id: string;
  imageUrl: string;
}

interface MenuCardProps {
  menu: {
    id: string;
    name: string;
    description?: string;
    price: number;
    isAvailable: boolean;
    images?: MenuImage[];
    availableFrom?: string;
    availableTo?: string;
  };
  kitchen?: {
    id: string;
    title: string;
    region: string;
    city: string;
    profilePicture?: string;
    avgRating?: number;
  };
  showKitchen?: boolean;
  onAddToCart?: () => void;
  onClick?: () => void;
}

export function MenuCard({ menu, kitchen, showKitchen = false, onAddToCart, onClick }: MenuCardProps) {
  const imageUrl = menu.images?.[0]?.imageUrl || "/placeholder-food.jpg";

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group cursor-pointer bg-card overflow-hidden transition-shadow hover:shadow-lg"
    >
      <div className="relative">
        <div className="aspect-[4/3] overflow-hidden">
          <img
            src={imageUrl}
            alt={menu.name}
            className="w-full h-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
        {!menu.isAvailable && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <Badge variant="secondary" className="text-lg">Unavailable</Badge>
          </div>
        )}
        {menu.availableFrom && (
          <Badge className="absolute top-3 left-3 gap-1">
            <Clock className="h-3 w-3" />
            Pre-order
          </Badge>
        )}
      </div>
      
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-lg line-clamp-1">{menu.name}</h3>
          <span className="font-bold text-primary shrink-0">{formatCurrency(menu.price)}</span>
        </div>
        
        {menu.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{menu.description}</p>
        )}
        
        {showKitchen && kitchen && (
          <div className="flex items-center gap-2 pt-2 border-t">
            <img
              src={kitchen.profilePicture || "/placeholder-kitchen.jpg"}
              alt={kitchen.title}
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{kitchen.title}</p>
              <p className="text-xs text-muted-foreground">{kitchen.region}, {kitchen.city}</p>
            </div>
            {kitchen.avgRating && kitchen.avgRating > 0 && (
              <div className="flex items-center gap-1 text-sm">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>{kitchen.avgRating.toFixed(1)}</span>
              </div>
            )}
          </div>
        )}
        
        {onAddToCart && menu.isAvailable && (
          <Button
            type="button"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onAddToCart();
            }}
            className="w-full mt-2"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add to Cart
          </Button>
        )}
      </div>
    </motion.div>
  );
}

// Browse Page Menu Card and Dialog Types
type MealType = "breakfast" | "lunch" | "dinner";

export const mealTypeConfig = {
  breakfast: { icon: Coffee, label: "Breakfast", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  lunch: { icon: Sun, label: "Lunch", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  dinner: { icon: Moon, label: "Dinner", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
};

interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user: { name?: string; profilePicture?: string } | null;
}

export interface BrowseMenu {
  scheduleId: string;
  availableDate: string;
  maxOrders?: number;
  currentOrders: number;
  slotsRemaining?: number | null;
  menu: {
    id: string;
    name: string;
    description?: string;
    price: number;
    mealType: MealType;
    images: { id: string; imageUrl: string }[];
  };
  kitchen: {
    id: string;
    title: string;
    profilePicture?: string;
    city: string;
    region: string;
    avgRating: number;
    reviewCount: number;
  };
}

interface BrowseMenuCardProps {
  menu: BrowseMenu;
  onClick?: () => void;
}

export function BrowseMenuCard({ menu, onClick }: BrowseMenuCardProps) {
  const MealIcon = mealTypeConfig[menu.menu.mealType]?.icon || Sun;
  const mealConfig = mealTypeConfig[menu.menu.mealType];
  const formattedDate = format(parseISO(menu.availableDate), "EEE, MMM d");
  const thumbnailUrl = menu.menu.images?.[0]?.imageUrl || "/placeholder-food.jpg";

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      onClick={onClick}
      className="cursor-pointer"
    >
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-lg transition-shadow">
        {/* Thumbnail */}
        <div className="relative">
          <div className="aspect-[16/10] overflow-hidden">
            <img
              src={thumbnailUrl}
              alt={menu.menu.name}
              className="w-full h-full object-cover transition-transform hover:scale-105"
            />
          </div>
          {/* Meal Type Badge */}
          <Badge 
            className={`absolute top-2 left-2 ${mealConfig?.color || ""}`}
            variant="secondary"
          >
            <MealIcon className="h-3 w-3 mr-1" />
            {mealConfig?.label}
          </Badge>
          {/* Slots Remaining Badge */}
          {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && (
            <Badge 
              className="absolute top-2 right-2 bg-background/90"
              variant="outline"
            >
              <Users className="h-3 w-3 mr-1" />
              {menu.slotsRemaining} left
            </Badge>
          )}
        </div>

        <CardContent className="p-4 flex-1 flex flex-col">
          <div className="flex-1">
            {/* Title and Price */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-base line-clamp-2 leading-tight">
                {menu.menu.name}
              </h3>
              <span className="font-bold text-primary whitespace-nowrap text-lg">
                {formatCurrency(menu.menu.price)}
              </span>
            </div>

            {/* Date */}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formattedDate}</span>
            </div>

            {/* Kitchen Info */}
            <div className="flex items-center gap-2 text-sm">
              <img 
                src={menu.kitchen.profilePicture || "/placeholder-kitchen.jpg"} 
                alt={menu.kitchen.title}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="text-muted-foreground line-clamp-1 flex-1">
                {menu.kitchen.title}
              </span>
              {menu.kitchen.avgRating > 0 && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  <span className="font-medium text-xs">{menu.kitchen.avgRating.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Menu Detail Dialog Component
interface MenuDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menu: BrowseMenu | null;
  addressId: string;
  onOrderSuccess?: () => void;
}

export function MenuDetailDialog({ 
  open, 
  onOpenChange, 
  menu, 
  addressId,
  onOrderSuccess 
}: MenuDetailDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Fetch kitchen reviews when dialog opens
  const fetchKitchenReviews = async (kitchenId: string) => {
    setLoadingReviews(true);
    try {
      const response = await fetch(`/api/kitchens/${kitchenId}`);
      const data = await response.json();
      if (data.success && data.data.reviews) {
        setReviews(data.data.reviews);
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setLoadingReviews(false);
    }
  };

  // Reset state when dialog opens/closes
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && menu) {
      setQuantity(1);
      setCurrentImageIndex(0);
      fetchKitchenReviews(menu.kitchen.id);
    }
    onOpenChange(isOpen);
  };

  const handleSendPreOrder = async () => {
    if (!menu || !addressId) return;

    setLoading(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kitchenId: menu.kitchen.id,
          addressId,
          scheduleId: menu.scheduleId,
          scheduledFor: menu.availableDate,
          items: [{ menuId: menu.menu.id, quantity }],
        }),
      });

      const data = await response.json();
      if (data.success) {
        onOrderSuccess?.();
        onOpenChange(false);
      } else {
        throw new Error(data.error || "Failed to place order");
      }
    } catch (error) {
      console.error("Order error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  if (!menu) return null;

  const MealIcon = mealTypeConfig[menu.menu.mealType]?.icon || Sun;
  const mealConfig = mealTypeConfig[menu.menu.mealType];
  const formattedDate = format(parseISO(menu.availableDate), "EEEE, MMMM d, yyyy");
  const images = menu.menu.images.length > 0 ? menu.menu.images : [{ id: "placeholder", imageUrl: "/placeholder-food.jpg" }];
  const totalPrice = menu.menu.price * quantity;

  // Check if slots would be exceeded
  const maxQuantity = menu.slotsRemaining !== null && menu.slotsRemaining !== undefined 
    ? menu.slotsRemaining 
    : 99;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent 
        className="max-w-3xl h-[90vh] max-h-[800px] p-0 overflow-hidden"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">{menu.menu.name}</DialogTitle>
        <AnimatePresence>
          {open && (
            <motion.div 
              className="h-full flex flex-col"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              {/* Close Button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-3 right-3 z-20 bg-background/80 backdrop-blur-sm hover:bg-background rounded-full"
                onClick={() => onOpenChange(false)}
              >
                <X className="h-5 w-5" />
              </Button>

              <ScrollArea className="flex-1">
                <div className="grid md:grid-cols-2 gap-0">
                  {/* Image Gallery Section */}
                  <div className="relative bg-muted">
                    <div className="aspect-square md:aspect-auto md:h-[400px] overflow-hidden">
                      <img
                        src={images[currentImageIndex].imageUrl}
                        alt={menu.menu.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {/* Image Navigation Dots */}
                    {images.length > 1 && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                        {images.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => setCurrentImageIndex(index)}
                            className={`w-2 h-2 rounded-full transition-colors ${
                              index === currentImageIndex 
                                ? "bg-white" 
                                : "bg-white/50 hover:bg-white/75"
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {/* Thumbnail Strip */}
                    {images.length > 1 && (
                      <div className="flex gap-1 p-2 bg-background/80 backdrop-blur-sm">
                        {images.map((img, index) => (
                          <button
                            key={img.id}
                            onClick={() => setCurrentImageIndex(index)}
                            className={`w-16 h-16 rounded-md overflow-hidden border-2 transition-colors ${
                              index === currentImageIndex 
                                ? "border-primary" 
                                : "border-transparent hover:border-muted-foreground/50"
                            }`}
                          >
                            <img
                              src={img.imageUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Content Section */}
                  <div className="p-6 flex flex-col">
                    {/* Meal Type Badge */}
                    <Badge 
                      className={`w-fit mb-3 ${mealConfig?.color || ""}`}
                      variant="secondary"
                    >
                      <MealIcon className="h-3 w-3 mr-1" />
                      {mealConfig?.label}
                    </Badge>

                    {/* Title */}
                    <h2 className="text-2xl font-bold mb-2">{menu.menu.name}</h2>

                    {/* Price */}
                    <p className="text-3xl font-bold text-primary mb-4">
                      {formatCurrency(menu.menu.price)}
                    </p>

                    {/* Date */}
                    <div className="flex items-center gap-2 text-muted-foreground mb-4">
                      <Calendar className="h-4 w-4" />
                      <span>{formattedDate}</span>
                    </div>

                    {/* Description */}
                    {menu.menu.description && (
                      <p className="text-muted-foreground mb-4">
                        {menu.menu.description}
                      </p>
                    )}

                    {/* Slots Remaining */}
                    {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && (
                      <div className="flex items-center gap-2 mb-4">
                        <Badge variant="outline" className="gap-1">
                          <Users className="h-3 w-3" />
                          {menu.slotsRemaining} slots remaining
                        </Badge>
                      </div>
                    )}

                    <Separator className="my-4" />

                    {/* Kitchen Info */}
                    <div className="mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground mb-2">
                        Prepared by
                      </h3>
                      <Link 
                        href={`/kitchen/${menu.kitchen.id}`}
                        className="group flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                        onClick={() => onOpenChange(false)}
                      >
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={menu.kitchen.profilePicture} />
                          <AvatarFallback>
                            <ChefHat className="h-6 w-6" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold group-hover:text-primary transition-colors">
                              {menu.kitchen.title}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            <span>{menu.kitchen.region}, {menu.kitchen.city}</span>
                          </div>
                        </div>
                        {menu.kitchen.avgRating > 0 && (
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium">{menu.kitchen.avgRating.toFixed(1)}</span>
                            <span className="text-xs text-muted-foreground">
                              ({menu.kitchen.reviewCount})
                            </span>
                          </div>
                        )}
                      </Link>
                    </div>

                    {/* Reviews Section */}
                    <div className="mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                        <MessageCircle className="h-4 w-4" />
                        Kitchen Reviews
                      </h3>
                      
                      {loadingReviews ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : reviews.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-2">
                          No reviews yet for this kitchen.
                        </p>
                      ) : (
                        <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                          {reviews.slice(0, 5).map((review) => (
                            <div 
                              key={review.id} 
                              className="flex items-start gap-2 p-2 rounded-md bg-muted/30"
                            >
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={review.user?.profilePicture} />
                                <AvatarFallback className="text-xs">
                                  {getInitials(review.user?.name || "A")}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium truncate">
                                    {review.user?.name || "Anonymous"}
                                  </span>
                                  <span className="text-xs text-muted-foreground shrink-0">
                                    {formatRelativeTime(review.createdAt)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-0.5 my-0.5">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-3 w-3 ${
                                        i < review.rating
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-muted-foreground/30"
                                      }`}
                                    />
                                  ))}
                                </div>
                                {review.comment && (
                                  <p className="text-xs text-muted-foreground line-clamp-2">
                                    {review.comment}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Fixed Bottom Order Section */}
              <div className="border-t bg-background p-4">
                <div className="flex items-center justify-between gap-4">
                  {/* Quantity Selector */}
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">Quantity:</span>
                    <div className="flex items-center gap-1 bg-muted rounded-lg">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-10 text-center font-medium">{quantity}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                        disabled={quantity >= maxQuantity}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Total and Order Button */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-xl font-bold text-primary">
                        {formatCurrency(totalPrice)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="lg"
                      className="px-8"
                      onClick={handleSendPreOrder}
                      disabled={loading || !addressId}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        "Send Pre-Order"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}