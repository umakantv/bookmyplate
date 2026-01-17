import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('order_items')
export class OrderItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  orderId!: string;

  @Column()
  menuId!: string;

  @Column()
  quantity!: number;

  @Column({ type: 'float' })
  price!: number;

  @CreateDateColumn()
  createdAt!: Date;
}
