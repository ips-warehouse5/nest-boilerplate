import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MailWorkerModule } from './mail-worker.module';

const logger = new Logger('MailWorkerBootstrap');

async function bootstrap() {
  await NestFactory.createApplicationContext(MailWorkerModule);

  logger.log('Mail worker started.');
}

bootstrap().catch((err) => {
  logger.error('Failed to start mail worker', err);
  process.exit(1);
});
