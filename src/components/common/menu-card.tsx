"use client";

import { useState, useEffect, useCallback } from "react";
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
  MapPin,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  MessageCircle,
  ShoppingBag,
  ExternalLink,
  Check,
  Ban
} from "lucide-react";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatRelativeTime, getInitials } from "@/lib/utils";
import { toast } from "sonner";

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

// Types for browse menu card
type MealType = "breakfast" | "lunch" | "dinner";

const mealTypeConfig = {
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

interface UserPreOrder {
  orderId: string;
  quantity: number;
  canCancel: boolean;
}

interface BrowseMenuData {
  scheduleId: string;
  availableDate: string;
  maxOrders?: number;
  currentOrders: number;
  slotsRemaining?: number | null;
  maxOrdersPerCustomer?: number | null;
  userPreOrder?: UserPreOrder | null;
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
  menu: BrowseMenuData;
  addressId?: string;
  onOrderSuccess?: () => void;
}

// Full screen menu detail dialog component
function MenuDetailDialog({
  menu,
  open,
  onClose,
  addressId,
  onOrderSuccess,
}: {
  menu: BrowseMenuData;
  open: boolean;
  onClose: () => void;
  addressId?: string;
  onOrderSuccess?: () => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);

  // Calculate max quantity based on slots remaining and per-customer limit
  const slotsLimit = menu.slotsRemaining ?? 99;
  const customerLimit = menu.maxOrdersPerCustomer ?? 99;
  const maxQuantity = Math.min(slotsLimit, customerLimit, 99);
  const images = menu.menu.images.length > 0 
    ? menu.menu.images 
    : [{ id: "placeholder", imageUrl: "/placeholder-food.jpg" }];
  const MealIcon = mealTypeConfig[menu.menu.mealType]?.icon || Sun;
  const mealConfig = mealTypeConfig[menu.menu.mealType];

  // Handle Escape key to close dialog
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    };

    if (open) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when dialog is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  // Fetch kitchen reviews when dialog opens
  useEffect(() => {
    if (open && menu.kitchen.id) {
      fetchKitchenReviews();
    }
  }, [open, menu.kitchen.id]);

  // Reset quantity when dialog opens
  useEffect(() => {
    if (open) {
      setQuantity(1);
      setCurrentImageIndex(0);
    }
  }, [open]);

  const fetchKitchenReviews = async () => {
    setLoadingReviews(true);
    try {
      const response = await fetch(`/api/kitchens/${menu.kitchen.id}`);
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

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && newQuantity <= maxQuantity) {
      setQuantity(newQuantity);
    }
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleSubmitPreOrder = async () => {
    if (!addressId) {
      toast.error("Please select a delivery address first");
      return;
    }

    setSubmittingOrder(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kitchenId: menu.kitchen.id,
          addressId: addressId,
          scheduledFor: menu.availableDate,
          scheduleId: menu.scheduleId,
          items: [
            {
              menuId: menu.menu.id,
              quantity: quantity,
            },
          ],
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Pre-order placed successfully! Payment will be collected on delivery.");
        onClose();
        onOrderSuccess?.();
      } else {
        toast.error(data.error || "Failed to place pre-order");
      }
    } catch (error) {
      console.error("Order error:", error);
      toast.error("Failed to place pre-order. Please try again.");
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!menu.userPreOrder?.orderId) return;

    setCancellingOrder(true);
    try {
      const response = await fetch(`/api/orders/${menu.userPreOrder.orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "cancelled",
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Order cancelled successfully");
        onClose();
        onOrderSuccess?.();
      } else {
        toast.error(data.error || "Failed to cancel order");
      }
    } catch (error) {
      console.error("Cancel error:", error);
      toast.error("Failed to cancel order. Please try again.");
    } finally {
      setCancellingOrder(false);
    }
  };

  const totalAmount = menu.menu.price * quantity;

  // Format date
  const formattedDate = (() => {
    try {
      return format(parseISO(menu.availableDate), "EEEE, MMMM d, yyyy");
    } catch {
      return menu.availableDate;
    }
  })();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-0"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative z-10 w-full h-[calc(100vh-2rem)] md:h-[90vh] md:max-h-[800px] md:w-[95%] md:max-w-4xl bg-background rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-20 bg-background/80 backdrop-blur-sm hover:bg-background"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </Button>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto">
              <div className="md:grid md:grid-cols-2 md:h-full">
                {/* Left side - Images (sticky on desktop) */}
                <div className="relative bg-muted md:sticky md:top-0 md:h-full">
                  <div className="aspect-square md:aspect-auto md:h-full relative min-h-[250px] md:min-h-full">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={currentImageIndex}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        src={images[currentImageIndex].imageUrl}
                        alt={menu.menu.name}
                        className="w-full h-full object-cover absolute inset-0"
                      />
                    </AnimatePresence>

                    {/* Image navigation */}
                    {images.length > 1 && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background"
                          onClick={handlePrevImage}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background"
                          onClick={handleNextImage}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                        {/* Image indicators */}
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {images.map((_, idx) => (
                            <button
                              key={idx}
                              className={`w-2 h-2 rounded-full transition-colors ${
                                idx === currentImageIndex 
                                  ? "bg-primary" 
                                  : "bg-white/60 hover:bg-white/80"
                              }`}
                              onClick={() => setCurrentImageIndex(idx)}
                            />
                          ))}
                        </div>
                      </>
                    )}

                    {/* Badges */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <Badge className={mealConfig.color} variant="secondary">
                        <MealIcon className="h-3 w-3 mr-1" />
                        {mealConfig.label}
                      </Badge>
                      {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && (
                        <Badge variant="secondary" className="bg-background/90">
                          <Users className="h-3 w-3 mr-1" />
                          {menu.slotsRemaining} slot{menu.slotsRemaining !== 1 ? "s" : ""} left
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side - Details (scrollable) */}
                <div className="flex flex-col min-h-0">
                  <div className="flex-1 p-6 md:p-8 overflow-y-auto">
                    {/* Menu details */}
                    <div>
                      <h1 className="text-2xl md:text-3xl font-bold mb-2">
                        {menu.menu.name}
                      </h1>

                      <div className="flex items-center gap-3 text-muted-foreground mb-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" />
                          <span className="text-sm">{formattedDate}</span>
                        </div>
                      </div>

                      <div className="text-3xl font-bold text-primary mb-4">
                        {formatCurrency(menu.menu.price)}
                      </div>

                      {menu.menu.description && (
                        <p className="text-muted-foreground mb-6">
                          {menu.menu.description}
                        </p>
                      )}

                      {/* User's existing pre-order */}
                      {menu.userPreOrder && (
                        <div className="mb-6 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg">
                          <div className="flex items-center gap-2 text-green-700 dark:text-green-400 mb-2">
                            <Check className="h-5 w-5" />
                            <span className="font-semibold">You have a pre-order</span>
                          </div>
                          <p className="text-sm text-green-600 dark:text-green-500">
                            Quantity ordered: <span className="font-semibold">{menu.userPreOrder.quantity}</span>
                          </p>
                          {menu.userPreOrder.canCancel ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="mt-3 text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950"
                              onClick={handleCancelOrder}
                              disabled={cancellingOrder}
                            >
                              {cancellingOrder ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Cancelling...
                                </>
                              ) : (
                                <>
                                  <Ban className="h-4 w-4 mr-2" />
                                  Cancel Order
                                </>
                              )}
                            </Button>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-2">
                              Cancellation deadline has passed
                            </p>
                          )}
                        </div>
                      )}

                      <Separator className="my-6" />

                      {/* Kitchen info */}
                      <div className="mb-6">
                        <h3 className="font-semibold mb-3">From the Kitchen</h3>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={menu.kitchen.profilePicture} />
                            <AvatarFallback>
                              {getInitials(menu.kitchen.title)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <Link 
                              href={`/kitchen/${menu.kitchen.id}`}
                              className="font-medium hover:underline inline-flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {menu.kitchen.title}
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              <span>{menu.kitchen.region}, {menu.kitchen.city}</span>
                            </div>
                          </div>
                          {menu.kitchen.avgRating > 0 && (
                            <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded-lg">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-medium">{menu.kitchen.avgRating.toFixed(1)}</span>
                              <span className="text-sm text-muted-foreground">
                                ({menu.kitchen.reviewCount})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Reviews section */}
                      <div>
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                          <MessageCircle className="h-4 w-4" />
                          Reviews
                        </h3>
                        {loadingReviews ? (
                          <div className="flex items-center justify-center py-6">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          </div>
                        ) : reviews.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No reviews yet for this kitchen
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {reviews.slice(0, 5).map((review) => (
                              <div key={review.id} className="flex gap-3 p-3 bg-muted/50 rounded-lg">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={review.user?.profilePicture} />
                                  <AvatarFallback className="text-xs">
                                    {getInitials(review.user?.name || "A")}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="text-sm font-medium truncate">
                                      {review.user?.name || "Anonymous"}
                                    </span>
                                    <span className="text-xs text-muted-foreground shrink-0">
                                      {formatRelativeTime(review.createdAt)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-0.5 mb-1">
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
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                      {review.comment}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                            {reviews.length > 5 && (
                              <Link
                                href={`/kitchen/${menu.kitchen.id}`}
                                className="text-sm text-primary hover:underline block text-center py-2"
                              >
                                View all {reviews.length} reviews →
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Order section - sticky at bottom */}
                  <div className="p-6 pt-4 border-t bg-background">
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-medium">Quantity</span>
                      <div className="flex items-center gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleQuantityChange(-1)}
                          disabled={quantity <= 1}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-semibold text-lg">
                          {quantity}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleQuantityChange(1)}
                          disabled={quantity >= maxQuantity}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <span className="text-muted-foreground">Total Amount</span>
                      <span className="text-2xl font-bold text-primary">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>

                    <Button
                      type="button"
                      size="lg"
                      className="w-full h-12 text-base"
                      onClick={handleSubmitPreOrder}
                      disabled={submittingOrder}
                    >
                      {submittingOrder ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Placing Order...
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-5 w-5 mr-2" />
                          {menu.userPreOrder ? "Add More" : "Send Pre-Order"}
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground mt-2">
                      Payment will be collected during delivery
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BrowseMenuCard({ menu, addressId, onOrderSuccess }: BrowseMenuCardProps) {
  const [showDetail, setShowDetail] = useState(false);
  
  const MealIcon = mealTypeConfig[menu.menu.mealType]?.icon || Sun;
  const mealConfig = mealTypeConfig[menu.menu.mealType];

  // Format date for card display
  const formattedDate = (() => {
    try {
      return format(parseISO(menu.availableDate), "EEE, MMM d");
    } catch {
      return menu.availableDate;
    }
  })();

  const handleCardClick = () => {
    setShowDetail(true);
  };

  const handleClose = useCallback(() => {
    setShowDetail(false);
  }, []);

  return (
    <>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        onClick={handleCardClick}
        className="cursor-pointer"
      >
        <Card className="overflow-hidden h-full flex flex-col hover:shadow-lg transition-shadow">
          <div className="relative">
            {/* Thumbnail image */}
            <div className="aspect-video overflow-hidden">
              <img
                src={menu.menu.images?.[0]?.imageUrl || "/placeholder-food.jpg"}
                alt={menu.menu.name}
                className="w-full h-full object-cover transition-transform hover:scale-105"
              />
            </div>
            {/* Meal type badge */}
            <Badge 
              className={`absolute top-2 left-2 ${mealConfig?.color || ""}`}
              variant="secondary"
            >
              <MealIcon className="h-3 w-3 mr-1" />
              {mealConfig?.label}
            </Badge>
            {/* Slots remaining badge */}
            {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && (
              <Badge 
                className="absolute top-2 right-2 bg-background/90"
                variant="outline"
              >
                <Users className="h-3 w-3 mr-1" />
                {menu.slotsRemaining} left
              </Badge>
            )}
            {/* User's pre-order badge */}
            {menu.userPreOrder && (
              <Badge 
                className="absolute bottom-2 left-2 bg-green-500 text-white"
              >
                <Check className="h-3 w-3 mr-1" />
                Ordered: {menu.userPreOrder.quantity}
              </Badge>
            )}
          </div>
          <CardContent className="p-4 flex-1 flex flex-col">
            <div className="flex-1">
              {/* Title and price */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-lg line-clamp-2">{menu.menu.name}</h3>
                <span className="font-bold text-primary whitespace-nowrap">
                  {formatCurrency(menu.menu.price)}
                </span>
              </div>

              {/* Date */}
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2">
                <Calendar className="h-3.5 w-3.5" />
                <span>{formattedDate}</span>
              </div>

              {/* Kitchen info - clickable */}
              <Link 
                href={`/kitchen/${menu.kitchen.id}`}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2 group/kitchen"
                onClick={(e) => e.stopPropagation()}
              >
                <img 
                  src={menu.kitchen.profilePicture || "/placeholder-kitchen.jpg"} 
                  alt={menu.kitchen.title}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="line-clamp-1 group-hover/kitchen:underline">{menu.kitchen.title}</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover/kitchen:opacity-100 transition-opacity" />
              </Link>

              {/* Rating and location */}
              <div className="flex items-center gap-3 text-sm">
                {menu.kitchen.avgRating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">{menu.kitchen.avgRating.toFixed(1)}</span>
                    <span className="text-muted-foreground">({menu.kitchen.reviewCount})</span>
                  </div>
                )}
                <span className="text-muted-foreground">{menu.kitchen.city}</span>
              </div>
            </div>

            {/* View details button */}
            <div className="mt-4 pt-3 border-t">
              <Button 
                type="button" 
                className="w-full" 
                variant={menu.userPreOrder ? "outline" : "default"}
              >
                {menu.userPreOrder ? "View Order" : "View Details"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Detail Dialog */}
      <MenuDetailDialog
        menu={menu}
        open={showDetail}
        onClose={handleClose}
        addressId={addressId}
        onOrderSuccess={onOrderSuccess}
      />
    </>
  );
}
