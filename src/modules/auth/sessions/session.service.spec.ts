import { UnauthorizedException } from '@nestjs/common';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Session } from '@database/entities/session.entity';
import { SessionService } from './session.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

describe('SessionService', () => {
  const sessionRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  } as unknown as Repository<Session>;

  const compareMock = bcrypt.compare as jest.MockedFunction<
    typeof bcrypt.compare
  >;

  let service: SessionService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SessionService(sessionRepository);
  });

  describe('createSession', () => {
    it('creates and saves a new session', async () => {
      const data = { user_id: 'user-1' } as Partial<Session>;
      const created = { id: 'session-1', user_id: 'user-1' } as Session;
      const saved = { id: 'session-1', user_id: 'user-1' } as Session;

      (sessionRepository.create as jest.Mock).mockReturnValue(created);
      (sessionRepository.save as jest.Mock).mockResolvedValue(saved);

      await expect(service.createSession(data)).resolves.toEqual(saved);
      expect(sessionRepository.create).toHaveBeenCalledWith(data);
      expect(sessionRepository.save).toHaveBeenCalledWith(created);
    });
  });

  describe('findSessionById', () => {
    it('returns a session when found', async () => {
      const session = { id: 'session-1' } as Session;
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(session);

      await expect(service.findSessionById('session-1')).resolves.toEqual(
        session,
      );
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'session-1' },
      });
    });

    it('returns null when session not found', async () => {
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.findSessionById('missing')).resolves.toBeNull();
    });
  });

  describe('findSessionByUserId', () => {
    it('returns all sessions belonging to a user', async () => {
      const sessions = [{ id: 'session-1' }, { id: 'session-2' }] as Session[];
      (sessionRepository.find as jest.Mock).mockResolvedValue(sessions);

      await expect(service.findSessionByUserId('user-1')).resolves.toEqual(
        sessions,
      );
      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: { user_id: 'user-1' },
      });
    });

    it('returns empty array when user has no sessions', async () => {
      (sessionRepository.find as jest.Mock).mockResolvedValue([]);

      await expect(service.findSessionByUserId('user-1')).resolves.toEqual([]);
    });
  });

  describe('updateSessionToken', () => {
    it('updates refresh_token_hash and expires_at on the session', async () => {
      (sessionRepository.update as jest.Mock).mockResolvedValue(undefined);
      const expiresAt = new Date('2030-01-01');

      await service.updateSessionToken('session-1', 'new-hash', expiresAt);

      expect(sessionRepository.update).toHaveBeenCalledWith(
        'session-1',
        expect.objectContaining({
          refresh_token_hash: 'new-hash',
          expires_at: expiresAt,
          last_active_at: expect.any(Date),
        }),
      );
    });
  });

  describe('updateLastActive', () => {
    it('updates last_active_at on the session', async () => {
      (sessionRepository.update as jest.Mock).mockResolvedValue(undefined);

      await service.updateLastActive('session-1');

      expect(sessionRepository.update).toHaveBeenCalledWith(
        'session-1',
        expect.objectContaining({
          last_active_at: expect.any(Date),
        }),
      );
    });
  });

  describe('deleteSession', () => {
    it('deletes session by id', async () => {
      (sessionRepository.delete as jest.Mock).mockResolvedValue(undefined);

      await service.deleteSession('session-1');

      expect(sessionRepository.delete).toHaveBeenCalledWith('session-1');
    });
  });

  describe('deleteAllUserSessions', () => {
    it('deletes all sessions for a given user', async () => {
      (sessionRepository.delete as jest.Mock).mockResolvedValue(undefined);

      await service.deleteAllUserSessions('user-1');

      expect(sessionRepository.delete).toHaveBeenCalledWith({
        user_id: 'user-1',
      });
    });
  });

  describe('validateSession', () => {
    it('throws UnauthorizedException when session does not exist', async () => {
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        service.validateSession('session-1', 'any-token'),
      ).rejects.toThrow(new UnauthorizedException('Session not found'));
    });

    it('throws UnauthorizedException when session is expired', async () => {
      const expired = {
        id: 'session-1',
        expires_at: new Date('2020-01-01'),
        refresh_token_hash: 'hash',
      } as Session;
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(expired);

      await expect(
        service.validateSession('session-1', 'any-token'),
      ).rejects.toThrow(new UnauthorizedException('Session expired'));
    });

    it('throws UnauthorizedException and deletes session when token does not match (reuse detection)', async () => {
      const session = {
        id: 'session-1',
        expires_at: new Date(Date.now() + 86400000),
        refresh_token_hash: 'hash',
      } as Session;
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(session);
      compareMock.mockResolvedValue(false as never);

      await expect(
        service.validateSession('session-1', 'wrong-token'),
      ).rejects.toThrow(
        new UnauthorizedException('Refresh token reuse detected'),
      );

      expect(sessionRepository.delete).toHaveBeenCalledWith('session-1');
    });

    it('returns session when token is valid', async () => {
      const session = {
        id: 'session-1',
        expires_at: new Date(Date.now() + 86400000),
        refresh_token_hash: 'hash',
      } as Session;
      (sessionRepository.findOne as jest.Mock).mockResolvedValue(session);
      compareMock.mockResolvedValue(true as never);

      await expect(
        service.validateSession('session-1', 'valid-token'),
      ).resolves.toEqual(session);

      expect(sessionRepository.delete).not.toHaveBeenCalled();
    });
  });
});
