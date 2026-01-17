import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { storage } from '@/lib/storage';
import { getDataSource } from '@/lib/database';
import { UploadedAssetEntity, AssetEntityType } from '@/entities/UploadedAsset';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path');
    const expires = searchParams.get('expires');
    const signature = searchParams.get('signature');
    const entityType = searchParams.get('entityType') as AssetEntityType | null;
    const entityId = searchParams.get('entityId');

    if (!path || !expires || !signature) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await storage.processUpload(
      path,
      parseInt(expires),
      signature,
      buffer
    );

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    // Save to uploaded_assets table if entityType and entityId are provided
    if (entityType && entityId && result.urlPath) {
      const dataSource = await getDataSource();
      const assetRepository = dataSource.getRepository(UploadedAssetEntity);
      
      const asset = assetRepository.create({
        entityType,
        entityId,
        urlPath: result.urlPath,
        createdBy: user.id,
      });
      
      await assetRepository.save(asset);
    }

    return NextResponse.json({
      success: true,
      data: {
        urlPath: result.urlPath,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
