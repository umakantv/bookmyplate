import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('kitchen_delivery_locations')
export class KitchenDeliveryLocationEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  kitchenId!: string;

  @Column()
  localityName!: string;

  @Column({ type: 'float' })
  latitude!: number;

  @Column({ type: 'float' })
  longitude!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne('KitchenEntity', 'deliveryLocations')
  @JoinColumn({ name: 'kitchenId' })
  kitchen?: any;
}
