import { NextRequest, NextResponse } from 'next/server';
import { getDataSource } from '@/lib/database';
import { KitchenEntity } from '@/entities/Kitchen';
import { ReviewEntity } from '@/entities/Review';
import { MenuEntity } from '@/entities/Menu';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get('city');
    const region = searchParams.get('region');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const dataSource = await getDataSource();
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const reviewRepository = dataSource.getRepository(ReviewEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);

    const queryBuilder = kitchenRepository
      .createQueryBuilder('kitchen')
      .where('kitchen.isActive = :isActive', { isActive: true });

    if (city) {
      queryBuilder.andWhere('kitchen.city = :city', { city });
    }

    if (region) {
      queryBuilder.andWhere('kitchen.region = :region', { region });
    }

    if (search) {
      queryBuilder.andWhere('kitchen.title LIKE :search', { search: `%${search}%` });
    }

    const [kitchens, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Get average ratings and menus for each kitchen
    const kitchensWithData = await Promise.all(
      kitchens.map(async (kitchen) => {
        const ratingResult = await reviewRepository
          .createQueryBuilder('review')
          .select('AVG(review.rating)', 'avgRating')
          .addSelect('COUNT(review.id)', 'reviewCount')
          .where('review.kitchenId = :kitchenId', { kitchenId: kitchen.id })
          .getRawOne();

        const menus = await menuRepository.find({
          where: { kitchenId: kitchen.id, isAvailable: true },
          select: ['id'],
        });

        return {
          ...kitchen,
          avgRating: parseFloat(ratingResult?.avgRating) || 0,
          reviewCount: parseInt(ratingResult?.reviewCount) || 0,
          menus,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        kitchens: kitchensWithData,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get kitchens error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
