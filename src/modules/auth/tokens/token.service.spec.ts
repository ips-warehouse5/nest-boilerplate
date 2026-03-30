import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { TokenService } from './token.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
}));

describe('TokenService', () => {
  const jwtService = {
    sign: jest.fn(),
  } as unknown as JwtService;

  const hashMock = bcrypt.hash as jest.MockedFunction<typeof bcrypt.hash>;

  let service: TokenService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TokenService(jwtService);
  });

  describe('generateAccessToken', () => {
    it('signs a token with 2-hour expiry', () => {
      (jwtService.sign as jest.Mock).mockReturnValue('access-token');

      const result = service.generateAccessToken({
        sub: 'user-1',
        email: 'john@example.com',
        role: 'user',
      });

      expect(result).toBe('access-token');
      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: 'user-1', email: 'john@example.com', role: 'user' },
        { expiresIn: '2h' },
      );
    });

    it('returns the value produced by jwtService.sign', () => {
      (jwtService.sign as jest.Mock).mockReturnValue('my-unique-token');

      expect(service.generateAccessToken({ sub: 'u' })).toBe('my-unique-token');
    });
  });

  describe('generateRefreshToken', () => {
    it('signs a token with 30-day expiry', () => {
      (jwtService.sign as jest.Mock).mockReturnValue('refresh-token');

      const result = service.generateRefreshToken({
        sub: 'user-1',
        sessionId: 'session-1',
      });

      expect(result).toBe('refresh-token');
      expect(jwtService.sign).toHaveBeenCalledWith(
        { sub: 'user-1', sessionId: 'session-1' },
        { expiresIn: '30d' },
      );
    });
  });

  describe('hashRefreshToken', () => {
    it('hashes the token using bcrypt with salt rounds 10', async () => {
      hashMock.mockResolvedValue('hashed-token' as never);

      const result = await service.hashRefreshToken('raw-token');

      expect(result).toBe('hashed-token');
      expect(hashMock).toHaveBeenCalledWith('raw-token', 10);
    });
  });
});
