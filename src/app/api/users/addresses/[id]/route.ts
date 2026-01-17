import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDataSource } from '@/lib/database';
import { AddressEntity } from '@/entities/Address';

export async function GET(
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

    const { id } = params;
    const dataSource = await getDataSource();
    const addressRepository = dataSource.getRepository(AddressEntity);
    const address = await addressRepository.findOne({
      where: { id, userId: user.id },
    });

    if (!address) {
      return NextResponse.json(
        { success: false, error: 'Address not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: address,
    });
  } catch (error) {
    console.error('Get address error:', error);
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

    const { id } = params;
    const body = await request.json();
    const { name, flatHouseNo, localityName, latitude, longitude, isDefault } = body;

    const dataSource = await getDataSource();
    const addressRepository = dataSource.getRepository(AddressEntity);

    const address = await addressRepository.findOne({
      where: { id, userId: user.id },
    });

    if (!address) {
      return NextResponse.json(
        { success: false, error: 'Address not found' },
        { status: 404 }
      );
    }

    // If setting as default, remove default from other addresses
    if (isDefault) {
      await addressRepository.update(
        { userId: user.id, isDefault: true },
        { isDefault: false }
      );
    }

    const updates: Partial<AddressEntity> = {};
    if (name !== undefined) updates.name = name;
    if (flatHouseNo !== undefined) updates.flatHouseNo = flatHouseNo;
    if (localityName !== undefined) updates.localityName = localityName;
    if (latitude !== undefined) updates.latitude = latitude;
    if (longitude !== undefined) updates.longitude = longitude;
    if (isDefault !== undefined) updates.isDefault = isDefault;

    await addressRepository.update({ id }, updates);

    const updatedAddress = await addressRepository.findOne({ where: { id } });

    return NextResponse.json({
      success: true,
      data: updatedAddress,
    });
  } catch (error) {
    console.error('Update address error:', error);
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

    const { id } = params;
    const dataSource = await getDataSource();
    const addressRepository = dataSource.getRepository(AddressEntity);

    const address = await addressRepository.findOne({
      where: { id, userId: user.id },
    });

    if (!address) {
      return NextResponse.json(
        { success: false, error: 'Address not found' },
        { status: 404 }
      );
    }

    await addressRepository.delete({ id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete address error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
