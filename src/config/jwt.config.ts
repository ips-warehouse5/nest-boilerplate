import { JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { StringValue } from 'ms';

export const getJwtModuleConfig = (
  configService: ConfigService,
): JwtModuleOptions => ({
  secret: configService.getOrThrow<string>('jwt.secret'),
  signOptions: {
    expiresIn: configService.getOrThrow<string>('jwt.expiresIn') as StringValue,
  },
});
