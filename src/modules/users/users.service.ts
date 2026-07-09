import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role?: string;
  department?: string;
  licenseNumber?: string;
  avatarColor?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  async create(input: CreateUserInput): Promise<User> {
    const existing = await this.usersRepo.findOne({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }
    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds');
    const passwordHash = await bcrypt.hash(input.password, saltRounds);

    const user = this.usersRepo.create({
      name: input.name,
      email: input.email.toLowerCase().trim(),
      passwordHash,
      role: input.role ?? 'Pulmonologist',
      department: input.department,
      licenseNumber: input.licenseNumber,
      avatarColor: input.avatarColor,
    });
    return this.usersRepo.save(user);
  }

  async findByEmailWithSecrets(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByIdWithRefreshToken(id: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.hashedRefreshToken')
      .where('user.id = :id', { id })
      .getOne();
  }

  async setHashedRefreshToken(userId: string, hashedRefreshToken: string | null): Promise<void> {
    await this.usersRepo.update(userId, { hashedRefreshToken });
  }

  async setPasswordResetToken(
    userId: string,
    tokenHash: string | null,
    expiresAt: Date | null,
  ): Promise<void> {
    await this.usersRepo.update(userId, {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: expiresAt,
    });
  }

  async findByResetTokenCandidate(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect(['user.passwordResetTokenHash', 'user.passwordResetExpiresAt'])
      .where('user.email = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepo.update(userId, { passwordHash });
  }
}
