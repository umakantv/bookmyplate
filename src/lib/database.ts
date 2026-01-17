import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { UserEntity } from '@/entities/User';
import { KitchenEntity } from '@/entities/Kitchen';
import { KitchenDeliveryLocationEntity } from '@/entities/KitchenDeliveryLocation';
import { MenuEntity } from '@/entities/Menu';
import { MenuImageEntity } from '@/entities/MenuImage';
import { MenuScheduleEntity } from '@/entities/MenuSchedule';
import { AddressEntity } from '@/entities/Address';
import { OrderEntity } from '@/entities/Order';
import { OrderItemEntity } from '@/entities/OrderItem';
import { ReviewEntity } from '@/entities/Review';
import { UploadedAssetEntity } from '@/entities/UploadedAsset';

let dataSource: DataSource | null = null;

export const getDataSource = async (): Promise<DataSource> => {
  if (dataSource && dataSource.isInitialized) {
    return dataSource;
  }

  dataSource = new DataSource({
    type: 'sqljs',
    autoSave: true,
    location: process.env.DATABASE_PATH || 'bookmyplate.sqlite',
    synchronize: true,
    logging: process.env.NODE_ENV === 'development',
    entities: [
      UserEntity,
      KitchenEntity,
      KitchenDeliveryLocationEntity,
      MenuEntity,
      MenuImageEntity,
      MenuScheduleEntity,
      AddressEntity,
      OrderEntity,
      OrderItemEntity,
      ReviewEntity,
      UploadedAssetEntity,
    ],
  });

  await dataSource.initialize();
  return dataSource;
};

export const closeDataSource = async (): Promise<void> => {
  if (dataSource && dataSource.isInitialized) {
    await dataSource.destroy();
    dataSource = null;
  }
};
