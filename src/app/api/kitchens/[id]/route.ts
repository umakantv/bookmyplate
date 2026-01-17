import { NextRequest, NextResponse } from 'next/server';
import { getDataSource } from '@/lib/database';
import { KitchenEntity } from '@/entities/Kitchen';
import { MenuEntity } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { ReviewEntity } from '@/entities/Review';
import { UserEntity } from '@/entities/User';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);
    const reviewRepository = dataSource.getRepository(ReviewEntity);
    const userRepository = dataSource.getRepository(UserEntity);

    const kitchen = await kitchenRepository.findOne({
      where: { id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    // Get menus with images
    const menus = await menuRepository.find({
      where: { kitchenId: kitchen.id, isAvailable: true },
    });

    const menusWithImages = await Promise.all(
      menus.map(async (menu) => {
        const images = await menuImageRepository.find({
          where: { menuId: menu.id },
          order: { order: 'ASC' },
        });
        return { ...menu, images };
      })
    );

    // Get reviews with user info
    const reviews = await reviewRepository.find({
      where: { kitchenId: kitchen.id },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    const reviewsWithUsers = await Promise.all(
      reviews.map(async (review) => {
        const user = await userRepository.findOne({
          where: { id: review.userId },
        });
        return {
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
          user: user ? { name: user.name, profilePicture: user.profilePicture } : null,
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
        avgRating: parseFloat(ratingResult?.avgRating) || 0,
        reviewCount: parseInt(ratingResult?.reviewCount) || 0,
        reviews: reviewsWithUsers,
        menus: menusWithImages,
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
