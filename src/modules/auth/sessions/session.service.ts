import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UnauthorizedException } from '@nestjs/common';

import { Session } from '@database/entities/session.entity';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  async createSession(data: Partial<Session>): Promise<Session> {
    const session = this.sessionRepository.create(data);
    return this.sessionRepository.save(session);
  }

  async findSessionById(sessionId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: { id: sessionId },
    });
  }

  async findSessionByUserId(userId: string): Promise<Session[]> {
    return this.sessionRepository.find({
      where: { user_id: userId },
    });
  }

  async updateSessionToken(
    sessionId: string,
    refreshTokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.sessionRepository.update(sessionId, {
      refresh_token_hash: refreshTokenHash,
      expires_at: expiresAt,
      last_active_at: new Date(),
    });
  }

  async updateLastActive(sessionId: string): Promise<void> {
    await this.sessionRepository.update(sessionId, {
      last_active_at: new Date(),
    });
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.sessionRepository.delete(sessionId);
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    await this.sessionRepository.delete({ user_id: userId });
  }

  async validateSession(
    sessionId: string,
    refreshToken: string,
  ): Promise<Session> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
    });

    if (!session) {
      throw new UnauthorizedException('Session not found');
    }

    if (session.expires_at < new Date()) {
      throw new UnauthorizedException('Session expired');
    }

    const isMatch = await bcrypt.compare(
      refreshToken,
      session.refresh_token_hash,
    );

    // TOKEN REUSE DETECTION
    if (!isMatch) {
      await this.sessionRepository.delete(sessionId);

      throw new UnauthorizedException('Refresh token reuse detected');
    }

    return session;
  }
}
