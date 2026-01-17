import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { OrderEntity } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { MenuEntity } from '@/entities/Menu';
import { KitchenEntity } from '@/entities/Kitchen';
import { AddressEntity } from '@/entities/Address';
import { UserEntity } from '@/entities/User';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { In } from 'typeorm';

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

        return {
          ...order,
          items: itemsWithMenu,
          kitchen,
          address,
          user: orderUser ? { name: orderUser.name, phone: orderUser.phone } : null,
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

    // Validate schedule if provided
    let schedule: MenuScheduleEntity | null = null;
    if (scheduleId) {
      schedule = await scheduleRepository.findOne({ where: { id: scheduleId } });
      if (!schedule) {
        return NextResponse.json(
          { success: false, error: 'Menu schedule not found' },
          { status: 400 }
        );
      }

      // Check if schedule is active
      if (!schedule.isActive) {
        return NextResponse.json(
          { success: false, error: 'This menu is no longer available for pre-order' },
          { status: 400 }
        );
      }

      // Check if user already has an active order for this menu/schedule
      // They must cancel their existing order first before placing a new one
      const existingOrders = await orderRepository.find({
        where: {
          userId: user.id,
          status: In(['pending', 'confirmed']),
        },
      });

      // Check if any existing order is for the same date and menu
      const scheduledDate = new Date(scheduledFor).toISOString().split('T')[0];
      for (const existingOrder of existingOrders) {
        const existingDate = new Date(existingOrder.scheduledFor).toISOString().split('T')[0];
        if (existingDate === scheduledDate) {
          // Check if this order contains the same menu item
          const existingItems = await orderItemRepository.find({
            where: { orderId: existingOrder.id },
          });
          
          for (const item of items) {
            const hasItem = existingItems.some((ei) => ei.menuId === item.menuId);
            if (hasItem) {
              return NextResponse.json(
                { 
                  success: false, 
                  error: 'You already have an active pre-order for this menu. Please cancel your existing order first if you want to change the quantity.',
                  code: 'EXISTING_ORDER'
                },
                { status: 400 }
              );
            }
          }
        }
      }

      // Calculate total quantity for this order
      const totalQuantity = items.reduce((sum: number, item: { menuId: string; quantity: number }) => sum + item.quantity, 0);

      // Check maxOrdersPerCustomer limit
      if (schedule.maxOrdersPerCustomer !== null && schedule.maxOrdersPerCustomer !== undefined) {
        if (totalQuantity > schedule.maxOrdersPerCustomer) {
          return NextResponse.json(
            { 
              success: false, 
              error: `Maximum ${schedule.maxOrdersPerCustomer} unit(s) allowed per customer for this menu` 
            },
            { status: 400 }
          );
        }
      }

      // Check if slots are available
      if (schedule.maxOrders !== null && schedule.maxOrders !== undefined) {
        const slotsRemaining = schedule.maxOrders - schedule.currentOrders;
        if (totalQuantity > slotsRemaining) {
          return NextResponse.json(
            { success: false, error: `Only ${slotsRemaining} slot(s) remaining for this menu` },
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

    // Update the schedule's current orders count
    if (schedule) {
      const totalQuantity = items.reduce((sum: number, item: { menuId: string; quantity: number }) => sum + item.quantity, 0);
      schedule.currentOrders += totalQuantity;
      await scheduleRepository.save(schedule);
    }

    // Fetch the saved order with relations
    const savedOrder = await orderRepository.findOne({
      where: { id: order.id },
    });

    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);
    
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
