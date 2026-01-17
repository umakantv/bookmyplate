import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { KitchenEntity } from '@/entities/Kitchen';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    let kitchen = null;
    if (user.role === 'kitchen') {
      const dataSource = await getDataSource();
      const kitchenRepository = dataSource.getRepository(KitchenEntity);
      kitchen = await kitchenRepository.findOne({ where: { userId: user.id } });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profilePicture: user.profilePicture,
        kitchen: kitchen ? {
          id: kitchen.id,
          title: kitchen.title,
          description: kitchen.description,
          profilePicture: kitchen.profilePicture,
          region: kitchen.region,
          city: kitchen.city,
          isActive: kitchen.isActive,
        } : null,
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
