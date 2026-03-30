import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Request } from 'express';
import { LoggerService } from '@common/logger/logger.service';
import { UsersService } from '@modules/users/users.service';
import { SessionService } from './sessions/session.service';
import { TokenService } from './tokens/token.service';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

describe('AuthService', () => {
  const usersService = {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    createUser: jest.fn(),
  } as unknown as UsersService;

  const jwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const logger = {
    warn: jest.fn(),
    log: jest.fn(),
    error: jest.fn(),
  } as unknown as LoggerService;

  const sessionService = {
    createSession: jest.fn(),
    updateSessionToken: jest.fn(),
    validateSession: jest.fn(),
    deleteSession: jest.fn(),
    deleteAllUserSessions: jest.fn(),
  } as unknown as SessionService;

  const tokenService = {
    generateAccessToken: jest.fn(),
    generateRefreshToken: jest.fn(),
    hashRefreshToken: jest.fn(),
  } as unknown as TokenService;

  const mockReq = {
    headers: { 'user-agent': 'test-agent' },
    ips: [],
    ip: '127.0.0.1',
  } as unknown as Request;

  const compareMock = bcrypt.compare as jest.MockedFunction<
    typeof bcrypt.compare
  >;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      usersService,
      jwtService,
      logger,
      sessionService,
      tokenService,
    );
  });

  it('rejects registration when email already exists', async () => {
    (usersService.findByEmail as jest.Mock).mockResolvedValue({
      id: 'existing',
    });

    await expect(
      service.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        language: 'en',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(logger.warn).toHaveBeenCalledWith(
      'User already exists: john@example.com',
      AuthService.name,
    );
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('creates a new user when registration data is valid', async () => {
    const createdUser = { id: 'user-1', email: 'john@example.com' };

    (usersService.findByEmail as jest.Mock).mockResolvedValue(null);
    (usersService.createUser as jest.Mock).mockResolvedValue(createdUser);

    await expect(
      service.register({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        language: 'en',
      }),
    ).resolves.toEqual(createdUser);

    expect(usersService.createUser).toHaveBeenCalledWith({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      language: 'en',
    });
  });

  it('rejects login when user does not exist', async () => {
    (usersService.findByEmail as jest.Mock).mockResolvedValue(null);

    await expect(
      service.login(
        { email: 'john@example.com', password: 'password123' },
        mockReq,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('rejects login when password comparison fails', async () => {
    (usersService.findByEmail as jest.Mock).mockResolvedValue({
      id: 'user-1',
      email: 'john@example.com',
      password: 'hashed',
      role: { name: 'user' },
    });
    compareMock.mockResolvedValue(false as never);

    await expect(
      service.login(
        { email: 'john@example.com', password: 'wrong-password' },
        mockReq,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('returns an access token when login succeeds', async () => {
    (usersService.findByEmail as jest.Mock).mockResolvedValue({
      id: 'user-1',
      email: 'john@example.com',
      password: 'hashed-password',
      role: { name: 'admin' },
    });
    compareMock.mockResolvedValue(true as never);
    (jwtService.signAsync as jest.Mock).mockResolvedValue('jwt-token');
    (sessionService.createSession as jest.Mock).mockResolvedValue({
      id: 'session-1',
    });
    (tokenService.generateRefreshToken as jest.Mock).mockReturnValue(
      'refresh-token',
    );
    (tokenService.hashRefreshToken as jest.Mock).mockResolvedValue(
      'hashed-refresh',
    );
    (sessionService.updateSessionToken as jest.Mock).mockResolvedValue(
      undefined,
    );

    await expect(
      service.login(
        { email: 'john@example.com', password: 'password123' },
        mockReq,
      ),
    ).resolves.toEqual({
      accessToken: 'jwt-token',
      refreshToken: 'refresh-token',
    });

    expect(logger.log).toHaveBeenCalledWith('Login attempt', AuthService.name);
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'john@example.com',
      role: 'admin',
    });
  });

  describe('refresh', () => {
    it('returns new tokens when refresh token and session are valid', async () => {
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
        sub: 'user-1',
        sessionId: 'session-1',
      });
      (usersService.findById as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'john@example.com',
        role: { name: 'user' },
      });
      (sessionService.validateSession as jest.Mock).mockResolvedValue({
        id: 'session-1',
      });
      (tokenService.generateAccessToken as jest.Mock).mockReturnValue(
        'new-access-token',
      );
      (tokenService.generateRefreshToken as jest.Mock).mockReturnValue(
        'new-refresh-token',
      );
      (tokenService.hashRefreshToken as jest.Mock).mockResolvedValue(
        'new-hash',
      );
      (sessionService.updateSessionToken as jest.Mock).mockResolvedValue(
        undefined,
      );

      await expect(service.refresh('old-refresh-token')).resolves.toEqual({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });

      expect(jwtService.verifyAsync).toHaveBeenCalledWith('old-refresh-token');
      expect(sessionService.validateSession).toHaveBeenCalledWith(
        'session-1',
        'old-refresh-token',
      );
      expect(tokenService.generateAccessToken).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'john@example.com',
        role: 'user',
      });
    });

    it('throws when user is not found during refresh', async () => {
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
        sub: 'ghost-user',
        sessionId: 'session-1',
      });
      (usersService.findById as jest.Mock).mockResolvedValue(null);

      await expect(service.refresh('some-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('re-throws when token verification fails', async () => {
      (jwtService.verifyAsync as jest.Mock).mockRejectedValue(
        new Error('invalid token'),
      );

      await expect(service.refresh('bad-token')).rejects.toThrow(
        'invalid token',
      );
    });
  });

  describe('logout', () => {
    it('deletes the session identified by the refresh token', async () => {
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
        sub: 'user-1',
        sessionId: 'session-1',
      });
      (sessionService.deleteSession as jest.Mock).mockResolvedValue(undefined);

      await service.logout('valid-refresh-token');

      expect(sessionService.deleteSession).toHaveBeenCalledWith('session-1');
    });

    it('silently handles invalid refresh token without throwing', async () => {
      (jwtService.verifyAsync as jest.Mock).mockRejectedValue(
        new Error('jwt expired'),
      );

      await expect(service.logout('expired-token')).resolves.toBeUndefined();
      expect(sessionService.deleteSession).not.toHaveBeenCalled();
    });
  });

  describe('logoutAll', () => {
    it('deletes all sessions for the given user', async () => {
      (sessionService.deleteAllUserSessions as jest.Mock).mockResolvedValue(
        undefined,
      );

      await service.logoutAll('user-1');

      expect(sessionService.deleteAllUserSessions).toHaveBeenCalledWith(
        'user-1',
      );
    });
  });
});
