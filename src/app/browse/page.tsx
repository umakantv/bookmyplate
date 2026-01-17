"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Coffee, 
  Sun, 
  Moon, 
  ArrowUpDown, 
  UtensilsCrossed,
  X
} from "lucide-react";
import { format, addDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Header } from "@/components/layout/header";
import { BrowseMenuCard, MenuDetailDialog, type BrowseMenu } from "@/components/common/menu-card";
import { CardGridSkeleton } from "@/components/common/loading";
import { EmptyState } from "@/components/common/empty-state";
import { PhoneRequiredModal } from "@/components/common/phone-required-modal";
import { AddressSelectionDialog } from "@/components/common/address-selection-dialog";
import { useAuth } from "@/providers/auth-provider";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type MealType = "breakfast" | "lunch" | "dinner";

interface Address {
  id: string;
  name: string;
  flatHouseNo: string;
  localityName: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

const mealTypeOptions = [
  { value: "breakfast", label: "Breakfast", icon: Coffee },
  { value: "lunch", label: "Lunch", icon: Sun },
  { value: "dinner", label: "Dinner", icon: Moon },
];

export default function BrowsePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  // State
  const [menus, setMenus] = useState<BrowseMenu[]>([]);
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  // Filters
  const [selectedDate, setSelectedDate] = useState<Date>(addDays(new Date(), 1));
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [selectedMealTypes, setSelectedMealTypes] = useState<MealType[]>([]);
  const [sortBy, setSortBy] = useState<string>("price");
  const [sortOrder, setSortOrder] = useState<string>("asc");

