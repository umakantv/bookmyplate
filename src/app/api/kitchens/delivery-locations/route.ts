import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { KitchenEntity } from '@/entities/Kitchen';
import { KitchenDeliveryLocationEntity } from '@/entities/KitchenDeliveryLocation';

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

    const kitchen = await kitchenRepository.findOne({
      where: { userId: user.id },
    });

    if (!kitchen) {
      return NextResponse.json(
        { success: false, error: 'Kitchen not found' },
        { status: 404 }
      );
    }

    const locations = await locationRepository.find({
      where: { kitchenId: kitchen.id },
      order: { createdAt: 'DESC' },
    });

    return NextResponse.json({
      success: true,
      data: locations,
    });
  } catch (error) {
    console.error('Get delivery locations error:', error);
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
    const { localityName, latitude, longitude } = body;

    if (!localityName || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { success: false, error: 'Locality name, latitude, and longitude are required' },
        { status: 400 }
      );
    }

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

    const location = locationRepository.create({
      kitchenId: kitchen.id,
      localityName,
      latitude,
      longitude,
    });

    await locationRepository.save(location);

    return NextResponse.json({
      success: true,
      data: location,
    });
  } catch (error) {
    console.error('Create delivery location error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    const { locations } = body;

    if (!Array.isArray(locations)) {
      return NextResponse.json(
        { success: false, error: 'Locations must be an array' },
        { status: 400 }
      );
    }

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

    // Delete existing locations
    await locationRepository.delete({ kitchenId: kitchen.id });

    // Create new locations
    const newLocations = locations.map((loc: { localityName: string; latitude: number; longitude: number }) =>
      locationRepository.create({
        kitchenId: kitchen.id,
        localityName: loc.localityName,
        latitude: loc.latitude,
        longitude: loc.longitude,
      })
    );

    await locationRepository.save(newLocations);

    return NextResponse.json({
      success: true,
      data: newLocations,
    });
  } catch (error) {
    console.error('Update delivery locations error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
