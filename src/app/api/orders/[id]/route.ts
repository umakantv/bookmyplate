import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { OrderEntity, OrderStatus } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { MenuEntity } from '@/entities/Menu';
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

    return NextResponse.json({
      success: true,
      data: {
        ...order,
        items: itemsWithMenu,
        kitchen,
        address,
        user: orderUser,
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

    await orderRepository.update({ id }, { status });

    const updatedOrder = await orderRepository.findOne({
      where: { id },
    });

    // Fetch related data
    const orderItemRepository = dataSource.getRepository(OrderItemEntity);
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
