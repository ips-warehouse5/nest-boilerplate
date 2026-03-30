import { JwtService } from '@nestjs/jwt';
import { LoggerService } from '@common/logger/logger.service';
import { Server } from 'socket.io';

import { SocketGateway } from './socket.gateway';
import { SocketService } from './socket.service';

type AuthSocket = Parameters<SocketGateway['handleConnection']>[0];

describe('SocketGateway', () => {
  let gateway: SocketGateway;

  const socketService = new SocketService();

  const logger = {
    log: jest.fn(),
    warn: jest.fn(),
  } as unknown as LoggerService;

  const jwtService = {
    verify: jest.fn(),
  } as unknown as JwtService;

  const roomEmit = jest.fn();

  const server = {} as unknown as Server;

  const client = {
    id: 'socket-1',
    data: {},
    emit: jest.fn(),
    join: jest.fn().mockResolvedValue(undefined),
    leave: jest.fn().mockResolvedValue(undefined),
    disconnect: jest.fn(),
    to: jest.fn(() => ({ emit: roomEmit })),
    handshake: { auth: {}, headers: {} },
  } as unknown as AuthSocket;

  beforeEach(() => {
    jest.clearAllMocks();
    gateway = new SocketGateway(socketService, logger, jwtService);
    gateway.server = server;
  });

  describe('handleConnection', () => {
    it('disconnects client when no token provided', () => {
      gateway.handleConnection(client);
      expect(client.disconnect).toHaveBeenCalled();
    });

    it('stores user on client.data when token is valid', () => {
      const mockUser = { userId: '1', email: 'a@b.com', role: 'admin' };
      (jwtService.verify as jest.Mock).mockReturnValue(mockUser);
      (client.handshake.auth as Record<string, unknown>).token = 'valid-token';

      gateway.handleConnection(client);

      expect(client.data.user).toEqual(mockUser);
      expect(client.disconnect).not.toHaveBeenCalled();
    });

    it('disconnects client when token is invalid', () => {
      (jwtService.verify as jest.Mock).mockImplementation(() => {
        throw new Error('invalid');
      });
      (client.handshake.auth as Record<string, unknown>).token = 'bad-token';

      gateway.handleConnection(client);

      expect(client.disconnect).toHaveBeenCalled();
    });
  });

  it('responds to ping with pong', () => {
    const response = gateway.handlePing(client, {
      message: 'hello',
    });

    expect(response.event).toBe('pong');
    expect(response.data).toEqual(
      expect.objectContaining({
        clientId: 'socket-1',
        message: 'hello',
      }),
    );
    expect(client.emit).toHaveBeenCalledWith(
      'pong',
      expect.objectContaining({
        clientId: 'socket-1',
        message: 'hello',
      }),
    );
  });

  it('joins a room and emits room.joined', async () => {
    const response = await gateway.handleJoinRoom(client, {
      room: 'Engineering',
    });

    expect(client.join).toHaveBeenCalledWith('engineering');
    expect(client.to).toHaveBeenCalledWith('engineering');
    expect(roomEmit).toHaveBeenCalledWith(
      'room.joined',
      expect.objectContaining({
        event: 'joined',
        room: 'engineering',
      }),
    );
    expect(response.event).toBe('room.joined');
  });

  it('leaves a room and emits room.left', async () => {
    const response = await gateway.handleLeaveRoom(client, {
      room: 'Engineering',
    });

    expect(client.leave).toHaveBeenCalledWith('engineering');
    expect(client.to).toHaveBeenCalledWith('engineering');
    expect(roomEmit).toHaveBeenCalledWith(
      'room.left',
      expect.objectContaining({
        event: 'left',
        room: 'engineering',
      }),
    );
    expect(response.event).toBe('room.left');
  });

  it('broadcasts room.message payload', () => {
    const response = gateway.handleRoomMessage(client, {
      room: 'Engineering',
      message: 'hello team',
    });

    expect(client.to).toHaveBeenCalledWith('engineering');
    expect(roomEmit).toHaveBeenCalledWith(
      'room.message',
      expect.objectContaining({
        room: 'engineering',
        clientId: 'socket-1',
        message: 'hello team',
      }),
    );
    expect(response.event).toBe('room.message');
  });
});
