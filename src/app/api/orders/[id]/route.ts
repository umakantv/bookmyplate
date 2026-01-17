import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { OrderEntity, OrderStatus } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { MenuEntity } from '@/entities/Menu';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { KitchenEntity } from '@/entities/Kitchen';
import { AddressEntity } from '@/entities/Address';
import { UserEntity } from '@/entities/User';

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

    // Calculate if order can be cancelled (before midnight of day before)
    const scheduledDate = new Date(order.scheduledFor);
    const cancelDeadline = new Date(scheduledDate);
    cancelDeadline.setDate(cancelDeadline.getDate() - 1);
    cancelDeadline.setHours(23, 59, 59, 999);
    const canCancel = order.status !== 'cancelled' && order.status !== 'delivered' && new Date() <= cancelDeadline;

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
    const menuScheduleRepository = dataSource.getRepository(MenuScheduleEntity);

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

      // Check if cancellation is allowed (before midnight of day before scheduled delivery)
      const scheduledDate = new Date(order.scheduledFor);
      const cancelDeadline = new Date(scheduledDate);
      cancelDeadline.setDate(cancelDeadline.getDate() - 1);
      cancelDeadline.setHours(23, 59, 59, 999);
      
      if (new Date() > cancelDeadline) {
        return NextResponse.json(
          { success: false, error: 'Orders can only be cancelled before midnight of the day before delivery' },
          { status: 400 }
        );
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

    // If cancelling, update the menu schedule's currentOrders
    if (status === 'cancelled' && order.status !== 'cancelled') {
      // Get order items to calculate total quantity
      const orderItems = await orderItemRepository.find({
        where: { orderId: order.id },
      });

      const totalQuantity = orderItems.reduce((sum, item) => sum + item.quantity, 0);

      // Find the menu schedule for the same date and menu
      const orderDate = new Date(order.scheduledFor).toISOString().split('T')[0];
      
      for (const item of orderItems) {
        const schedule = await menuScheduleRepository.findOne({
          where: {
            menuId: item.menuId,
            availableDate: orderDate,
          },
        });

        if (schedule) {
          schedule.currentOrders = Math.max(0, schedule.currentOrders - item.quantity);
          await menuScheduleRepository.save(schedule);
        }
      }
    }

    await orderRepository.update({ id }, { status });

    const updatedOrder = await orderRepository.findOne({
      where: { id },
    });

    // Fetch related data
    const menuRepository = dataSource.getRepository(MenuEntity);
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
