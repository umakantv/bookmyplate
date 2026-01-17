import { NextRequest, NextResponse } from 'next/server';
import { getDataSource } from '@/lib/database';
import { getCurrentUser } from '@/lib/auth';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { MenuEntity } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { KitchenEntity } from '@/entities/Kitchen';
import { KitchenDeliveryLocationEntity } from '@/entities/KitchenDeliveryLocation';
import { AddressEntity } from '@/entities/Address';
import { ReviewEntity } from '@/entities/Review';
import { OrderEntity } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { In } from 'typeorm';

// Calculate distance between two coordinates in km using Haversine formula
function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const addressId = searchParams.get('addressId');
    const mealTypes = searchParams.get('mealTypes'); // comma-separated: breakfast,lunch,dinner
    const sortBy = searchParams.get('sortBy') || 'price'; // price, rating, name
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!date) {
      return NextResponse.json(
        { success: false, error: 'Date is required' },
        { status: 400 }
      );
    }

    // Get current user for checking their existing orders
    const user = await getCurrentUser();

    const dataSource = await getDataSource();
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const deliveryLocationRepository = dataSource.getRepository(KitchenDeliveryLocationEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);
    const reviewRepository = dataSource.getRepository(ReviewEntity);
    const orderRepository = dataSource.getRepository(OrderEntity);
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);

    // Get user's address if provided
    let userAddress: AddressEntity | null = null;
    if (addressId) {
      userAddress = await addressRepository.findOne({
        where: { id: addressId },
      });
    }

    // Build query for schedules
    let queryBuilder = scheduleRepository
      .createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.menu', 'menu')
      .leftJoin('menu.kitchen', 'kitchen')
      .addSelect(['kitchen.id', 'kitchen.title', 'kitchen.profilePicture', 'kitchen.city', 'kitchen.region'])
      .where('schedule.availableDate = :date', { date })
      .andWhere('schedule.isActive = :isActive', { isActive: true })
      .andWhere('menu.isAvailable = :menuAvailable', { menuAvailable: true })
      .andWhere('kitchen.isActive = :kitchenActive', { kitchenActive: true });

    // Filter by meal types if provided
    if (mealTypes) {
      const types = mealTypes.split(',').map((t) => t.trim());
      queryBuilder = queryBuilder.andWhere('menu.mealType IN (:...types)', { types });
    }

    // Filter out fully booked schedules
    queryBuilder = queryBuilder.andWhere(
      '(schedule.maxOrders IS NULL OR schedule.currentOrders < schedule.maxOrders)'
    );

    const schedules = await queryBuilder.getMany();

    // Get user's existing orders for this date if logged in
    let userOrdersMap: Map<string, { orderId: string; quantity: number; canCancel: boolean }> = new Map();
    if (user) {
      // Get all orders for this user on the selected date that are not cancelled
      const userOrders = await orderRepository.find({
        where: {
          userId: user.id,
          status: In(['pending', 'confirmed', 'preparing']),
        },
      });

      // Filter orders for the selected date
      const ordersForDate = userOrders.filter(order => {
        const orderDate = new Date(order.scheduledFor).toISOString().split('T')[0];
        return orderDate === date;
      });

      // Get order items for these orders
      if (ordersForDate.length > 0) {
        const orderIds = ordersForDate.map(o => o.id);
        const orderItems = await orderItemRepository.find({
          where: { orderId: In(orderIds) },
        });

        // Build a map of menuId -> { orderId, quantity, canCancel }
        for (const item of orderItems) {
          const order = ordersForDate.find(o => o.id === item.orderId);
          if (order) {
            // Check if order can be cancelled (before midnight of the day before)
            const scheduledDate = new Date(order.scheduledFor);
            const cancelDeadline = new Date(scheduledDate);
            cancelDeadline.setDate(cancelDeadline.getDate() - 1);
            cancelDeadline.setHours(23, 59, 59, 999);
            const canCancel = new Date() <= cancelDeadline;

            const existing = userOrdersMap.get(item.menuId);
            if (existing) {
              existing.quantity += item.quantity;
            } else {
              userOrdersMap.set(item.menuId, {
                orderId: order.id,
                quantity: item.quantity,
                canCancel,
              });
            }
          }
        }
      }
    }

    // Get all relevant data
    const results = await Promise.all(
      schedules.map(async (schedule) => {
        const menu = schedule.menu;
        
        // Get kitchen
        const kitchen = await kitchenRepository.findOne({
          where: { id: menu.kitchenId },
        });

        if (!kitchen || !kitchen.isActive) {
          return null;
        }

        // If address is provided, check if kitchen delivers to user's locality
        if (userAddress) {
          const deliveryLocations = await deliveryLocationRepository.find({
            where: { kitchenId: kitchen.id },
          });

          // Check if any delivery location is within 5km of user's address
          const canDeliver = deliveryLocations.some((loc) => {
            const distance = getDistanceKm(
              userAddress.latitude,
              userAddress.longitude,
              loc.latitude,
              loc.longitude
            );
            return distance <= 5; // 5km radius
          });

          if (!canDeliver) {
            return null;
          }
        }

        // Get images
        const images = await menuImageRepository.find({
          where: { menuId: menu.id },
          order: { order: 'ASC' },
        });

        // Get kitchen rating
        const ratingResult = await reviewRepository
          .createQueryBuilder('review')
          .select('AVG(review.rating)', 'avgRating')
          .addSelect('COUNT(review.id)', 'reviewCount')
          .where('review.kitchenId = :kitchenId', { kitchenId: kitchen.id })
          .getRawOne();

        // Get user's pre-ordered quantity for this menu
        const userOrder = userOrdersMap.get(menu.id);

        return {
          scheduleId: schedule.id,
          availableDate: schedule.availableDate,
          maxOrders: schedule.maxOrders,
          currentOrders: schedule.currentOrders,
          slotsRemaining: schedule.maxOrders ? schedule.maxOrders - schedule.currentOrders : null,
          maxOrdersPerCustomer: schedule.maxOrdersPerCustomer || null,
          userPreOrder: userOrder ? {
            orderId: userOrder.orderId,
            quantity: userOrder.quantity,
            canCancel: userOrder.canCancel,
          } : null,
          menu: {
            id: menu.id,
            name: menu.name,
            description: menu.description,
            price: menu.price,
            mealType: menu.mealType,
            images: images.map((img) => ({ id: img.id, imageUrl: img.imageUrl })),
          },
          kitchen: {
            id: kitchen.id,
            title: kitchen.title,
            profilePicture: kitchen.profilePicture,
            city: kitchen.city,
            region: kitchen.region,
            avgRating: parseFloat(ratingResult?.avgRating) || 0,
            reviewCount: parseInt(ratingResult?.reviewCount) || 0,
          },
        };
      })
    );

    // Filter out null results
    let filteredResults = results.filter((r) => r !== null);

    // Sort results
    filteredResults.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'price':
          comparison = a.menu.price - b.menu.price;
          break;
        case 'rating':
          comparison = b.kitchen.avgRating - a.kitchen.avgRating;
          break;
        case 'name':
          comparison = a.menu.name.localeCompare(b.menu.name);
          break;
        default:
          comparison = a.menu.price - b.menu.price;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Paginate
    const total = filteredResults.length;
    const paginatedResults = filteredResults.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      success: true,
      data: {
        menus: paginatedResults,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Browse menus error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
