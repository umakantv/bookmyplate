import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { OrderEntity } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { MenuEntity, DEFAULT_CUTOFF_TIMES, MealType } from '@/entities/Menu';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { KitchenEntity } from '@/entities/Kitchen';
import { AddressEntity } from '@/entities/Address';
import { UserEntity } from '@/entities/User';

// Check if cancellation is allowed based on cutoff time
function canCancelOrder(scheduledFor: Date, mealType: MealType, cutoffTime?: string): boolean {
  const now = new Date();
  const scheduleDate = new Date(scheduledFor);
  
  const effectiveCutoff = cutoffTime || DEFAULT_CUTOFF_TIMES[mealType] || '10:00';
  const [hours, minutes] = effectiveCutoff.split(':').map(Number);
  
  const cutoffDateTime = new Date(scheduleDate);
  cutoffDateTime.setHours(hours, minutes, 0, 0);
  
  return now < cutoffDateTime;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const dataSource = await getDataSource();
    const orderRepository = dataSource.getRepository(OrderEntity);
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);
    const userRepository = dataSource.getRepository(UserEntity);

    // Build where conditions
    const whereConditions: Record<string, unknown> = {};
    
    if (user.role === 'customer') {
      whereConditions.userId = user.id;
    } else if (user.role === 'kitchen') {
      const kitchen = await kitchenRepository.findOne({
        where: { userId: user.id },
      });

      if (!kitchen) {
        return NextResponse.json(
          { success: false, error: 'Kitchen not found' },
          { status: 404 }
        );
      }

      whereConditions.kitchenId = kitchen.id;
    }

    if (status) {
      whereConditions.status = status;
    }

    const orders = await orderRepository.find({
      where: whereConditions,
      order: { createdAt: 'DESC' },
    });

    // Fetch related data for each order
    const ordersWithRelations = await Promise.all(
      orders.map(async (order) => {
        const items = await orderItemRepository.find({
          where: { orderId: order.id },
        });

        const itemsWithMenu = await Promise.all(
          items.map(async (item) => {
            const menu = await menuRepository.findOne({
              where: { id: item.menuId },
            });
            return { ...item, menu };
          })
        );

        const kitchen = await kitchenRepository.findOne({
          where: { id: order.kitchenId },
        });

        const address = await addressRepository.findOne({
          where: { id: order.addressId },
        });

        const orderUser = await userRepository.findOne({
          where: { id: order.userId },
        });

        // Check if cancellation is allowed
        let canCancel = false;
        if (order.status === 'pending' || order.status === 'confirmed') {
          const firstItem = items[0];
          if (firstItem) {
            const menu = await menuRepository.findOne({ where: { id: firstItem.menuId } });
            if (menu) {
              canCancel = canCancelOrder(order.scheduledFor, menu.mealType as MealType, menu.cutoffTime);
            }
          }
        }

        return {
          ...order,
          items: itemsWithMenu,
          kitchen,
          address,
          user: orderUser ? { name: orderUser.name, phone: orderUser.phone } : null,
          canCancel,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: ordersWithRelations,
    });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    if (user.role !== 'customer') {
      return NextResponse.json(
        { success: false, error: 'Only customers can place orders' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { kitchenId, addressId, scheduledFor, scheduleId, items } = body;

    if (!kitchenId || !addressId || !scheduledFor || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Kitchen ID, address ID, scheduled time, and items are required' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const orderRepository = dataSource.getRepository(OrderEntity);
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);

    // Calculate total quantity for checking slot availability
    const totalQuantity = items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0);

    // If scheduleId is provided, validate and check availability
    if (scheduleId) {
      const schedule = await scheduleRepository.findOne({
        where: { id: scheduleId },
      });

      if (!schedule) {
        return NextResponse.json(
          { success: false, error: 'Menu schedule not found' },
          { status: 404 }
        );
      }

      if (!schedule.isActive) {
        return NextResponse.json(
          { success: false, error: 'This menu is no longer available for the selected date' },
          { status: 400 }
        );
      }

      // Check if there are enough slots
      if (schedule.maxOrders !== null && schedule.maxOrders !== undefined) {
        const remainingSlots = schedule.maxOrders - schedule.currentOrders;
        if (totalQuantity > remainingSlots) {
          return NextResponse.json(
            { success: false, error: `Only ${remainingSlots} slots remaining for this menu` },
            { status: 400 }
          );
        }
      }
    }

    // Validate and calculate total
    let totalAmount = 0;
    const orderItems: { menuId: string; quantity: number; price: number }[] = [];

    for (const item of items) {
      const menu = await menuRepository.findOne({ where: { id: item.menuId } });
      if (!menu) {
        return NextResponse.json(
          { success: false, error: `Menu item ${item.menuId} not found` },
          { status: 400 }
        );
      }
      if (menu.kitchenId !== kitchenId) {
        return NextResponse.json(
          { success: false, error: 'All items must be from the same kitchen' },
          { status: 400 }
        );
      }
      
      // Check cutoff time
      const effectiveCutoff = menu.cutoffTime || DEFAULT_CUTOFF_TIMES[menu.mealType as MealType] || '10:00';
      const [hours, minutes] = effectiveCutoff.split(':').map(Number);
      const scheduleDate = new Date(scheduledFor);
      const cutoffDateTime = new Date(scheduleDate);
      cutoffDateTime.setHours(hours, minutes, 0, 0);
      
      if (new Date() >= cutoffDateTime) {
        return NextResponse.json(
          { success: false, error: `Orders for this menu must be placed before ${effectiveCutoff}` },
          { status: 400 }
        );
      }
      
      const itemTotal = menu.price * item.quantity;
      totalAmount += itemTotal;
      orderItems.push({
        menuId: item.menuId,
        quantity: item.quantity,
        price: menu.price,
      });
    }

    // Create order
    const order = orderRepository.create({
      userId: user.id,
      kitchenId,
      addressId,
      status: 'pending',
      totalAmount,
      scheduledFor: new Date(scheduledFor),
    });

    await orderRepository.save(order);

    // Create order items
    const savedItems = orderItems.map((item) =>
      orderItemRepository.create({
        orderId: order.id,
        menuId: item.menuId,
        quantity: item.quantity,
        price: item.price,
      })
    );

    await orderItemRepository.save(savedItems);

    // Update schedule's currentOrders count
    if (scheduleId) {
      await scheduleRepository.increment(
        { id: scheduleId },
        'currentOrders',
        totalQuantity
      );
    }

    // Fetch the saved order with relations
    const savedOrder = await orderRepository.findOne({
      where: { id: order.id },
    });

    const kitchen = await kitchenRepository.findOne({
      where: { id: kitchenId },
    });

    const address = await addressRepository.findOne({
      where: { id: addressId },
    });

    const orderItemsWithMenu = await Promise.all(
      savedItems.map(async (item) => {
        const menu = await menuRepository.findOne({
          where: { id: item.menuId },
        });
        return { ...item, menu };
      })
    );

    return NextResponse.json({
      success: true,
      data: { ...savedOrder, items: orderItemsWithMenu, kitchen, address },
    });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}