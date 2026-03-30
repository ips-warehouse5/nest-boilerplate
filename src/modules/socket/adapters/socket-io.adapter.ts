import { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';

export class SocketIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly configService: ConfigService,
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const rawCorsOrigin =
      this.configService.get<string>('socket.corsOrigin') ?? '';

    const socketPath =
      this.configService.get<string>('socket.path') ?? '/socket.io';

    const origin = rawCorsOrigin
      ? rawCorsOrigin.split(',').map((value) => value.trim())
      : true;

    return super.createIOServer(port, {
      ...options,
      path: socketPath,
      cors: {
        origin,
        credentials: true,
      },
    }) as Server;
  }
}
