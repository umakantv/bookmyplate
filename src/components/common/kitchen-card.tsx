"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Star, MapPin, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface KitchenCardProps {
  kitchen: {
    id: string;
    title: string;
    description?: string;
    profilePicture?: string;
    region: string;
    city: string;
    avgRating?: number;
    reviewCount?: number;
    menus?: { id: string }[];
  };
}

export function KitchenCard({ kitchen }: KitchenCardProps) {
  const menuCount = kitchen.menus?.length || 0;

  return (
    <Link href={`/kitchen/${kitchen.id}`}>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="group cursor-pointer bg-card overflow-hidden transition-shadow hover:shadow-lg"
      >
        <div className="relative">
          <div className="aspect-video overflow-hidden">
            <img
              src={kitchen.profilePicture || "/placeholder-kitchen.jpg"}
              alt={kitchen.title}
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
          </div>
          {kitchen.avgRating && kitchen.avgRating > 0 && (
            <Badge className="absolute top-3 right-3 gap-1 bg-black/70 hover:bg-black/70">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              <span>{kitchen.avgRating.toFixed(1)}</span>
              <span className="text-muted-foreground">({kitchen.reviewCount})</span>
            </Badge>
          )}
        </div>
        
        <div className="p-4 space-y-2">
          <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">
            {kitchen.title}
          </h3>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{kitchen.region}, {kitchen.city}</span>
          </div>
          
          {kitchen.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {kitchen.description}
            </p>
          )}
          
          <div className="flex items-center gap-2 pt-2 text-sm">
            <UtensilsCrossed className="h-4 w-4 text-primary" />
            <span>{menuCount} {menuCount === 1 ? "dish" : "dishes"} available</span>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
