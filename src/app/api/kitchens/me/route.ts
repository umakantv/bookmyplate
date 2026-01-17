import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { KitchenEntity } from '@/entities/Kitchen';
import { KitchenDeliveryLocationEntity } from '@/entities/KitchenDeliveryLocation';
import { MenuEntity } from '@/entities/Menu';
import { ReviewEntity } from '@/entities/Review';
import { UserEntity } from '@/entities/User';

export async function GET() {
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

    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const locationRepository = dataSource.getRepository(KitchenDeliveryLocationEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const reviewRepository = dataSource.getRepository(ReviewEntity);
    const userRepository = dataSource.getRepository(UserEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    // Get delivery locations
    const deliveryLocations = await locationRepository.find({
      where: { kitchenId: kitchen.id },
    });

    // Get menus
    const menus = await menuRepository.find({
      where: { kitchenId: kitchen.id },
    });

    // Get reviews with user info
    const reviews = await reviewRepository.find({
      where: { kitchenId: kitchen.id },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    const reviewsWithUsers = await Promise.all(
      reviews.map(async (r) => {
        const reviewUser = await userRepository.findOne({
          where: { id: r.userId },
        });
        return {
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          user: reviewUser ? { name: reviewUser.name, profilePicture: reviewUser.profilePicture } : null,
        };
      })
    );

    // Calculate average rating
    const ratingResult = await reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avgRating')
      .addSelect('COUNT(review.id)', 'reviewCount')
      .where('review.kitchenId = :kitchenId', { kitchenId: kitchen.id })
      .getRawOne();

    return NextResponse.json({
      success: true,
      data: {
        ...kitchen,
        deliveryLocations,
        menus,
        avgRating: parseFloat(ratingResult?.avgRating) || 0,
        reviewCount: parseInt(ratingResult?.reviewCount) || 0,
        reviews: reviewsWithUsers,
      },
    });
  } catch (error) {
    console.error('Get kitchen error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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
    const { title, description, profilePicture, region, city, latitude, longitude, isActive } = body;

    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const locationRepository = dataSource.getRepository(KitchenDeliveryLocationEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    const updates: Partial<KitchenEntity> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (profilePicture !== undefined) updates.profilePicture = profilePicture;
    if (region !== undefined) updates.region = region;
    if (city !== undefined) updates.city = city;
    if (latitude !== undefined) updates.latitude = latitude;
    if (longitude !== undefined) updates.longitude = longitude;
    if (isActive !== undefined) updates.isActive = isActive;

    await kitchenRepository.update({ id: kitchen.id }, updates);

    const updatedKitchen = await kitchenRepository.findOne({
      where: { id: kitchen.id },
    });

    const deliveryLocations = await locationRepository.find({
      where: { kitchenId: kitchen.id },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...updatedKitchen,
        deliveryLocations,
      },
    });
  } catch (error) {
    console.error('Update kitchen error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
