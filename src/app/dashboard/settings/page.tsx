"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, MapPin, Plus, Trash2, Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { ImageUpload } from "@/components/common/image-upload";
import { LocationPicker } from "@/components/maps/location-picker";
import { LocationsMap } from "@/components/maps/locations-map";
import { EmptyState } from "@/components/common/empty-state";
import { useAuth } from "@/providers/auth-provider";
import { formatRelativeTime, getInitials } from "@/lib/utils";
import { toast } from "sonner";

interface DeliveryLocation {
  id?: string;
  localityName: string;
  latitude: number;
  longitude: number;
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
  isActive: boolean;
  avgRating: number;
  reviewCount: number;
  reviews: Review[];
  deliveryLocations: DeliveryLocation[];
}

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    profilePicture: undefined as string | undefined,
    region: "",
    city: "",
    isActive: true,
  });

  const [deliveryLocations, setDeliveryLocations] = useState<DeliveryLocation[]>([]);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [newLocation, setNewLocation] = useState<DeliveryLocation | null>(null);
  const [savingLocations, setSavingLocations] = useState(false);

  useEffect(() => {
    fetchKitchen();
  }, []);

  const fetchKitchen = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/kitchens/me");
      const data = await response.json();
      if (data.success) {
        setKitchen(data.data);
        setFormData({
          title: data.data.title,
          description: data.data.description || "",
          profilePicture: data.data.profilePicture,
          region: data.data.region,
          city: data.data.city,
          isActive: data.data.isActive,
        });
        setDeliveryLocations(data.data.deliveryLocations || []);
      }
    } catch (error) {
      console.error("Failed to fetch kitchen:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!formData.title || !formData.region || !formData.city) {
      toast.error("Title, region, and city are required");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/kitchens/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Kitchen profile updated");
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
    setNewLocation({
      localityName: location.displayName.split(",")[0],
      latitude: location.latitude,
      longitude: location.longitude,
    });
  };

  const handleAddLocation = () => {
    if (!newLocation) {
      toast.error("Please select a location");
      return;
    }
    setDeliveryLocations([...deliveryLocations, newLocation]);
    setNewLocation(null);
    setLocationDialogOpen(false);
  };

  const handleRemoveLocation = (index: number) => {
    const updated = [...deliveryLocations];
    updated.splice(index, 1);
    setDeliveryLocations(updated);
  };

  const handleSaveLocations = async () => {
    setSavingLocations(true);
    try {
      const response = await fetch("/api/kitchens/delivery-locations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locations: deliveryLocations }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Delivery locations updated");
        setDeliveryLocations(data.data);
      } else {
        toast.error(data.error || "Failed to update locations");
      }
    } catch (error) {
      toast.error("Failed to update locations");
    } finally {
      setSavingLocations(false);
    }
  };

  if (loading) {
    return (
      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-8 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your kitchen profile and delivery areas</p>
        </div>

        <Tabs defaultValue="profile">
          <TabsList className="mb-8">
            <TabsTrigger value="profile" className="gap-2">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="delivery" className="gap-2">
              <MapPin className="h-4 w-4" />
              Delivery Locations
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Kitchen Profile</CardTitle>
                <CardDescription>
                  Update your kitchen details that customers will see
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="sm:w-48">
                    <Label className="mb-2 block">Profile Picture</Label>
                    <ImageUpload
                      value={formData.profilePicture}
                      onChange={(url) => setFormData({ ...formData, profilePicture: url })}
                      entityType="kitchen_profile"
                      entityId={kitchen?.id}
                      className="w-48"
                    />
                  </div>
                  <div className="flex-1 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Kitchen Name</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="e.g., Sarita's Home Kitchen"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Tell customers about your kitchen and specialties..."
                        rows={4}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="region">Region/Area</Label>
                    <Input
                      id="region"
                      value={formData.region}
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                      placeholder="e.g., Gachibowli"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g., Hyderabad"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label>Kitchen Active</Label>
                    <p className="text-sm text-muted-foreground">
                      {formData.isActive 
                        ? "Your kitchen is visible to customers" 
                        : "Your kitchen is hidden from customers"}
                    </p>
                  </div>
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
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

                {/* Reviews Section */}
                {kitchen && kitchen.reviews.length > 0 && (
                  <div className="pt-6 border-t">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Customer Reviews</h3>
                      <Badge variant="secondary" className="gap-1">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        {kitchen.avgRating.toFixed(1)} ({kitchen.reviewCount} reviews)
                      </Badge>
                    </div>
                    <div className="space-y-4">
                      {kitchen.reviews.slice(0, 5).map((review) => (
                        <div key={review.id} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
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
                              <p className="text-sm text-muted-foreground">{review.comment}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Delivery Locations Tab */}
          <TabsContent value="delivery">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>Delivery Locations</CardTitle>
                  <CardDescription>
                    Add localities where you can deliver food
                  </CardDescription>
                </div>
                <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Locality
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Add Delivery Locality</DialogTitle>
                      <DialogDescription>
                        Search and select a locality where you can deliver
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <LocationPicker
                        onLocationSelect={handleLocationSelect}
                      />
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setLocationDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleAddLocation} disabled={!newLocation}>
                        Add Locality
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="space-y-6">
                {deliveryLocations.length === 0 ? (
                  <EmptyState
                    icon={MapPin}
                    title="No delivery locations"
                    description="Add localities where you can deliver to start receiving orders from those areas."
                    action={{
                      label: "Add Locality",
                      onClick: () => setLocationDialogOpen(true),
                    }}
                  />
                ) : (
                  <>
                    <LocationsMap locations={deliveryLocations} />
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Selected Localities</h4>
                      <div className="flex flex-wrap gap-2">
                        {deliveryLocations.map((location, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="gap-1 pr-1 group"
                          >
                            <MapPin className="h-3 w-3" />
                            {location.localityName}
                            <button
                              onClick={() => handleRemoveLocation(index)}
                              className="ml-1 p-1 rounded hover:bg-destructive hover:text-destructive-foreground transition-colors"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div className="flex justify-end">
                      <Button onClick={handleSaveLocations} disabled={savingLocations}>
                        {savingLocations ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          "Save Locations"
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </main>
  );
}