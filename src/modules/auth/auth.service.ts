import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { getInitials } from 'src/common/utils/string.util';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  licenseNumber?: string;
  initials: string;
  avatarColor?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<{ user: PublicUser } & AuthTokens> {
    const user = await this.usersService.create(dto);
    const tokens = await this.issueTokens(user.id, user.email, user.name, user.role);
    return { user: this.toPublicUser(user), ...tokens };
  }

  async login(dto: LoginDto): Promise<{ user: PublicUser } & AuthTokens> {
    const user = await this.usersService.findByEmailWithSecrets(dto.email);
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.issueTokens(user.id, user.email, user.name, user.role);
    return { user: this.toPublicUser(user), ...tokens };
  }

  async refresh(userId: string, refreshToken: string): Promise<AuthTokens> {
    const user = await this.usersService.findByIdWithRefreshToken(userId);
    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Access denied');
    }
    const matches = await bcrypt.compare(refreshToken, user.hashedRefreshToken);
    if (!matches) throw new UnauthorizedException('Access denied');

    return this.issueTokens(user.id, user.email, user.name, user.role);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.setHashedRefreshToken(userId, null);
  }

  async forgotPassword(email: string): Promise<{ message: string; devToken?: string }> {
    const user = await this.usersService.findByResetTokenCandidate(email);
    // Always respond the same way, whether or not the account exists, to avoid
    // leaking which emails are registered.
    const genericResponse = { message: `If an account exists for ${email}, a reset link has been sent.` };
    if (!user) return genericResponse;

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes

    await this.usersService.setPasswordResetToken(user.id, tokenHash, expiresAt);

    // No email provider is wired up in this environment; log it instead and
    // surface the raw token in non-production responses so the flow is testable.
    this.logger.log(`Password reset token for ${email}: ${rawToken} (expires ${expiresAt.toISOString()})`);

    const isProd = this.configService.get<string>('nodeEnv') === 'production';
    return isProd ? genericResponse : { ...genericResponse, devToken: rawToken };
  }

  async resetPassword(token: string, newPassword: string, email?: string): Promise<{ message: string }> {
    if (!email) {
      throw new BadRequestException('email is required alongside the reset token');
    }
    const user = await this.usersService.findByResetTokenCandidate(email);
    if (!user || !user.passwordResetTokenHash || !user.passwordResetExpiresAt) {
      throw new BadRequestException('Invalid or expired reset token');
    }
    if (user.passwordResetExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Reset token has expired');
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    if (tokenHash !== user.passwordResetTokenHash) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds');
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    await this.usersService.updatePassword(user.id, passwordHash);
    await this.usersService.setPasswordResetToken(user.id, null, null);

    return { message: 'Password has been reset successfully' };
  }

  private async issueTokens(userId: string, email: string, name: string, role: string): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: userId, email, name, role };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('auth.accessSecret'),
      expiresIn: this.configService.get<string>('auth.accessExpiresIn'),
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('auth.refreshSecret'),
      expiresIn: this.configService.get<string>('auth.refreshExpiresIn'),
    });

    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds');
    const hashedRefreshToken = await bcrypt.hash(refreshToken, saltRounds);
    await this.usersService.setHashedRefreshToken(userId, hashedRefreshToken);

    return { accessToken, refreshToken };
  }

  private toPublicUser(user: {
    id: string;
    name: string;
    email: string;
    role: string;
    department?: string;
    licenseNumber?: string;
    avatarColor?: string;
  }): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      licenseNumber: user.licenseNumber,
      initials: getInitials(user.name),
      avatarColor: user.avatarColor,
    };
  }
}
