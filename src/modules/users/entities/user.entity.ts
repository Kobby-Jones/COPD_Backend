import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { getInitials } from 'src/common/utils/string.util';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ default: 'Pulmonologist' })
  role: string;

  @Column({ nullable: true })
  department?: string;

  @Column({ nullable: true })
  licenseNumber?: string;

  @Column({ nullable: true })
  avatarColor?: string;

  @Column({ nullable: true, select: false })
  hashedRefreshToken?: string;

  @Column({ nullable: true, select: false })
  passwordResetTokenHash?: string;

  @Column({ nullable: true, select: false })
  passwordResetExpiresAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  get initials(): string {
    return getInitials(this.name);
  }
}
