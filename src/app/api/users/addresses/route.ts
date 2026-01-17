import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { AddressEntity } from '@/entities/Address';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const dataSource = await getDataSource();
    const addressRepository = dataSource.getRepository(AddressEntity);
    const addresses = await addressRepository.find({
      where: { userId: user.id },
      order: { isDefault: 'DESC', createdAt: 'DESC' },
    });

    return NextResponse.json({
      success: true,
      data: addresses,
    });
  } catch (error) {
    console.error('Get addresses error:', error);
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

    const body = await request.json();
    const { name, flatHouseNo, localityName, latitude, longitude, isDefault } = body;

    if (!name || !flatHouseNo || !localityName || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { success: false, error: 'All address fields are required' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const addressRepository = dataSource.getRepository(AddressEntity);

    // If this is set as default, remove default from other addresses
    if (isDefault) {
      await addressRepository.update(
        { userId: user.id, isDefault: true },
        { isDefault: false }
      );
    }

    const address = addressRepository.create({
      userId: user.id,
      name,
      flatHouseNo,
      localityName,
      latitude,
      longitude,
      isDefault: isDefault || false,
    });

    await addressRepository.save(address);

    return NextResponse.json({
      success: true,
      data: address,
    });
  } catch (error) {
    console.error('Create address error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
