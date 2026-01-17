"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, UtensilsCrossed, Pencil, Trash2, Loader2, Eye, EyeOff, Calendar, Coffee, Sun, Moon, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { MultiImageUpload } from "@/components/common/image-upload";
import { EmptyState } from "@/components/common/empty-state";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";

interface MenuImage {
  id: string;
  imageUrl: string;
}

type MealType = "breakfast" | "lunch" | "dinner";

interface Menu {
  id: string;
  name: string;
  description?: string;
  price: number;
  mealType: MealType;
  isAvailable: boolean;
  images?: MenuImage[];
}

interface MenuSchedule {
  id: string;
  menuId: string;
  availableDate: string;
  maxOrders?: number;
  currentOrders: number;
  isActive: boolean;
  menu?: Menu;
}

const mealTypeConfig = {
  breakfast: { icon: Coffee, label: "Breakfast", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  lunch: { icon: Sun, label: "Lunch", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  dinner: { icon: Moon, label: "Dinner", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
};

export default function MenusPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [schedules, setSchedules] = useState<MenuSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);
  const [schedulingMenu, setSchedulingMenu] = useState<Menu | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<MenuSchedule | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    mealType: "lunch" as MealType,
    isAvailable: true,
    images: [] as string[],
  });

  const [scheduleFormData, setScheduleFormData] = useState({
    dateRange: undefined as DateRange | undefined,
    maxOrders: "",
  });

  useEffect(() => {
    fetchMenus();
    fetchSchedules();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/menus?mine=true");
      const data = await response.json();
      if (data.success) {
        setMenus(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch menus:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedules = async () => {
    try {
      const response = await fetch("/api/menu-schedules?mine=true");
      const data = await response.json();
      if (data.success) {
        setSchedules(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch schedules:", error);
    }
  };

  const handleOpenDialog = (menu?: Menu) => {
    if (menu) {
      setEditingMenu(menu);
      setFormData({
        name: menu.name,
        description: menu.description || "",
        price: menu.price.toString(),
        mealType: menu.mealType || "lunch",
        isAvailable: menu.isAvailable,
        images: menu.images?.map((img) => img.imageUrl) || [],
      });
    } else {
      setEditingMenu(null);
      setFormData({
        name: "",
        description: "",
        price: "",
        mealType: "lunch",
        isAvailable: true,
        images: [],
      });
    }
    setDialogOpen(true);
  };

  const handleOpenScheduleDialog = (menu: Menu) => {
    setSchedulingMenu(menu);
    setScheduleFormData({
      dateRange: undefined,
      maxOrders: "",
    });
    setScheduleDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.price || !formData.mealType) {
      toast.error("Name, meal type, and price are required");
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price < 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setSaving(true);
    try {
      const url = editingMenu ? `/api/menus/${editingMenu.id}` : "/api/menus";
      const method = editingMenu ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description || null,
          price,
          mealType: formData.mealType,
          isAvailable: formData.isAvailable,
          images: formData.images,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(editingMenu ? "Menu updated" : "Menu created");
        setDialogOpen(false);
        fetchMenus();
      } else {
        toast.error(data.error || "Failed to save menu");
      }
    } catch (error) {
      toast.error("Failed to save menu");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSchedule = async () => {
    if (!schedulingMenu || !scheduleFormData.dateRange?.from || !scheduleFormData.dateRange?.to) {
      toast.error("Please select a date range");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/menu-schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuId: schedulingMenu.id,
          startDate: format(scheduleFormData.dateRange.from, "yyyy-MM-dd"),
          endDate: format(scheduleFormData.dateRange.to, "yyyy-MM-dd"),
          maxOrders: scheduleFormData.maxOrders ? parseInt(scheduleFormData.maxOrders) : null,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Schedule created successfully");
        setScheduleDialogOpen(false);
        fetchSchedules();
      } else {
        toast.error(data.error || "Failed to create schedule");
      }
    } catch (error) {
      toast.error("Failed to create schedule");
    } finally {
      setSaving(false);
    }
  };

  const handleScheduleClick = (schedule: MenuSchedule) => {
    setScheduleToDelete(schedule);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDeleteSchedule = async () => {
    if (!scheduleToDelete) return;

    setDeletingSchedule(true);
    try {
      const response = await fetch(`/api/menu-schedules?id=${scheduleToDelete.id}`, { method: "DELETE" });
      const data = await response.json();
      if (data.success) {
        toast.success("Schedule removed");
        fetchSchedules();
      } else {
        toast.error(data.error || "Failed to delete schedule");
      }
    } catch (error) {
      toast.error("Failed to delete schedule");
    } finally {
      setDeletingSchedule(false);
      setDeleteConfirmOpen(false);
      setScheduleToDelete(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this menu item?")) return;

    try {
      const response = await fetch(`/api/menus/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (data.success) {
        toast.success("Menu deleted");
        fetchMenus();
      } else {
        toast.error(data.error || "Failed to delete menu");
      }
    } catch (error) {
      toast.error("Failed to delete menu");
    }
  };

  const handleToggleAvailability = async (menu: Menu) => {
    try {
      const response = await fetch(`/api/menus/${menu.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !menu.isAvailable }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(menu.isAvailable ? "Menu hidden" : "Menu visible");
        fetchMenus();
      }
    } catch (error) {
      toast.error("Failed to update availability");
    }
  };

  const getSchedulesForMenu = (menuId: string) => {
    return schedules.filter((s) => s.menuId === menuId);
  };

  return (
    <main className="container mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Menu</h1>
            <p className="text-muted-foreground">Manage your dishes and schedule pre-orders</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Menu
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingMenu ? "Edit Menu" : "Create New Menu"}
                </DialogTitle>
                <DialogDescription>
                  {editingMenu ? "Update your menu details" : "Create a new menu for your kitchen"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Menu Title</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Hearty & Healthy Lunch from Sarita's Kitchen"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mealType">Meal Type</Label>
                  <Select
                    value={formData.mealType}
                    onValueChange={(value: MealType) => setFormData({ ...formData, mealType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select meal type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">
                        <div className="flex items-center gap-2">
                          <Coffee className="h-4 w-4" />
                          Breakfast
                        </div>
                      </SelectItem>
                      <SelectItem value="lunch">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4" />
                          Lunch
                        </div>
                      </SelectItem>
                      <SelectItem value="dinner">
                        <div className="flex items-center gap-2">
                          <Moon className="h-4 w-4" />
                          Dinner
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your menu..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Price (₹)</Label>
                  <Input
                    id="price"
                    type="number"
                    placeholder="0.00"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Availability</Label>
                    <p className="text-sm text-muted-foreground">Make this menu visible to customers</p>
                  </div>
                  <Switch
                    checked={formData.isAvailable}
                    onCheckedChange={(checked) => setFormData({ ...formData, isAvailable: checked })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Photos (Optional)</Label>
                  <MultiImageUpload
                    values={formData.images}
                    onChange={(images) => setFormData({ ...formData, images })}
                    entityType="menu"
                    entityId={editingMenu?.id}
                    maxImages={5}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Schedule Dialog */}
        <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Schedule Pre-orders</DialogTitle>
              <DialogDescription>
                Enable this menu for selected dates. Customers can pre-order for these dates.
              </DialogDescription>
            </DialogHeader>
            {schedulingMenu && (
              <div className="space-y-4 py-4">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="font-medium">{schedulingMenu.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatCurrency(schedulingMenu.price)} • {mealTypeConfig[schedulingMenu.mealType]?.label}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Select Date Range</Label>
                  <DateRangePicker
                    value={scheduleFormData.dateRange}
                    onChange={(range) => setScheduleFormData({ ...scheduleFormData, dateRange: range })}
                    minDate={new Date()}
                    placeholder="Pick dates for pre-orders"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxOrders">Maximum Pre-orders (Optional)</Label>
                  <Input
                    id="maxOrders"
                    type="number"
                    placeholder="Leave blank for unlimited"
                    value={scheduleFormData.maxOrders}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, maxOrders: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Set a limit on how many orders you can accept per day
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setScheduleDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSaveSchedule} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scheduling...
                  </>
                ) : (
                  "Schedule"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Schedule Confirmation Dialog */}
        <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Remove Scheduled Date?
              </AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3">
                  {scheduleToDelete && (
                    <>
                      <p>
                        Are you sure you want to remove the schedule for{" "}
                        <span className="font-semibold">
                          {format(new Date(scheduleToDelete.availableDate), "EEEE, MMMM d, yyyy")}
                        </span>
                        ?
                      </p>
                      {scheduleToDelete.currentOrders > 0 ? (
                        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg">
                          <p className="text-amber-800 dark:text-amber-200 font-medium">
                            ⚠️ Warning: This date has existing pre-orders!
                          </p>
                          <p className="text-amber-700 dark:text-amber-300 text-sm mt-1">
                            <span className="font-semibold">{scheduleToDelete.currentOrders}</span> order(s) have been placed
                            {scheduleToDelete.maxOrders && (
                              <> out of {scheduleToDelete.maxOrders} maximum</>
                            )}
                            .
                          </p>
                          <p className="text-amber-600 dark:text-amber-400 text-xs mt-2">
                            Removing this schedule will not automatically cancel existing orders. 
                            You should contact affected customers.
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No orders have been placed for this date yet.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingSchedule}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDeleteSchedule}
                disabled={deletingSchedule}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deletingSchedule ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Removing...
                  </>
                ) : (
                  "Remove Schedule"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : menus.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No menus yet"
            description="Create your first menu to start receiving pre-orders from customers."
            action={{
              label: "Create Menu",
              onClick: () => handleOpenDialog(),
            }}
          />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {menus.map((menu, index) => {
              const MealIcon = mealTypeConfig[menu.mealType]?.icon || Sun;
              const menuSchedules = getSchedulesForMenu(menu.id);
              
              return (
                <motion.div
                  key={menu.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={!menu.isAvailable ? "opacity-60" : ""}>
                    <div className="relative">
                      <div className="aspect-video overflow-hidden rounded-t-lg">
                        <img
                          src={menu.images?.[0]?.imageUrl || "/placeholder-food.jpg"}
                          alt={menu.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <Badge 
                        className={`absolute top-2 left-2 ${mealTypeConfig[menu.mealType]?.color || ""}`}
                        variant="secondary"
                      >
                        <MealIcon className="h-3 w-3 mr-1" />
                        {mealTypeConfig[menu.mealType]?.label}
                      </Badge>
                      {!menu.isAvailable && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-t-lg">
                          <span className="bg-white/90 px-3 py-1 rounded text-sm font-medium">
                            Hidden
                          </span>
                        </div>
                      )}
                    </div>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-lg line-clamp-1">{menu.name}</h3>
                        <span className="font-bold text-primary whitespace-nowrap ml-2">{formatCurrency(menu.price)}</span>
                      </div>
                      {menu.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {menu.description}
                        </p>
                      )}
                      
                      {/* Scheduled dates */}
                      {menuSchedules.length > 0 && (
                        <div className="mb-3 p-2 bg-muted/50 rounded-lg">
                          <p className="text-xs font-medium text-muted-foreground mb-1">Scheduled for (click to remove):</p>
                          <div className="flex flex-wrap gap-1">
                            {menuSchedules.slice(0, 3).map((schedule) => (
                              <Badge 
                                key={schedule.id} 
                                variant="outline" 
                                className={`text-xs cursor-pointer transition-colors ${
                                  schedule.currentOrders > 0 
                                    ? "hover:bg-amber-100 dark:hover:bg-amber-900/30 border-amber-300 dark:border-amber-700" 
                                    : "hover:bg-destructive/10"
                                }`}
                                onClick={() => handleScheduleClick(schedule)}
                              >
                                {format(new Date(schedule.availableDate), "MMM d")}
                                {schedule.currentOrders > 0 && (
                                  <span className="ml-1 text-amber-600 dark:text-amber-400">
                                    ({schedule.currentOrders}{schedule.maxOrders ? `/${schedule.maxOrders}` : ""})
                                  </span>
                                )}
                              </Badge>
                            ))}
                            {menuSchedules.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{menuSchedules.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenScheduleDialog(menu)}
                          >
                            <Calendar className="h-4 w-4 mr-1" />
                            Schedule
                          </Button>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleAvailability(menu)}
                            title={menu.isAvailable ? "Hide" : "Show"}
                          >
                            {menu.isAvailable ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(menu)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(menu.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </main>
  );
}
