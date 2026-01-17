"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { LocationPicker } from "@/components/maps/location-picker";
import { toast } from "sonner";

interface Address {
  id: string;
  name: string;
  flatHouseNo: string;
  localityName: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

interface AddressSelectionDialogProps {
  open: boolean;
  addresses: Address[];
  loading: boolean;
  onSelect: (address: Address) => void;
  onAddressCreated: () => void;
}

export function AddressSelectionDialog({
  open,
  addresses,
  loading,
  onSelect,
  onAddressCreated,
}: AddressSelectionDialogProps) {
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    flatHouseNo: "",
    localityName: "",
    latitude: 0,
    longitude: 0,
    isDefault: true,
  });

  // Show form directly if no addresses
  useEffect(() => {
    if (!loading && addresses.length === 0) {
      setShowForm(true);
    }
  }, [loading, addresses]);

  const handleLocationSelect = (location: { latitude: number; longitude: number; displayName: string }) => {
    setFormData({
      ...formData,
      localityName: location.displayName,
      latitude: location.latitude,
      longitude: location.longitude,
    });
  };

  const handleSaveAddress = async () => {
    if (!formData.name || !formData.flatHouseNo || !formData.localityName) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/users/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Address added successfully");
        setShowForm(false);
        setFormData({ name: "", flatHouseNo: "", localityName: "", latitude: 0, longitude: 0, isDefault: true });
        onAddressCreated();
        // Auto-select the newly created address
        onSelect(data.data);
      } else {
        toast.error(data.error || "Failed to save address");
      }
    } catch (error) {
      toast.error("Failed to save address");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="w-full max-w-lg bg-card rounded-xl shadow-2xl border overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ rotate: -10 }}
                  animate={{ rotate: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="bg-primary/10 p-3 rounded-full"
                >
                  <MapPin className="h-6 w-6 text-primary" />
                </motion.div>
                <div>
                  <h2 className="text-xl font-bold">
                    {showForm ? "Add Your Address" : "Select Delivery Address"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {showForm 
                      ? "We need your address to show menus available in your area" 
                      : "Choose where you'd like your food delivered"}
                  </p>
                </div>
              </div>
              {!showForm && addresses.length > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(true)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : showForm ? (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="addressName">Address Label *</Label>
                  <Input
                    id="addressName"
                    placeholder="e.g., Home, Office, Parents"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="flatHouseNo">Flat/House No, Building *</Label>
                  <Input
                    id="flatHouseNo"
                    placeholder="e.g., Flat 101, Tower A, Sunrise Apartments"
                    value={formData.flatHouseNo}
                    onChange={(e) => setFormData({ ...formData, flatHouseNo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Locality *</Label>
                  <LocationPicker
                    onLocationSelect={handleLocationSelect}
                    initialLocation={
                      formData.latitude
                        ? {
                            latitude: formData.latitude,
                            longitude: formData.longitude,
                            displayName: formData.localityName,
                          }
                        : undefined
                    }
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  {addresses.length > 0 && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="flex-1" 
                      onClick={() => setShowForm(false)}
                    >
                      Back to Addresses
                    </Button>
                  )}
                  <Button 
                    type="button" 
                    className="flex-1" 
                    onClick={handleSaveAddress} 
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save & Continue"
                    )}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-3 max-h-[400px] overflow-y-auto"
              >
                {addresses.map((address, index) => (
                  <motion.div
                    key={address.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card 
                      className="cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => onSelect(address)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="bg-primary/10 rounded-lg p-2 mt-0.5">
                            <MapPin className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{address.name}</span>
                              {address.isDefault && (
                                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {address.flatHouseNo}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {address.localityName}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
