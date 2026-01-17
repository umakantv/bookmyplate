export type UserRole = 'customer' | 'kitchen';

export interface User {
  id: string;
  username: string;
  email?: string;
  name?: string;
  phone?: string;
  role: UserRole;
  profilePicture?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Kitchen {
  id: string;
  userId: string;
  title: string;
  description?: string;
  profilePicture?: string;
  region: string;
  city: string;
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface KitchenDeliveryLocation {
  id: string;
  kitchenId: string;
  localityName: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export interface Menu {
  id: string;
  kitchenId: string;
  name: string;
  description?: string;
  price: number;
  mealType: MealType;
  isAvailable: boolean;
  availableFrom?: Date;
  availableTo?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MenuImage {
  id: string;
  menuId: string;
  imageUrl: string;
  order: number;
  createdAt: Date;
}

export interface MenuSchedule {
  id: string;
  menuId: string;
  availableDate: string;
  maxOrders?: number;
  currentOrders: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  menu?: Menu;
}

export interface Address {
  id: string;
  userId: string;
  name: string;
  flatHouseNo: string;
  localityName: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  id: string;
  userId: string;
  kitchenId: string;
  addressId: string;
  status: OrderStatus;
  totalAmount: number;
  scheduledFor: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

export interface OrderItem {
  id: string;
  orderId: string;
  menuId: string;
  quantity: number;
  price: number;
  createdAt: Date;
}

export interface Review {
  id: string;
  userId: string;
  kitchenId: string;
  orderId?: string;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UploadedAsset {
  id: string;
  entityType: 'user_profile' | 'kitchen_profile' | 'menu' | 'review';
  entityId: string;
  urlPath: string;
  createdBy: string;
  createdAt: Date;
}

export interface SignedUrlResponse {
  signedUrl: string;
  uploadPath: string;
  expiresAt: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
