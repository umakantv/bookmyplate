"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  ShoppingBag, 
  Clock, 
  CheckCircle, 
  XCircle, 
  ChefHat, 
  Loader2, 
  User,
  Calendar as CalendarIcon,
  Coffee,
  Sun,
  Moon,
  Filter,
  X,
  Package,
  TrendingUp
} from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { EmptyState } from "@/components/common/empty-state";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  menu: {
    id: string;
    name: string;
    mealType: string;
  };
}

interface Order {
  id: string;
  status: string;
  totalAmount: number;
  scheduledFor: string;
  createdAt: string;
  user?: {
    name?: string;
    phone?: string;
  };
  items: OrderItem[];
  address: {
    name: string;
    flatHouseNo: string;
    localityName: string;
  };
}

type MealType = "breakfast" | "lunch" | "dinner";

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: "Pending", color: "bg-yellow-500", icon: Clock },
  confirmed: { label: "Confirmed", color: "bg-blue-500", icon: CheckCircle },
  preparing: { label: "Preparing", color: "bg-orange-500", icon: ChefHat },
  ready: { label: "Ready", color: "bg-green-500", icon: CheckCircle },
  delivered: { label: "Delivered", color: "bg-green-600", icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "bg-red-500", icon: XCircle },
};

const mealTypeConfig = {
  breakfast: { icon: Coffee, label: "Breakfast", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400" },
  lunch: { icon: Sun, label: "Lunch", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
  dinner: { icon: Moon, label: "Dinner", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400" },
};

const nextStatus: Record<string, string> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "delivered",
};

export default function PreordersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  
  // Filters
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedMealTypes, setSelectedMealTypes] = useState<MealType[]>([]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/orders");
      const data = await response.json();
      if (data.success) {
        setOrders(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(`Order ${statusConfig[newStatus]?.label || newStatus}`);
        fetchOrders();
      } else {
        toast.error(data.error || "Failed to update order");
      }
    } catch (error) {
      toast.error("Failed to update order");
    }
  };

  const handleMealTypeToggle = (mealType: MealType) => {
    setSelectedMealTypes((prev) =>
      prev.includes(mealType)
        ? prev.filter((t) => t !== mealType)
        : [...prev, mealType]
    );
  };

  const clearFilters = () => {
    setSelectedDate(undefined);
    setSelectedMealTypes([]);
  };

  // Filter orders based on tab and filters
  const filteredOrders = orders.filter((order) => {
    // Tab filter
    if (activeTab !== "all" && order.status !== activeTab) {
      return false;
    }
    
    // Date filter
    if (selectedDate) {
      const orderDate = new Date(order.scheduledFor).toDateString();
      const filterDate = selectedDate.toDateString();
      if (orderDate !== filterDate) {
        return false;
      }
    }
    
    // Meal type filter
    if (selectedMealTypes.length > 0) {
      const orderMealTypes = order.items.map((item) => item.menu.mealType);
      const hasMatchingMealType = selectedMealTypes.some((mt) => orderMealTypes.includes(mt));
      if (!hasMatchingMealType) {
        return false;
      }
    }
    
    return true;
  });

  // Calculate counts
  const orderCounts = {
    pending: orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  };

  const hasActiveFilters = selectedDate !== undefined || selectedMealTypes.length > 0;

  return (
    <main className="container mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Pre-orders</h1>
          <p className="text-muted-foreground">Manage incoming orders from customers</p>
        </div>

        {/* Quick Stats - Active Orders */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          {(["pending", "confirmed", "preparing", "ready"] as const).map((status) => {
            const config = statusConfig[status];
            const count = orderCounts[status];
            return (
              <Card 
                key={status} 
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md",
                  activeTab === status && "ring-2 ring-primary"
                )} 
                onClick={() => setActiveTab(status)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold">{count}</p>
                      <p className="text-sm text-muted-foreground">{config.label}</p>
                    </div>
                    <div className={`${config.color} p-2 rounded-lg`}>
                      <config.icon className="h-5 w-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Summary Stats - Delivered & Cancelled */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-md",
              activeTab === "delivered" && "ring-2 ring-primary"
            )}
            onClick={() => setActiveTab("delivered")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-600">{orderCounts.delivered}</p>
                  <p className="text-sm text-muted-foreground">Delivered Orders</p>
                </div>
                <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg">
                  <Package className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className={cn(
              "cursor-pointer transition-all hover:shadow-md",
              activeTab === "cancelled" && "ring-2 ring-primary"
            )}
            onClick={() => setActiveTab("cancelled")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-red-600">{orderCounts.cancelled}</p>
                  <p className="text-sm text-muted-foreground">Cancelled Orders</p>
                </div>
                <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-lg">
                  <XCircle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters Section */}
        <div className="bg-card rounded-xl border p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters</span>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs ml-auto"
                onClick={clearFilters}
              >
                <X className="h-3 w-3 mr-1" />
                Clear all
              </Button>
            )}
          </div>
          
          <div className="flex flex-wrap gap-4">
            {/* Date Filter */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Scheduled Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[200px] justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {selectedDate ? format(selectedDate, "EEE, MMM d, yyyy") : "All dates"}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                  {selectedDate && (
                    <div className="p-3 border-t">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full"
                        onClick={() => setSelectedDate(undefined)}
                      >
                        Clear date
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>

            {/* Meal Type Filter */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Meal Type</label>
              <div className="flex gap-1">
                {(["breakfast", "lunch", "dinner"] as const).map((mealType) => {
                  const config = mealTypeConfig[mealType];
                  const Icon = config.icon;
                  const isSelected = selectedMealTypes.includes(mealType);
                  return (
                    <Button
                      key={mealType}
                      type="button"
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      className="px-3"
                      onClick={() => handleMealTypeToggle(mealType)}
                    >
                      <Icon className="h-4 w-4 mr-1" />
                      {config.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
              <span className="text-xs text-muted-foreground">Active:</span>
              {selectedDate && (
                <Badge variant="secondary" className="gap-1">
                  {format(selectedDate, "MMM d, yyyy")}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => setSelectedDate(undefined)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              {selectedMealTypes.map((type) => (
                <Badge key={type} variant="secondary" className="gap-1">
                  {mealTypeConfig[type].label}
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
            </div>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-8 flex-wrap h-auto gap-1">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
            <TabsTrigger value="preparing">Preparing</TabsTrigger>
            <TabsTrigger value="ready">Ready</TabsTrigger>
            <TabsTrigger value="delivered">Delivered</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredOrders.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No orders"
                description={
                  hasActiveFilters
                    ? "No orders match your current filters. Try adjusting your filters."
                    : activeTab === "all"
                    ? "You haven't received any orders yet."
                    : `No ${statusConfig[activeTab]?.label || activeTab} orders.`
                }
                action={
                  hasActiveFilters
                    ? {
                        label: "Clear Filters",
                        onClick: clearFilters,
                      }
                    : undefined
                }
              />
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Showing {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""}
                  {hasActiveFilters && " (filtered)"}
                </p>
                
                {filteredOrders.map((order, index) => {
                  const status = statusConfig[order.status] || statusConfig.pending;
                  const StatusIcon = status.icon;
                  const canAdvance = nextStatus[order.status];
                  
                  // Get meal types for this order
                  const orderMealTypes = [...new Set(order.items.map((item) => item.menu.mealType))];
                  
                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card>
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <CardTitle className="text-lg">
                                  Order #{order.id.slice(0, 8)}
                                </CardTitle>
                                {orderMealTypes.map((mt) => {
                                  const mtConfig = mealTypeConfig[mt as MealType];
                                  if (!mtConfig) return null;
                                  const MealIcon = mtConfig.icon;
                                  return (
                                    <Badge 
                                      key={mt} 
                                      variant="secondary" 
                                      className={`${mtConfig.color} text-xs`}
                                    >
                                      <MealIcon className="h-3 w-3 mr-1" />
                                      {mtConfig.label}
                                    </Badge>
                                  );
                                })}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">
                                Scheduled for {formatDate(order.scheduledFor)}
                              </p>
                            </div>
                            <Badge className={`${status.color} text-white gap-1 shrink-0`}>
                              <StatusIcon className="h-3 w-3" />
                              {status.label}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Customer Info */}
                          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                            <div className="bg-primary/10 p-2 rounded-full">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{order.user?.name || "Customer"}</p>
                              <p className="text-sm text-muted-foreground">{order.user?.phone || "No phone"}</p>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="space-y-2">
                            <h4 className="font-medium text-sm">Order Items</h4>
                            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                              {order.items.map((item) => (
                                <div key={item.id} className="flex justify-between text-sm">
                                  <span>{item.quantity}x {item.menu.name}</span>
                                  <span>{formatCurrency(item.price * item.quantity)}</span>
                                </div>
                              ))}
                              <div className="flex justify-between font-medium pt-2 border-t">
                                <span>Total</span>
                                <span>{formatCurrency(order.totalAmount)}</span>
                              </div>
                            </div>
                          </div>

                          {/* Delivery Address */}
                          <div className="text-sm">
                            <span className="text-muted-foreground">Deliver to: </span>
                            <span>{order.address.name} - {order.address.flatHouseNo}, {order.address.localityName}</span>
                          </div>

                          {/* Actions - Only for non-terminal statuses */}
                          {order.status !== "delivered" && order.status !== "cancelled" && (
                            <div className="flex items-center justify-between pt-2 border-t">
                              <Select
                                value={order.status}
                                onValueChange={(value) => handleUpdateStatus(order.id, value)}
                              >
                                <SelectTrigger className="w-[180px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="confirmed">Confirmed</SelectItem>
                                  <SelectItem value="preparing">Preparing</SelectItem>
                                  <SelectItem value="ready">Ready</SelectItem>
                                  <SelectItem value="delivered">Delivered</SelectItem>
                                  <SelectItem value="cancelled">Cancelled</SelectItem>
                                </SelectContent>
                              </Select>
                              
                              {canAdvance && (
                                <Button
                                  type="button"
                                  onClick={() => handleUpdateStatus(order.id, canAdvance)}
                                >
                                  Mark as {statusConfig[canAdvance].label}
                                </Button>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </motion.div>
    </main>
  );
}
