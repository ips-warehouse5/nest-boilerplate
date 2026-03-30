import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

import { UsersService } from '@modules/users/users.service';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { LoggerService } from '@common/logger/logger.service';
import { SessionService } from './sessions/session.service';
import { TokenService } from './tokens/token.service';
import { Request } from 'express';
import { getDeviceInfo } from '../../common/utils/device.util';
import { RefreshTokenPayload } from 'src/types/jwt.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly logger: LoggerService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
  ) {}

  async register(registerDetails: RegisterDto) {
    try {
      const existingUser = await this.usersService.findByEmail(
        registerDetails.email,
      );

      if (existingUser) {
        this.logger.warn(
          `User already exists: ${registerDetails.email}`,
          AuthService.name,
        );
        throw new UnauthorizedException('User already exists');
      }

      const user = await this.usersService.createUser(registerDetails);

      return user;
    } catch (error) {
      this.logger.error(
        `Registration failed for ${registerDetails.email}`,
        error instanceof Error ? error.stack : String(error),
        AuthService.name,
      );
      throw error;
    }
  }

  async login(
    loginDto: LoginDto,
    req: Request,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      this.logger.log('Login attempt', AuthService.name);
      const { email, password } = loginDto;

      const user = await this.usersService.findByEmail(email);

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role.name,
        tokenVersion: user.token_version,
      };

      const accessToken = await this.jwtService.signAsync(payload);

      // NEW: extract device info from user-agent
      const userAgent = req.headers['user-agent'] || '';
      const deviceInfo = getDeviceInfo(userAgent);

      const ipAddress = req.ips.length ? req.ips[0] : req.ip;

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const sessionDetails = await this.sessionService.createSession({
        user_id: user.id,
        ...deviceInfo,
        ip_address: ipAddress,
        expires_at: expiresAt,
        last_active_at: new Date(),
      });

      const refreshToken = this.tokenService.generateRefreshToken({
        sub: user.id,
        sessionId: sessionDetails.id,
      });

      const refreshTokenHash =
        await this.tokenService.hashRefreshToken(refreshToken);

      await this.sessionService.updateSessionToken(
        sessionDetails.id,
        refreshTokenHash,
        expiresAt,
      );

      return {
        accessToken,
        refreshToken,
      };
    } catch (error) {
      this.logger.error(
        `Login failed for ${loginDto.email}`,
        error instanceof Error ? error.stack : String(error),
        AuthService.name,
      );
      throw error;
    }
  }

  async refresh(refreshToken: string) {
    try {
      const payload =
        await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken);

      const { sub: userId, sessionId } = payload;

      const userDetails = await this.usersService.findById(userId);

      if (!userDetails) {
        throw new UnauthorizedException('User not found');
      }

      const session = await this.sessionService.validateSession(
        sessionId,
        refreshToken,
      );

      const newAccessToken = this.tokenService.generateAccessToken({
        sub: userId,
        email: userDetails.email,
        role: userDetails.role.name,
        tokenVersion: userDetails.token_version,
      });

      const newRefreshToken = this.tokenService.generateRefreshToken({
        sub: userId,
        sessionId: session.id,
      });

      const newHash = await this.tokenService.hashRefreshToken(newRefreshToken);

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await this.sessionService.updateSessionToken(
        session.id,
        newHash,
        expiresAt,
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      this.logger.error(
        'Token refresh failed',
        error instanceof Error ? error.stack : String(error),
        AuthService.name,
      );
      throw error;
    }
  }

  async logout(refreshToken: string): Promise<void> {
    try {
      // verify refresh token
      const payload =
        await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken);

      const { sessionId } = payload;

      // delete session
      await this.sessionService.deleteSession(sessionId);
    } catch (error) {
      this.logger.error(
        'Logout failed',
        error instanceof Error ? error.stack : String(error),
        AuthService.name,
      );
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessionService.deleteAllUserSessions(userId);
  }
}
