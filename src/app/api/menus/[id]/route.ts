import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { MenuEntity } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { KitchenEntity } from '@/entities/Kitchen';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const dataSource = await getDataSource();
    const menuRepository = dataSource.getRepository(MenuEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);

    const menu = await menuRepository.findOne({
      where: { id },
    });

    if (!menu) {
      return NextResponse.json(
        { success: false, error: 'Menu not found' },
        { status: 404 }
      );
    }

    // Fetch related data manually
    const images = await menuImageRepository.find({
      where: { menuId: id },
      order: { order: 'ASC' },
    });

    const kitchen = await kitchenRepository.findOne({
      where: { id: menu.kitchenId },
    });

    return NextResponse.json({
      success: true,
      data: { ...menu, images, kitchen },
    });
  } catch (error) {
    console.error('Get menu error:', error);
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

    if (user.role !== 'kitchen') {
      return NextResponse.json(
        { success: false, error: 'Not a kitchen owner' },
        { status: 403 }
      );
    }

    const { id } = params;
    const body = await request.json();
    const { name, description, price, mealType, isAvailable, availableFrom, availableTo, images } = body;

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

    const menu = await menuRepository.findOne({
      where: { id, kitchenId: kitchen.id },
    });

    if (!menu) {
      return NextResponse.json(
        { success: false, error: 'Menu not found' },
        { status: 404 }
      );
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner'];
    if (mealType && !validMealTypes.includes(mealType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid meal type' },
        { status: 400 }
      );
    }

    const updates: Partial<MenuEntity> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = price;
    if (mealType !== undefined) updates.mealType = mealType;
    if (isAvailable !== undefined) updates.isAvailable = isAvailable;
    if (availableFrom !== undefined) updates.availableFrom = availableFrom ? new Date(availableFrom) : undefined;
    if (availableTo !== undefined) updates.availableTo = availableTo ? new Date(availableTo) : undefined;

    await menuRepository.update({ id }, updates);

    // Update images if provided
    if (images && Array.isArray(images)) {
      await menuImageRepository.delete({ menuId: id });
      const menuImages = images.map((imageUrl: string, index: number) =>
        menuImageRepository.create({
          menuId: id,
          imageUrl,
          order: index,
        })
      );
      await menuImageRepository.save(menuImages);
    }

    const updatedMenu = await menuRepository.findOne({
      where: { id },
    });

    const updatedImages = await menuImageRepository.find({
      where: { menuId: id },
      order: { order: 'ASC' },
    });

    return NextResponse.json({
      success: true,
      data: { ...updatedMenu, images: updatedImages },
    });
  } catch (error) {
    console.error('Update menu error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    if (user.role !== 'kitchen') {
      return NextResponse.json(
        { success: false, error: 'Not a kitchen owner' },
        { status: 403 }
      );
    }

    const { id } = params;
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

    const menu = await menuRepository.findOne({
      where: { id, kitchenId: kitchen.id },
    });

    if (!menu) {
      return NextResponse.json(
        { success: false, error: 'Menu not found' },
        { status: 404 }
      );
    }

    // Delete images first
    await menuImageRepository.delete({ menuId: id });
    await menuRepository.delete({ id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete menu error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
