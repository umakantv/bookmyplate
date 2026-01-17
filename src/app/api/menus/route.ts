import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { MenuEntity, DEFAULT_CUTOFF_TIMES, MealType } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { KitchenEntity } from '@/entities/Kitchen';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kitchenId = searchParams.get('kitchenId');
    const mine = searchParams.get('mine');

    const dataSource = await getDataSource();
    const menuRepository = dataSource.getRepository(MenuEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);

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

      const menus = await menuRepository.find({
        where: { kitchenId: kitchen.id },
        order: { createdAt: 'DESC' },
      });

      // Fetch images for each menu and add effective cutoff time
      const menusWithImages = await Promise.all(
        menus.map(async (menu) => {
          const images = await menuImageRepository.find({
            where: { menuId: menu.id },
            order: { order: 'ASC' },
          });
          return { 
            ...menu, 
            images, 
            effectiveCutoffTime: menu.cutoffTime || DEFAULT_CUTOFF_TIMES[menu.mealType as MealType] || '10:00'
          };
        })
      );

      return NextResponse.json({
        success: true,
        data: menusWithImages,
      });
    }

    if (!kitchenId) {
      return NextResponse.json(
        { success: false, error: 'Kitchen ID is required' },
        { status: 400 }
      );
    }

    const menus = await menuRepository.find({
      where: { kitchenId, isAvailable: true },
      order: { createdAt: 'DESC' },
    });

    const menusWithImages = await Promise.all(
      menus.map(async (menu) => {
        const images = await menuImageRepository.find({
          where: { menuId: menu.id },
          order: { order: 'ASC' },
        });
        return { 
          ...menu, 
          images,
          effectiveCutoffTime: menu.cutoffTime || DEFAULT_CUTOFF_TIMES[menu.mealType as MealType] || '10:00'
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: menusWithImages,
    });
  } catch (error) {
    console.error('Get menus error:', error);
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
    const { name, description, price, mealType, cutoffTime, isAvailable, availableFrom, availableTo, images } = body;

    if (!name || price === undefined || !mealType) {
      return NextResponse.json(
        { success: false, error: 'Name, meal type, and price are required' },
        { status: 400 }
      );
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner'];
    if (!validMealTypes.includes(mealType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid meal type' },
        { status: 400 }
      );
    }

    // Validate cutoff time format if provided
    if (cutoffTime) {
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(cutoffTime)) {
        return NextResponse.json(
          { success: false, error: 'Invalid cutoff time format. Use HH:mm (e.g., 10:00)' },
          { status: 400 }
        );
      }
    }

    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    const menu = menuRepository.create({
      kitchenId: kitchen.id,
      name,
      description,
      price,
      mealType,
      cutoffTime: cutoffTime || undefined, // Use default if not specified
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      availableFrom: availableFrom ? new Date(availableFrom) : undefined,
      availableTo: availableTo ? new Date(availableTo) : undefined,
    });

    await menuRepository.save(menu);

    // Save images if provided
    if (images && Array.isArray(images)) {
      const menuImages = images.map((imageUrl: string, index: number) =>
        menuImageRepository.create({
          menuId: menu.id,
          imageUrl,
          order: index,
        })
      );
      await menuImageRepository.save(menuImages);
    }

    const savedMenu = await menuRepository.findOne({
      where: { id: menu.id },
    });

    const savedImages = await menuImageRepository.find({
      where: { menuId: menu.id },
      order: { order: 'ASC' },
    });

    return NextResponse.json({
      success: true,
      data: { 
        ...savedMenu, 
        images: savedImages,
        effectiveCutoffTime: savedMenu?.cutoffTime || DEFAULT_CUTOFF_TIMES[mealType as MealType] || '10:00'
      },
    });
  } catch (error) {
    console.error('Create menu error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}