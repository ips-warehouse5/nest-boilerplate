import { SocketService } from './socket.service';

describe('SocketService', () => {
  let service: SocketService;

  beforeEach(() => {
    service = new SocketService();
  });

  it('creates pong payload with default message', () => {
    const payload = service.createPongPayload('socket-1');

    expect(payload).toEqual({
      clientId: 'socket-1',
      message: 'pong',
      timestamp: expect.any(String),
    });
  });

  it('normalizes room names before room operations', () => {
    expect(service.sanitizeRoomName('  Engineering-Room  ')).toBe(
      'engineering-room',
    );
  });

  it('creates room message payload', () => {
    const payload = service.createRoomMessagePayload(
      'engineering-room',
      'socket-1',
      ' hello ',
    );

    expect(payload).toEqual({
      room: 'engineering-room',
      clientId: 'socket-1',
      message: 'hello',
      timestamp: expect.any(String),
    });
  });
});
