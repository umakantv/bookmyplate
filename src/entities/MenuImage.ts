import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('menu_images')
export class MenuImageEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  menuId!: string;

  @Column()
  imageUrl!: string;

  @Column({ default: 0 })
  order!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne('MenuEntity', 'images')
  @JoinColumn({ name: 'menuId' })
  menu?: any;
}
