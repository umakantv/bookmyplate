"use client";

import { useState, useEffect } from "react";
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
  ShoppingBag,
  Info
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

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
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-lg transition-shadow rounded-none border-0 border-b border-r">
        {/* Thumbnail - Fixed to top with no gap */}
        <div className="relative">
          <div className="aspect-[16/10]">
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
          {/* Pre-ordered count Badge */}
          {menu.currentOrders > 0 && (
            <Badge 
              className="absolute top-2 right-2 bg-green-500/90 text-white border-0"
            >
              <ShoppingBag className="h-3 w-3 mr-1" />
              {menu.currentOrders} ordered
            </Badge>
          )}
          {/* Slots Remaining Badge - show only if has max */}
          {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && menu.currentOrders === 0 && (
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
  availableDates?: { scheduleId: string; date: string; slotsRemaining?: number | null }[];
  onDateChange?: (scheduleId: string) => void;
  onOrderSuccess?: () => void;
}

export function MenuDetailDialog({ 
  open, 
  onOpenChange, 
  menu, 
  addressId,
  availableDates = [],
  onDateChange,
  onOrderSuccess 
}: MenuDetailDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>("");

  // Reset state when dialog opens/closes
  useEffect(() => {
    if (open && menu) {
      setQuantity(1);
      setCurrentImageIndex(0);
      setSelectedScheduleId(menu.scheduleId);
    }
  }, [open, menu]);

  const handleDateChange = (scheduleId: string) => {
    setSelectedScheduleId(scheduleId);
    onDateChange?.(scheduleId);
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
          scheduleId: selectedScheduleId || menu.scheduleId,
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="w-[95vw] max-w-2xl max-h-[90vh] p-0 overflow-hidden"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">{menu.menu.name}</DialogTitle>
        <AnimatePresence>
          {open && (
            <motion.div 
              className="flex flex-col max-h-[90vh]"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              {/* Close Button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 z-20 bg-background/80 backdrop-blur-sm hover:bg-background rounded-full h-8 w-8"
                onClick={() => onOpenChange(false)}
              >
                <X className="h-4 w-4" />
              </Button>

              <ScrollArea className="flex-1 overflow-auto">
                <div className="flex flex-col md:grid md:grid-cols-2">
                  {/* Image Gallery Section */}
                  <div className="relative bg-muted">
                    <div className="aspect-square md:aspect-[4/3]">
                      <img
                        src={images[currentImageIndex].imageUrl}
                        alt={menu.menu.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {/* Image Navigation Dots */}
                    {images.length > 1 && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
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
                            className={`w-12 h-12 rounded overflow-hidden border-2 transition-colors ${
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
                  <div className="p-4 md:p-5 flex flex-col">
                    {/* Meal Type Badge */}
                    <Badge 
                      className={`w-fit mb-2 ${mealConfig?.color || ""}`}
                      variant="secondary"
                    >
                      <MealIcon className="h-3 w-3 mr-1" />
                      {mealConfig?.label}
                    </Badge>

                    {/* Title */}
                    <h2 className="text-xl md:text-2xl font-bold mb-2">{menu.menu.name}</h2>

                    {/* Price */}
                    <p className="text-2xl md:text-3xl font-bold text-primary mb-3">
                      {formatCurrency(menu.menu.price)}
                    </p>

                    {/* Date Selection */}
                    <div className="mb-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Calendar className="h-4 w-4" />
                        <span className="font-medium">Delivery Date</span>
                      </div>
                      {availableDates.length > 1 ? (
                        <Select value={selectedScheduleId} onValueChange={handleDateChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select date" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableDates.map((d) => (
                              <SelectItem key={d.scheduleId} value={d.scheduleId}>
                                {format(parseISO(d.date), "EEE, MMM d, yyyy")}
                                {d.slotsRemaining !== null && d.slotsRemaining !== undefined && (
                                  <span className="text-muted-foreground ml-2">
                                    ({d.slotsRemaining} left)
                                  </span>
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="text-sm font-medium">{formattedDate}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1 flex items-start gap-1">
                        <Info className="h-3 w-3 mt-0.5 shrink-0" />
                        This menu is available only on dates scheduled by the kitchen owner.
                      </p>
                    </div>

                    {/* Description */}
                    {menu.menu.description && (
                      <p className="text-sm text-muted-foreground mb-3">
                        {menu.menu.description}
                      </p>
                    )}

                    {/* Order Stats */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {menu.currentOrders > 0 && (
                        <Badge variant="secondary" className="gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          <ShoppingBag className="h-3 w-3" />
                          {menu.currentOrders} pre-ordered
                        </Badge>
                      )}
                      {menu.slotsRemaining !== null && menu.slotsRemaining !== undefined && (
                        <Badge variant="outline" className="gap-1">
                          <Users className="h-3 w-3" />
                          {menu.slotsRemaining} slots left
                        </Badge>
                      )}
                    </div>

                    <Separator className="my-3" />

                    {/* Kitchen Info */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground mb-2">
                        Prepared by
                      </h3>
                      <Link 
                        href={`/kitchen/${menu.kitchen.id}`}
                        className="group flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                        onClick={() => onOpenChange(false)}
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={menu.kitchen.profilePicture} />
                          <AvatarFallback>
                            <ChefHat className="h-5 w-5" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-sm group-hover:text-primary transition-colors truncate">
                              {menu.kitchen.title}
                            </span>
                            <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{menu.kitchen.region}, {menu.kitchen.city}</span>
                          </div>
                        </div>
                        {menu.kitchen.avgRating > 0 && (
                          <div className="flex items-center gap-1 shrink-0">
                            <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium text-sm">{menu.kitchen.avgRating.toFixed(1)}</span>
                          </div>
                        )}
                      </Link>
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Fixed Bottom Order Section - Responsive */}
              <div className="border-t bg-background p-3 md:p-4 shrink-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {/* Quantity Selector */}
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="text-sm font-medium">Quantity:</span>
                    <div className="flex items-center bg-muted rounded-lg">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-10 w-10 p-0"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                      >
                        <Minus className="h-5 w-5" />
                      </Button>
                      <span className="w-12 text-center font-semibold text-lg">{quantity}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-10 w-10 p-0"
                        onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                        disabled={quantity >= maxQuantity}
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  {/* Total and Order Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:flex-1">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-xl font-bold text-primary">
                        {formatCurrency(totalPrice)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="lg"
                      className="px-6 sm:px-8"
                      onClick={handleSendPreOrder}
                      disabled={loading || !addressId || maxQuantity === 0}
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