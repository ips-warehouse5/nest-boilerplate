import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Worker, Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';

import {
  MailQueue,
  MailJob,
  MailProvider,
} from 'src/common/constants/mail.constants';
import { SendMailDto } from '../dto/send-mail.dto';
import { getRedisOptions } from 'src/common/utils/redis.util';
import { I18nService } from 'nestjs-i18n';
import { TemplateService } from '../templates/template.service';
import { MailProviderFactory } from '../providers/provider.factory';

@Injectable()
export class MailProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MailProcessor.name);
  private worker!: Worker;

  constructor(
    private readonly configService: ConfigService,
    private readonly templateService: TemplateService,
    private readonly providerFactory: MailProviderFactory,
    private readonly i18n: I18nService,
  ) {}

  onModuleInit() {
    this.worker = new Worker(
      MailQueue.MAIL,
      (job: Job<SendMailDto>) => {
        if ((job.name as MailJob) === MailJob.SEND_MAIL) {
          return this.process(job);
        }
        return Promise.resolve();
      },
      {
        connection: getRedisOptions(this.configService),
      },
    );

    this.worker.on('completed', (job) => {
      this.logger.log(`Mail job completed: ${job.id}`);
    });

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Mail job failed: ${job?.id}`, err.stack);
    });
  }

  async onModuleDestroy() {
    await this.worker.close();
  }

  private async process(job: Job<SendMailDto>): Promise<void> {
    const data = job.data;

    this.logger.log(`Processing mail for ${data.to}`);

    // 1️⃣ translate subject
    const subject: string = await this.i18n.translate(data.subjectKey, {
      lang: data.language,
      args: data.context,
    });

    // 2️⃣ render template
    const html: string = this.templateService.render(data.template, {
      ...data.context,
      language: data.language,
    });

    // 3️⃣ select provider
    const provider = this.providerFactory.getProvider(
      data.provider || MailProvider.NODEMAILER,
    );

    // 4️⃣ send email
    await provider.send({
      to: data.to,
      subject,
      html,
      cc: data.cc,
      bcc: data.bcc,
      replyTo: data.replyTo,
      attachments: data.attachments,
    });

    this.logger.log(`Email sent to ${data.to}`);
  }
}
