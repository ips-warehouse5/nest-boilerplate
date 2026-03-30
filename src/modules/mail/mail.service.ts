import { Inject, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { SendMailDto } from './dto/send-mail.dto';
import { MailJob } from '@common/constants/mail.constants';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject('MAIL_QUEUE')
    private readonly mailQueue: Queue,
  ) {}

  async send(data: SendMailDto): Promise<void> {
    await this.mailQueue.add(MailJob.SEND_MAIL, data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });

    this.logger.log(`Mail job queued for ${data.to}`);
  }
}
