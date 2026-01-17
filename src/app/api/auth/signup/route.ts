import { NextRequest, NextResponse } from 'next/server';
import { getDataSource } from '@/lib/database';
import { UserEntity } from '@/entities/User';
import { KitchenEntity } from '@/entities/Kitchen';
import { hashPassword, generateToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, role, name, kitchenTitle, region, city } = body;

    if (!username || !password || !role) {
      return NextResponse.json(
        { success: false, error: 'Username, password, and role are required' },
        { status: 400 }
      );
    }

    if (role !== 'customer' && role !== 'kitchen') {
      return NextResponse.json(
        { success: false, error: 'Role must be either customer or kitchen' },
        { status: 400 }
      );
    }

    if (role === 'kitchen' && (!kitchenTitle || !region || !city)) {
      return NextResponse.json(
        { success: false, error: 'Kitchen title, region, and city are required for kitchen owners' },
        { status: 400 }
      );
    }

    const dataSource = await getDataSource();
    const userRepository = dataSource.getRepository(UserEntity);

    // Check if username already exists
    const existingUser = await userRepository.findOne({ where: { username } });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Username already exists' },
        { status: 400 }
      );
    }

    // Create user
    const passwordHash = await hashPassword(password);
    const user = userRepository.create({
      username,
      passwordHash,
      role,
      name: name || username,
    });

    await userRepository.save(user);

    // If kitchen role, create kitchen profile
    if (role === 'kitchen') {
      const kitchenRepository = dataSource.getRepository(KitchenEntity);
      const kitchen = kitchenRepository.create({
        userId: user.id,
        title: kitchenTitle,
        region,
        city,
        isActive: true,
      });
      await kitchenRepository.save(kitchen);
    }

    // Generate token
    const token = generateToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    // Set cookie
    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
