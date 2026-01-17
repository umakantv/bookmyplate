"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Phone, MapPin, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Header } from "@/components/layout/header";
import { ImageUpload } from "@/components/common/image-upload";
import { LocationPicker } from "@/components/maps/location-picker";
import { PageLoading } from "@/components/common/loading";
import { EmptyState } from "@/components/common/empty-state";
import { useAuth } from "@/providers/auth-provider";
import { useRouter } from "next/navigation";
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

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();
  
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profilePicture, setProfilePicture] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressForm, setAddressForm] = useState({
    name: "",
    flatHouseNo: "",
    localityName: "",
    latitude: 0,
    longitude: 0,
    isDefault: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setProfilePicture(user.profilePicture);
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
      }
    } catch (error) {
      console.error("Failed to fetch addresses:", error);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, profilePicture }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Profile updated successfully");
        await refreshUser();
      } else {
        toast.error(data.error || "Failed to update profile");
      }
    } catch (error) {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLocationSelect = (location: { latitude: number; longitude: number; displayName: string }) => {
    setAddressForm({
      ...addressForm,
      localityName: location.displayName,
      latitude: location.latitude,
      longitude: location.longitude,
    });
  };

  const handleSaveAddress = async () => {
    if (!addressForm.name || !addressForm.flatHouseNo || !addressForm.localityName) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSavingAddress(true);
    try {
      const url = editingAddress 
        ? `/api/users/addresses/${editingAddress.id}` 
        : "/api/users/addresses";
      const method = editingAddress ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addressForm),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(editingAddress ? "Address updated" : "Address added");
        setAddressDialogOpen(false);
        setEditingAddress(null);
        setAddressForm({ name: "", flatHouseNo: "", localityName: "", latitude: 0, longitude: 0, isDefault: false });
        fetchAddresses();
      } else {
        toast.error(data.error || "Failed to save address");
      }
    } catch (error) {
      toast.error("Failed to save address");
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const response = await fetch(`/api/users/addresses/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (data.success) {
        toast.success("Address deleted");
        fetchAddresses();
      } else {
        toast.error(data.error || "Failed to delete address");
      }
    } catch (error) {
      toast.error("Failed to delete address");
    }
  };

  const openEditDialog = (address: Address) => {
    setEditingAddress(address);
    setAddressForm({
      name: address.name,
      flatHouseNo: address.flatHouseNo,
      localityName: address.localityName,
      latitude: address.latitude,
      longitude: address.longitude,
      isDefault: address.isDefault,
    });
    setAddressDialogOpen(true);
  };

  const openNewAddressDialog = () => {
    setEditingAddress(null);
    setAddressForm({ name: "", flatHouseNo: "", localityName: "", latitude: 0, longitude: 0, isDefault: false });
    setAddressDialogOpen(true);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold mb-8">My Profile</h1>

          {/* Profile Section */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="sm:w-40">
                  <Label className="mb-2 block">Profile Picture</Label>
                  <ImageUpload
                    value={profilePicture}
                    onChange={setProfilePicture}
                    entityType="user_profile"
                    entityId={user?.id}
                    className="w-40"
                  />
                </div>
                <div className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input value={user?.username || ""} disabled className="bg-muted" />
                    <p className="text-xs text-muted-foreground">Username cannot be changed</p>
                  </div>
                </div>
              </div>
              <Separator />
              <div className="flex justify-end">
                <Button onClick={handleSaveProfile} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Addresses Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                My Addresses
              </CardTitle>
              <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" onClick={openNewAddressDialog}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Address
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>
                      {editingAddress ? "Edit Address" : "Add New Address"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingAddress ? "Update your address details" : "Add a new delivery address"}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="addressName">Address Label</Label>
                      <Input
                        id="addressName"
                        placeholder="e.g., Home, Office, Parents"
                        value={addressForm.name}
                        onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="flatHouseNo">Flat/House No, Building</Label>
                      <Input
                        id="flatHouseNo"
                        placeholder="e.g., Flat 101, Tower A, Sunrise Apartments"
                        value={addressForm.flatHouseNo}
                        onChange={(e) => setAddressForm({ ...addressForm, flatHouseNo: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Locality</Label>
                      <LocationPicker
                        onLocationSelect={handleLocationSelect}
                        initialLocation={
                          addressForm.latitude
                            ? {
                                latitude: addressForm.latitude,
                                longitude: addressForm.longitude,
                                displayName: addressForm.localityName,
                              }
                            : undefined
                        }
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setAddressDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveAddress} disabled={savingAddress}>
                      {savingAddress ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Address"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {loadingAddresses ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : addresses.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="No addresses yet"
                  description="Add your delivery addresses to make ordering easier."
                  action={{
                    label: "Add Address",
                    onClick: openNewAddressDialog,
                  }}
                />
              ) : (
                <div className="space-y-4">
                  {addresses.map((address) => (
                    <motion.div
                      key={address.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-start gap-3">
                        <div className="bg-primary/10 rounded-lg p-2">
                          <MapPin className="h-5 w-5 text-primary" />
                        </div>
                        <div>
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
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(address)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteAddress(address.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}