  // Dialog states
  const [showAddressDialog, setShowAddressDialog] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<BrowseMenu | null>(null);
  const [showMenuDetail, setShowMenuDetail] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchAddresses();
    }
  }, [user]);

  useEffect(() => {
    // Show address dialog if no selected address
    if (!loadingAddresses && !selectedAddress) {
      setShowAddressDialog(true);
    }
  }, [loadingAddresses, selectedAddress]);

  useEffect(() => {
    if (selectedDate && selectedAddress) {
      fetchMenus();
    }
  }, [selectedDate, selectedAddress, selectedMealTypes, sortBy, sortOrder]);

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const response = await fetch("/api/users/addresses");
      const data = await response.json();
      if (data.success) {
        setAddresses(data.data);
        // Auto-select default address
        const defaultAddress = data.data.find((a: Address) => a.isDefault);
        if (defaultAddress) {
          setSelectedAddress(defaultAddress);
          setShowAddressDialog(false);
        } else if (data.data.length > 0) {
          setSelectedAddress(data.data[0]);
          setShowAddressDialog(false);
        }
      }
    } catch (error) {
      console.error("Failed to fetch addresses:", error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const fetchMenus = async () => {
    if (!selectedDate) return;

    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("date", format(selectedDate, "yyyy-MM-dd"));
      if (selectedAddress) {
        params.set("addressId", selectedAddress.id);
      }
      if (selectedMealTypes.length > 0) {
        params.set("mealTypes", selectedMealTypes.join(","));
      }
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);

      const response = await fetch(`/api/browse?${params}`);
      const data = await response.json();
      if (data.success) {
        setMenus(data.data.menus);
      }
    } catch (error) {
      console.error("Failed to fetch menus:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddressSelect = (address: Address) => {
    setSelectedAddress(address);
    setShowAddressDialog(false);
  };

  const handleMealTypeToggle = (mealType: MealType) => {
    setSelectedMealTypes((prev) =>
      prev.includes(mealType)
        ? prev.filter((t) => t !== mealType)
        : [...prev, mealType]
    );
  };

  const handleMenuClick = (menu: BrowseMenu) => {
    setSelectedMenu(menu);
    setShowMenuDetail(true);
  };

  const handleOrderSuccess = () => {
    toast.success("Pre-order sent successfully! The kitchen will confirm your order soon.");
    // Refresh menus to update slot counts
    fetchMenus();
  };

  if (authLoading) {
    return null;
  }

  // Get available dates for selected menu (since we filter by date, only one date is available)
  const getAvailableDates = () => {
    if (!selectedMenu) return [];
    return [{
      scheduleId: selectedMenu.scheduleId,
      date: selectedMenu.availableDate,
      slotsRemaining: selectedMenu.slotsRemaining,
    }];
  };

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
        availableDates={getAvailableDates()}
        onOrderSuccess={handleOrderSuccess}
      />

      <main className="container mx-auto px-4 py-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Browse Menus
          </h1>
          <p className="text-muted-foreground">
            Discover delicious home-cooked meals available for pre-order
          </p>
        </motion.div>

        {/* Filters Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-xl border p-4 mb-8"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date Picker */}
            <div>
              <label className="text-sm font-medium mb-2 block">Date *</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {selectedDate ? format(selectedDate, "EEE, MMM d") : "Select date"}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    disabled={{ before: addDays(new Date(), 1) }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Address Selector */}
            <div>
              <label className="text-sm font-medium mb-2 block">Delivery Address</label>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start text-left font-normal overflow-hidden"
                onClick={() => setShowAddressDialog(true)}
              >
                <MapPin className="mr-2 h-4 w-4 shrink-0" />
                {selectedAddress ? (
                  <span className="truncate">
                    {selectedAddress.name}, {selectedAddress.flatHouseNo.split(',')[0]}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Select address</span>
                )}
              </Button>
            </div>

            {/* Meal Type Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Meal Type</label>
              <div className="flex gap-1">
                {mealTypeOptions.map(({ value, label, icon: Icon }) => (
                  <Button
                    key={value}
                    type="button"
                    variant={selectedMealTypes.includes(value as MealType) ? "default" : "outline"}
                    size="sm"
                    className="flex-1 px-2"
                    onClick={() => handleMealTypeToggle(value as MealType)}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden xl:inline ml-1">{label}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Sort */}
            <div>
              <label className="text-sm font-medium mb-2 block">Sort By</label>
              <Select
                value={`${sortBy}-${sortOrder}`}
                onValueChange={(value) => {
                  const [newSortBy, newSortOrder] = value.split("-");
                  setSortBy(newSortBy);
                  setSortOrder(newSortOrder);
                }}
              >
                <SelectTrigger className="w-full">
                  <ArrowUpDown className="h-4 w-4 mr-2 shrink-0" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="rating-desc">Rating: High to Low</SelectItem>
                  <SelectItem value="name-asc">Name: A to Z</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Active Filters */}
          {selectedMealTypes.length > 0 && (
            <div className="flex gap-2 mt-4 pt-4 border-t">
              <span className="text-sm text-muted-foreground">Active filters:</span>
              {selectedMealTypes.map((type) => (
                <Badge key={type} variant="secondary" className="gap-1">
                  {type}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => handleMealTypeToggle(type)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs h-6"
                onClick={() => setSelectedMealTypes([])}
              >
                Clear all
              </Button>
            </div>
          )}
        </motion.div>

        {/* Results */}
        {!selectedAddress ? (
          <EmptyState
            icon={MapPin}
            title="Select Delivery Address"
            description="Please select your delivery address to see available menus in your area."
            action={{
              label: "Select Address",
              onClick: () => setShowAddressDialog(true),
            }}
          />
        ) : loading ? (
          <CardGridSkeleton count={8} />
        ) : menus.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No menus available"
            description={`No menus are available for ${format(selectedDate, "MMMM d, yyyy")} in your area. Try a different date or check back later.`}
          />
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-4 flex items-center justify-between"
            >
              <p className="text-muted-foreground">
                Showing <span className="font-medium text-foreground">{menus.length}</span> menu{menus.length !== 1 ? "s" : ""} for{" "}
                <span className="font-medium text-foreground">{format(selectedDate, "MMMM d, yyyy")}</span>
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            >
              {menus.map((menu, index) => (
                <motion.div
                  key={menu.scheduleId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <BrowseMenuCard 
                    menu={menu} 
                    onClick={() => handleMenuClick(menu)} 
                  />
                </motion.div>
              ))}
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
}