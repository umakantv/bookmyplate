import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

// Default cutoff times for each meal type (in 24-hour format, e.g., "07:00" for 7 AM)
export const DEFAULT_CUTOFF_TIMES: Record<MealType, string> = {
  breakfast: '07:00', // 7 AM same day
  lunch: '10:00',     // 10 AM same day
  dinner: '16:00',    // 4 PM same day
};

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

  // Cutoff time for orders in HH:mm format (e.g., "10:00" for 10 AM)
  // Orders must be placed before this time on the delivery day
  @Column({ type: 'text', nullable: true })
  cutoffTime?: string;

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

  // Helper method to get the effective cutoff time
  getEffectiveCutoffTime(): string {
    return this.cutoffTime || DEFAULT_CUTOFF_TIMES[this.mealType] || '10:00';
  }
}