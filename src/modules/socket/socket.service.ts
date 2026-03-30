import { Injectable } from '@nestjs/common';

type RoomEventType = 'joined' | 'left';

@Injectable()
export class SocketService {
  createPongPayload(clientId: string, message?: string) {
    return {
      clientId,
      message: message?.trim() || 'pong',
      timestamp: new Date().toISOString(),
    };
  }

  sanitizeRoomName(room: string): string {
    return room.trim().toLowerCase();
  }

  createRoomEventPayload(
    eventType: RoomEventType,
    room: string,
    clientId: string,
  ) {
    return {
      event: eventType,
      room,
      clientId,
      timestamp: new Date().toISOString(),
    };
  }

  createRoomMessagePayload(room: string, clientId: string, message: string) {
    return {
      room,
      clientId,
      message: message.trim(),
      timestamp: new Date().toISOString(),
    };
  }
}
