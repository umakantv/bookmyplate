import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { MenuEntity } from '@/entities/Menu';
import { KitchenEntity } from '@/entities/Kitchen';
import { MenuImageEntity } from '@/entities/MenuImage';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const menuId = searchParams.get('menuId');
    const mine = searchParams.get('mine');

    const dataSource = await getDataSource();
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);

    if (mine === 'true') {
      const user = await getCurrentUser();
      if (!user || user.role !== 'kitchen') {
        return NextResponse.json(
          { success: false, error: 'Not authorized' },
          { status: 403 }
        );
      }

      const kitchenRepository = dataSource.getRepository(KitchenEntity);
      const kitchen = await kitchenRepository.findOne({
        where: { userId: user.id },
      });

      if (!kitchen) {
        return NextResponse.json(
          { success: false, error: 'Kitchen not found' },
          { status: 404 }
        );
      }

      const menuRepository = dataSource.getRepository(MenuEntity);
      const menus = await menuRepository.find({
        where: { kitchenId: kitchen.id },
      });

      const menuIds = menus.map((m) => m.id);

      if (menuIds.length === 0) {
        return NextResponse.json({
          success: true,
          data: [],
        });
      }

      const schedules = await scheduleRepository
        .createQueryBuilder('schedule')
        .leftJoinAndSelect('schedule.menu', 'menu')
        .where('schedule.menuId IN (:...menuIds)', { menuIds })
        .andWhere('schedule.availableDate >= :today', { today: new Date().toISOString().split('T')[0] })
        .orderBy('schedule.availableDate', 'ASC')
        .getMany();

      return NextResponse.json({
        success: true,
        data: schedules,
      });
    }

    if (menuId) {
      const schedules = await scheduleRepository.find({
        where: { menuId, isActive: true },
        order: { availableDate: 'ASC' },
      });

      return NextResponse.json({
        success: true,
        data: schedules,
      });
    }

    return NextResponse.json(
      { success: false, error: 'Menu ID or mine parameter required' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Get menu schedules error:', error);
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

    if (user.role !== 'kitchen') {
      return NextResponse.json(
        { success: false, error: 'Not a kitchen owner' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { menuId, startDate, endDate, maxOrders, maxOrdersPerCustomer } = body;

    if (!menuId || !startDate || !endDate) {
      return NextResponse.json(
        { success: false, error: 'Menu ID, start date, and end date are required' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    const menu = await menuRepository.findOne({
      where: { id: menuId, kitchenId: kitchen.id },
    });

    if (!menu) {
      return NextResponse.json(
        { success: false, error: 'Menu not found' },
        { status: 404 }
      );
    }

    // Generate dates between startDate and endDate
    const start = new Date(startDate);
    const end = new Date(endDate);
    const dates: string[] = [];

    const current = new Date(start);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    // Create schedules for each date
    const schedules: MenuScheduleEntity[] = [];
    for (const date of dates) {
      // Check if schedule already exists for this menu and date
      const existing = await scheduleRepository.findOne({
        where: { menuId, availableDate: date },
      });

      if (existing) {
        // Update existing
        existing.maxOrders = maxOrders || undefined;
        existing.maxOrdersPerCustomer = maxOrdersPerCustomer || undefined;
        existing.isActive = true;
        await scheduleRepository.save(existing);
        schedules.push(existing);
      } else {
        // Create new
        const schedule = scheduleRepository.create({
          menuId,
          availableDate: date,
          maxOrders: maxOrders || undefined,
          maxOrdersPerCustomer: maxOrdersPerCustomer || undefined,
          currentOrders: 0,
          isActive: true,
        });
        await scheduleRepository.save(schedule);
        schedules.push(schedule);
      }
    }

    return NextResponse.json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    console.error('Create menu schedule error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    if (user.role !== 'kitchen') {
      return NextResponse.json(
        { success: false, error: 'Not a kitchen owner' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const scheduleId = searchParams.get('id');

    if (!scheduleId) {
      return NextResponse.json(
        { success: false, error: 'Schedule ID is required' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    const schedule = await scheduleRepository.findOne({
      where: { id: scheduleId },
    });

    if (!schedule) {
      return NextResponse.json(
        { success: false, error: 'Schedule not found' },
        { status: 404 }
      );
    }

    // Verify the menu belongs to this kitchen
    const menu = await menuRepository.findOne({
      where: { id: schedule.menuId, kitchenId: kitchen.id },
    });

    if (!menu) {
      return NextResponse.json(
        { success: false, error: 'Not authorized to delete this schedule' },
        { status: 403 }
      );
    }

    await scheduleRepository.remove(schedule);

    return NextResponse.json({
      success: true,
      message: 'Schedule deleted',
    });
  } catch (error) {
    console.error('Delete menu schedule error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
