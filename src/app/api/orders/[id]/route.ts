import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { OrderEntity, OrderStatus } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { MenuEntity, DEFAULT_CUTOFF_TIMES, MealType } from '@/entities/Menu';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { KitchenEntity } from '@/entities/Kitchen';
import { AddressEntity } from '@/entities/Address';
import { UserEntity } from '@/entities/User';

// Check if cancellation is allowed based on cutoff time
// Cancellation is allowed until:
// - A day before the scheduled date, OR
// - Until the cutoff time on the scheduled date
function canCancelOrder(scheduledFor: Date, mealType: MealType, cutoffTime?: string): boolean {
  const now = new Date();
  const scheduleDate = new Date(scheduledFor);
  
  // Get effective cutoff time
  const effectiveCutoff = cutoffTime || DEFAULT_CUTOFF_TIMES[mealType] || '10:00';
  const [hours, minutes] = effectiveCutoff.split(':').map(Number);
  
  // Create cutoff datetime for the scheduled date
  const cutoffDateTime = new Date(scheduleDate);
  cutoffDateTime.setHours(hours, minutes, 0, 0);
  
  return now < cutoffDateTime;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { id } = params;
    const dataSource = await getDataSource();
    const orderRepository = dataSource.getRepository(OrderEntity);
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);
    const userRepository = dataSource.getRepository(UserEntity);

    const order = await orderRepository.findOne({
      where: { id },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check authorization
    if (user.role === 'customer' && order.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Not authorized' },
        { status: 403 }
      );
    }

    if (user.role === 'kitchen') {
      const kitchen = await kitchenRepository.findOne({
        where: { userId: user.id },
      });
      if (!kitchen || order.kitchenId !== kitchen.id) {
        return NextResponse.json(
          { success: false, error: 'Not authorized' },
          { status: 403 }
        );
      }
    }

    // Fetch related data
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

    // Check if cancellation is allowed (for display purposes)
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

    return NextResponse.json({
      success: true,
      data: {
        ...order,
        items: itemsWithMenu,
        kitchen,
        address,
        user: orderUser,
        canCancel,
      },
    });
  } catch (error) {
    console.error('Get order error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { id } = params;
    const body = await request.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json(
        { success: false, error: 'Status is required' },
        { status: 400 }
      );
    }

    const validStatuses: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const orderRepository = dataSource.getRepository(OrderEntity);
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);

    const order = await orderRepository.findOne({ where: { id } });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check authorization
    if (user.role === 'customer') {
      if (order.userId !== user.id) {
        return NextResponse.json(
          { success: false, error: 'Not authorized' },
          { status: 403 }
        );
      }
      // Customers can only cancel
      if (status !== 'cancelled') {
        return NextResponse.json(
          { success: false, error: 'Customers can only cancel orders' },
          { status: 403 }
        );
      }
      
      // Check if cancellation is still allowed based on cutoff time
      if (order.status !== 'pending' && order.status !== 'confirmed') {
        return NextResponse.json(
          { success: false, error: 'Order cannot be cancelled in current status' },
          { status: 400 }
        );
      }

      // Get the first item to check meal type and cutoff
      const items = await orderItemRepository.find({ where: { orderId: order.id } });
      if (items.length > 0) {
        const menu = await menuRepository.findOne({ where: { id: items[0].menuId } });
        if (menu && !canCancelOrder(order.scheduledFor, menu.mealType as MealType, menu.cutoffTime)) {
          return NextResponse.json(
            { success: false, error: 'Cancellation window has passed. Orders can only be cancelled before the cutoff time.' },
            { status: 400 }
          );
        }
      }
    }

    if (user.role === 'kitchen') {
      const kitchenRepository = dataSource.getRepository(KitchenEntity);
      const kitchen = await kitchenRepository.findOne({
        where: { userId: user.id },
      });
      if (!kitchen || order.kitchenId !== kitchen.id) {
        return NextResponse.json(
          { success: false, error: 'Not authorized' },
          { status: 403 }
        );
      }
    }

    // If cancelling, restore the slots in the schedule
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const items = await orderItemRepository.find({ where: { orderId: order.id } });
      const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
      
      // Find and update the schedule (we need to find it by date and menu)
      // Note: This is a simplified approach - in production you might want to store scheduleId in order
      for (const item of items) {
        const menu = await menuRepository.findOne({ where: { id: item.menuId } });
        if (menu) {
          const dateStr = order.scheduledFor.toISOString().split('T')[0];
          const schedule = await scheduleRepository.findOne({
            where: { 
              menuId: item.menuId,
              availableDate: dateStr,
            }
          });
          if (schedule && schedule.currentOrders >= item.quantity) {
            await scheduleRepository.decrement(
              { id: schedule.id },
              'currentOrders',
              item.quantity
            );
          }
        }
      }
    }

    await orderRepository.update({ id }, { status });

    const updatedOrder = await orderRepository.findOne({
      where: { id },
    });

    // Fetch related data
    const addressRepository = dataSource.getRepository(AddressEntity);
    const kitchenRepo = dataSource.getRepository(KitchenEntity);

    const items = await orderItemRepository.find({
      where: { orderId: id },
    });

    const itemsWithMenu = await Promise.all(
      items.map(async (item) => {
        const menu = await menuRepository.findOne({
          where: { id: item.menuId },
        });
        return { ...item, menu };
      })
    );

    const kitchen = await kitchenRepo.findOne({
      where: { id: order.kitchenId },
    });

    const address = await addressRepository.findOne({
      where: { id: order.addressId },
    });

    return NextResponse.json({
      success: true,
      data: { ...updatedOrder, items: itemsWithMenu, kitchen, address },
    });
  } catch (error) {
    console.error('Update order error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}