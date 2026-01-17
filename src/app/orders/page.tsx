"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ShoppingBag, Clock, CheckCircle, XCircle, ChefHat, Loader2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Header } from "@/components/layout/header";
import { PageLoading } from "@/components/common/loading";
import { EmptyState } from "@/components/common/empty-state";
import { PhoneRequiredModal } from "@/components/common/phone-required-modal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  menu: {
    id: string;
    name: string;
    mealType: string;
    cutoffTime?: string;
  };
}

interface Order {
  id: string;
  status: string;
  totalAmount: number;
  scheduledFor: string;
  createdAt: string;
  canCancel: boolean;
  kitchen: {
    id: string;
    title: string;
    profilePicture?: string;
    region: string;
    city: string;
  };
  items: OrderItem[];
  address: {
    name: string;
    flatHouseNo: string;
    localityName: string;
  };
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: "Pending", color: "bg-yellow-500", icon: Clock },
  confirmed: { label: "Confirmed", color: "bg-blue-500", icon: CheckCircle },
  preparing: { label: "Preparing", color: "bg-orange-500", icon: ChefHat },
  ready: { label: "Ready", color: "bg-green-500", icon: CheckCircle },
  delivered: { label: "Delivered", color: "bg-green-600", icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "bg-red-500", icon: XCircle },
};

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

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

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Order cancelled successfully");
        fetchOrders();
      } else {
        toast.error(data.error || "Failed to cancel order");
      }
    } catch (error) {
      toast.error("Failed to cancel order");
    } finally {
      setCancellingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "all") return true;
    if (activeTab === "active") return ["pending", "confirmed", "preparing", "ready"].includes(order.status);
    if (activeTab === "completed") return order.status === "delivered";
    if (activeTab === "cancelled") return order.status === "cancelled";
    return true;
  });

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
      <PhoneRequiredModal />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold mb-8">My Orders</h1>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-8">
              <TabsTrigger value="all">All Orders</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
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
                  title="No orders yet"
                  description={
                    activeTab === "all"
                      ? "Start exploring home kitchens and place your first order!"
                      : `No ${activeTab} orders found.`
                  }
                  action={
                    activeTab === "all"
                      ? {
                          label: "Browse Kitchens",
                          onClick: () => router.push("/browse"),
                        }
                      : undefined
                  }
                />
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order, index) => {
                    const status = statusConfig[order.status] || statusConfig.pending;
                    const StatusIcon = status.icon;
                    const isActive = ["pending", "confirmed"].includes(order.status);
                    
                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                <img
                                  src={order.kitchen.profilePicture || "/placeholder-kitchen.jpg"}
                                  alt={order.kitchen.title}
                                  className="w-12 h-12 rounded-lg object-cover"
                                />
                                <div>
                                  <CardTitle className="text-lg">{order.kitchen.title}</CardTitle>
                                  <p className="text-sm text-muted-foreground">
                                    {order.kitchen.region}, {order.kitchen.city}
                                  </p>
                                </div>
                              </div>
                              <Badge className={`${status.color} text-white gap-1`}>
                                <StatusIcon className="h-3 w-3" />
                                {status.label}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                              <span>Order placed: {formatDate(order.createdAt)}</span>
                              <span>•</span>
                              <span>Scheduled: {formatDate(order.scheduledFor)}</span>
                            </div>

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

                            <div className="text-sm">
                              <span className="text-muted-foreground">Delivery to: </span>
                              <span>{order.address.name} - {order.address.flatHouseNo}</span>
                            </div>

                            {isActive && (
                              <div className="flex items-center justify-between pt-2 border-t">
                                {order.canCancel ? (
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => handleCancelOrder(order.id)}
                                      disabled={cancellingId === order.id}
                                    >
                                      {cancellingId === order.id ? (
                                        <>
                                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                          Cancelling...
                                        </>
                                      ) : (
                                        "Cancel Order"
                                      )}
                                    </Button>
                                    <span className="text-xs text-muted-foreground">
                                      Cancel before cutoff time
                                    </span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <AlertCircle className="h-4 w-4" />
                                    <span>Cancellation window has passed</span>
                                  </div>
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
    </div>
  );
}