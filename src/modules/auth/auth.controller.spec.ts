import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

describe('AuthController', () => {
  const authService = {
    register: jest.fn(),
    login: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
    logoutAll: jest.fn(),
  } as unknown as AuthService;

  const configService = {
    get: jest.fn().mockReturnValue('development'),
  } as unknown as ConfigService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates register requests to AuthService', async () => {
    const controller = new AuthController(authService, configService);
    const payload = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      language: 'en',
    };

    (authService.register as jest.Mock).mockResolvedValue({
      id: 'user-1',
    });

    await expect(controller.register(payload)).resolves.toEqual({
      id: 'user-1',
    });
    expect(authService.register).toHaveBeenCalledWith(payload);
  });

  it('delegates login requests to AuthService', async () => {
    const controller = new AuthController(authService, configService);
    const loginDto = {
      email: 'john@example.com',
      password: 'password123',
    };
    const req = {} as Request;
    const res = { cookie: jest.fn() } as unknown as Response;

    (authService.login as jest.Mock).mockResolvedValue({
      accessToken: 'token',
      refreshToken: 'refresh-token',
    });

    await expect(controller.login(req, loginDto, res)).resolves.toEqual({
      accessToken: 'token',
      refreshToken: 'refresh-token',
    });
    expect(authService.login).toHaveBeenCalledWith(loginDto, req);
  });

  it('throws UnauthorizedException when refresh cookie is missing', async () => {
    const controller = new AuthController(authService, configService);
    const req = { cookies: {} } as unknown as Request;
    const res = { cookie: jest.fn() } as unknown as Response;

    await expect(controller.refresh(req, res)).rejects.toThrow(
      'Refresh token missing',
    );
    expect(authService.refresh).not.toHaveBeenCalled();
  });

  it('sets new cookies and returns tokens on successful refresh', async () => {
    const controller = new AuthController(authService, configService);
    const req = {
      cookies: { refresh_token: 'old-refresh' },
    } as unknown as Request;
    const res = { cookie: jest.fn() } as unknown as Response;

    (authService.refresh as jest.Mock).mockResolvedValue({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });

    const result = await controller.refresh(req, res);

    expect(authService.refresh).toHaveBeenCalledWith('old-refresh');
    expect(res.cookie).toHaveBeenCalledWith(
      'access_token',
      'new-access',
      expect.any(Object),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh',
      expect.any(Object),
    );
    expect(result).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
  });

  it('clears cookies and returns success message on logout', async () => {
    const controller = new AuthController(authService, configService);
    const req = {
      cookies: { refresh_token: 'some-refresh' },
    } as unknown as Request;
    const res = { clearCookie: jest.fn() } as unknown as Response;

    (authService.logout as jest.Mock).mockResolvedValue(undefined);

    const result = await controller.logout(req, res);

    expect(authService.logout).toHaveBeenCalledWith('some-refresh');
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.any(Object),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.any(Object),
    );
    expect(result).toEqual({ message: 'Logged out successfully' });
  });

  it('skips calling authService.logout when no refresh cookie on logout', async () => {
    const controller = new AuthController(authService, configService);
    const req = { cookies: {} } as unknown as Request;
    const res = { clearCookie: jest.fn() } as unknown as Response;

    const result = await controller.logout(req, res);

    expect(authService.logout).not.toHaveBeenCalled();
    expect(result).toEqual({ message: 'Logged out successfully' });
  });

  it('deletes all sessions and clears cookies on logoutAll', async () => {
    const controller = new AuthController(authService, configService);
    const req = {
      cookies: {},
      user: { userId: 'user-1', email: 'john@example.com', role: 'user' },
    } as unknown as Request;
    const res = { clearCookie: jest.fn() } as unknown as Response;

    (authService.logoutAll as jest.Mock).mockResolvedValue(undefined);

    const result = await controller.logoutAll(req, res);

    expect(authService.logoutAll).toHaveBeenCalledWith('user-1');
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.any(Object),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.any(Object),
    );
    expect(result).toEqual({ message: 'Logged out from all devices' });
  });
});
