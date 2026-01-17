"use client";

import { motion } from "framer-motion";
import { Star, Clock, Plus, Coffee, Sun, Moon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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

// New BrowseMenuCard component for the browse page
type MealType = "breakfast" | "lunch" | "dinner";

const mealTypeConfig = {
  breakfast: { icon: Coffee, label: "Breakfast", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  lunch: { icon: Sun, label: "Lunch", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  dinner: { icon: Moon, label: "Dinner", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
};

interface BrowseMenuCardProps {
  menu: {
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
  };
  onOrder?: () => void;
}

export function BrowseMenuCard({ menu, onOrder }: BrowseMenuCardProps) {
  const MealIcon = mealTypeConfig[menu.menu.mealType]?.icon || Sun;
  const mealConfig = mealTypeConfig[menu.menu.mealType];

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Card className="overflow-hidden h-full flex flex-col">
        <div className="relative">
          <div className="aspect-video overflow-hidden">
            <img
              src={menu.menu.images?.[0]?.imageUrl || "/placeholder-food.jpg"}
              alt={menu.menu.name}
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
        <CardContent className="pt-4 flex-1 flex flex-col">
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-lg line-clamp-2">{menu.menu.name}</h3>
              <span className="font-bold text-primary whitespace-nowrap">
                {formatCurrency(menu.menu.price)}
              </span>
            </div>
            {menu.menu.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                {menu.menu.description}
              </p>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
              <img 
                src={menu.kitchen.profilePicture || "/placeholder-kitchen.jpg"} 
                alt={menu.kitchen.title}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="line-clamp-1">{menu.kitchen.title}</span>
            </div>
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
          <div className="mt-4 pt-3 border-t">
            <Button type="button" className="w-full" onClick={onOrder}>
              Pre-order Now
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
