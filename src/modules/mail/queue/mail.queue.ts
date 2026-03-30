import { Queue } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { getRedisOptions } from 'src/common/utils/redis.util';
import { MailQueue } from 'src/common/constants/mail.constants';

export const createMailQueue = (configService: ConfigService) => {
  return new Queue(MailQueue.MAIL, {
    connection: getRedisOptions(configService),
  });
};
