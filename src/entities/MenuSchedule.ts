import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('menu_schedules')
export class MenuScheduleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  menuId!: string;

  @Column({ type: 'date' })
  availableDate!: string;

  @Column({ type: 'int', nullable: true })
  maxOrders?: number;

  @Column({ type: 'int', nullable: true })
  maxOrdersPerCustomer?: number;

  @Column({ type: 'int', default: 0 })
  currentOrders!: number;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne('MenuEntity', { eager: true })
  @JoinColumn({ name: 'menuId' })
  menu?: any;
}
