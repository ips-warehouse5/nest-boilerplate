import { LoggerService } from '@common/logger/logger.service';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsResponse,
} from '@nestjs/websockets';
import { Server, Socket, DefaultEventsMap } from 'socket.io';

import { JoinRoomDto } from './dto/join-room.dto';
import { PingDto } from './dto/ping.dto';
import { RoomMessageDto } from './dto/room-message.dto';
import { SocketService } from './socket.service';
import { JwtService } from '@nestjs/jwt';
import { AuthUser } from 'src/types/authUser.type';

type AuthSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  { user: AuthUser }
>;

@WebSocketGateway({
  namespace: '/socket',
})
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
  }),
)
export class SocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly socketService: SocketService,
    private readonly logger: LoggerService,
    private readonly jwtService: JwtService,
  ) {}

  afterInit() {
    this.logger.log('Socket.IO gateway initialized on namespace /socket', 'WS');
  }

  handleConnection(client: AuthSocket) {
    const token1 = client.handshake.auth?.token as string | undefined;
    const token2 = client.handshake.headers?.authorization?.replace(
      'Bearer ',
      '',
    );

    const token = token1 ?? token2;

    if (!token) {
      this.logger.warn(`Socket rejected (no token): ${client.id}`, 'WS');
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwtService.verify<AuthUser>(token);
      client.data.user = payload; // available in all message handlers
      this.logger.log(`Socket connected: ${client.id}`, 'WS');
    } catch {
      this.logger.warn(`Socket rejected (invalid token): ${client.id}`, 'WS');
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthSocket) {
    this.logger.log(`Socket disconnected: ${client.id}`, 'WS');
  }

  @SubscribeMessage('ping')
  handlePing(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() payload?: PingDto,
  ): WsResponse<ReturnType<SocketService['createPongPayload']>> {
    const data = this.socketService.createPongPayload(
      client.id,
      payload?.message,
    );

    client.emit('pong', data);

    return {
      event: 'pong',
      data,
    };
  }

  @SubscribeMessage('room.join')
  async handleJoinRoom(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() payload: JoinRoomDto,
  ): Promise<WsResponse<ReturnType<SocketService['createRoomEventPayload']>>> {
    const room = this.socketService.sanitizeRoomName(payload.room);

    await client.join(room);

    const data = this.socketService.createRoomEventPayload(
      'joined',
      room,
      client.id,
    );

    client.to(room).emit('room.joined', data);

    return {
      event: 'room.joined',
      data,
    };
  }

  @SubscribeMessage('room.leave')
  async handleLeaveRoom(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() payload: JoinRoomDto,
  ): Promise<WsResponse<ReturnType<SocketService['createRoomEventPayload']>>> {
    const room = this.socketService.sanitizeRoomName(payload.room);

    await client.leave(room);

    const data = this.socketService.createRoomEventPayload(
      'left',
      room,
      client.id,
    );

    client.to(room).emit('room.left', data);

    return {
      event: 'room.left',
      data,
    };
  }

  @SubscribeMessage('room.message')
  handleRoomMessage(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() payload: RoomMessageDto,
  ): WsResponse<ReturnType<SocketService['createRoomMessagePayload']>> {
    const room = this.socketService.sanitizeRoomName(payload.room);

    const data = this.socketService.createRoomMessagePayload(
      room,
      client.id,
      payload.message,
    );

    client.to(room).emit('room.message', data);

    return {
      event: 'room.message',
      data,
    };
  }
}
