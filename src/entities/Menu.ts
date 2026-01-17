import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

@Entity('menus')
export class MenuEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  kitchenId!: string;

  @Column()
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'float' })
  price!: number;

  @Column({ type: 'text', default: 'lunch' })
  mealType!: MealType;

  @Column({ default: true })
  isAvailable!: boolean;

  @Column({ type: 'datetime', nullable: true })
  availableFrom?: Date;

  @Column({ type: 'datetime', nullable: true })
  availableTo?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne('KitchenEntity', 'menus')
  @JoinColumn({ name: 'kitchenId' })
  kitchen?: any;

  @OneToMany('MenuImageEntity', 'menu')
  images?: any[];
}
