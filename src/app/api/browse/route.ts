import { NextRequest, NextResponse } from 'next/server';
import { getDataSource } from '@/lib/database';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { MenuEntity, DEFAULT_CUTOFF_TIMES, MealType } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { KitchenEntity } from '@/entities/Kitchen';
import { KitchenDeliveryLocationEntity } from '@/entities/KitchenDeliveryLocation';
import { AddressEntity } from '@/entities/Address';
import { ReviewEntity } from '@/entities/Review';

// Calculate distance between two coordinates in km using Haversine formula
function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Check if current time is before cutoff for a given date and meal type
function isBeforeCutoff(scheduledDate: string, mealType: MealType, cutoffTime?: string): boolean {
  const now = new Date();
  const scheduleDate = new Date(scheduledDate);
  
  // Get the effective cutoff time (use default if not specified)
  const effectiveCutoff = cutoffTime || DEFAULT_CUTOFF_TIMES[mealType] || '10:00';
  const [hours, minutes] = effectiveCutoff.split(':').map(Number);
  
  // Create cutoff datetime for the scheduled date
  const cutoffDateTime = new Date(scheduleDate);
  cutoffDateTime.setHours(hours, minutes, 0, 0);
  
  // Orders are allowed if current time is before the cutoff
  return now < cutoffDateTime;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const addressId = searchParams.get('addressId');
    const mealTypes = searchParams.get('mealTypes'); // comma-separated: breakfast,lunch,dinner
    const sortBy = searchParams.get('sortBy') || 'price'; // price, rating, name
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    if (!date) {
      return NextResponse.json(
        { success: false, error: 'Date is required' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const scheduleRepository = dataSource.getRepository(MenuScheduleEntity);
    const menuRepository = dataSource.getRepository(MenuEntity);
    const menuImageRepository = dataSource.getRepository(MenuImageEntity);
    const kitchenRepository = dataSource.getRepository(KitchenEntity);
    const deliveryLocationRepository = dataSource.getRepository(KitchenDeliveryLocationEntity);
    const addressRepository = dataSource.getRepository(AddressEntity);
    const reviewRepository = dataSource.getRepository(ReviewEntity);

    // Get user's address if provided
    let userAddress: AddressEntity | null = null;
    if (addressId) {
      userAddress = await addressRepository.findOne({
        where: { id: addressId },
      });
    }

    // Build query for schedules
    let queryBuilder = scheduleRepository
      .createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.menu', 'menu')
      .leftJoin('menu.kitchen', 'kitchen')
      .addSelect(['kitchen.id', 'kitchen.title', 'kitchen.profilePicture', 'kitchen.city', 'kitchen.region'])
      .where('schedule.availableDate = :date', { date })
      .andWhere('schedule.isActive = :isActive', { isActive: true })
      .andWhere('menu.isAvailable = :menuAvailable', { menuAvailable: true })
      .andWhere('kitchen.isActive = :kitchenActive', { kitchenActive: true });

    // Filter by meal types if provided
    if (mealTypes) {
      const types = mealTypes.split(',').map((t) => t.trim());
      queryBuilder = queryBuilder.andWhere('menu.mealType IN (:...types)', { types });
    }

    // Filter out fully booked schedules
    queryBuilder = queryBuilder.andWhere(
      '(schedule.maxOrders IS NULL OR schedule.currentOrders < schedule.maxOrders)'
    );

    const schedules = await queryBuilder.getMany();

    // Get all relevant data
    const results = await Promise.all(
      schedules.map(async (schedule) => {
        const menu = schedule.menu;
        
        // Check cutoff time - skip menus that are past their cutoff
        if (!isBeforeCutoff(schedule.availableDate, menu.mealType as MealType, menu.cutoffTime)) {
          return null;
        }
        
        // Get kitchen
        const kitchen = await kitchenRepository.findOne({
          where: { id: menu.kitchenId },
        });

        if (!kitchen || !kitchen.isActive) {
          return null;
        }

        // If address is provided, check if kitchen delivers to user's locality
        if (userAddress) {
          const deliveryLocations = await deliveryLocationRepository.find({
            where: { kitchenId: kitchen.id },
          });

          // Check if any delivery location is within 5km of user's address
          const canDeliver = deliveryLocations.some((loc) => {
            const distance = getDistanceKm(
              userAddress.latitude,
              userAddress.longitude,
              loc.latitude,
              loc.longitude
            );
            return distance <= 5; // 5km radius
          });

          if (!canDeliver) {
            return null;
          }
        }

        // Get images
        const images = await menuImageRepository.find({
          where: { menuId: menu.id },
          order: { order: 'ASC' },
        });

        // Get kitchen rating
        const ratingResult = await reviewRepository
          .createQueryBuilder('review')
          .select('AVG(review.rating)', 'avgRating')
          .addSelect('COUNT(review.id)', 'reviewCount')
          .where('review.kitchenId = :kitchenId', { kitchenId: kitchen.id })
          .getRawOne();

        // Get effective cutoff time for display
        const effectiveCutoffTime = menu.cutoffTime || DEFAULT_CUTOFF_TIMES[menu.mealType as MealType] || '10:00';

        return {
          scheduleId: schedule.id,
          availableDate: schedule.availableDate,
          maxOrders: schedule.maxOrders,
          currentOrders: schedule.currentOrders,
          slotsRemaining: schedule.maxOrders ? schedule.maxOrders - schedule.currentOrders : null,
          cutoffTime: effectiveCutoffTime,
          menu: {
            id: menu.id,
            name: menu.name,
            description: menu.description,
            price: menu.price,
            mealType: menu.mealType,
            images: images.map((img) => ({ id: img.id, imageUrl: img.imageUrl })),
          },
          kitchen: {
            id: kitchen.id,
            title: kitchen.title,
            profilePicture: kitchen.profilePicture,
            city: kitchen.city,
            region: kitchen.region,
            avgRating: parseFloat(ratingResult?.avgRating) || 0,
            reviewCount: parseInt(ratingResult?.reviewCount) || 0,
          },
        };
      })
    );

    // Filter out null results
    let filteredResults = results.filter((r) => r !== null);

    // Sort results
    filteredResults.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'price':
          comparison = a.menu.price - b.menu.price;
          break;
        case 'rating':
          comparison = b.kitchen.avgRating - a.kitchen.avgRating;
          break;
        case 'name':
          comparison = a.menu.name.localeCompare(b.menu.name);
          break;
        default:
          comparison = a.menu.price - b.menu.price;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Paginate
    const total = filteredResults.length;
    const paginatedResults = filteredResults.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      success: true,
      data: {
        menus: paginatedResults,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Browse menus error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}