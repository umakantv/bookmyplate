import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type AssetEntityType = 'user_profile' | 'kitchen_profile' | 'menu' | 'review';

@Entity('uploaded_assets')
export class UploadedAssetEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  entityType!: AssetEntityType;

  @Column()
  entityId!: string;

  @Column()
  urlPath!: string;

  @Column()
  createdBy!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
