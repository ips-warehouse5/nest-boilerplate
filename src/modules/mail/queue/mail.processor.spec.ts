import { Worker } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { I18nService } from 'nestjs-i18n';
import {
  MailJob,
  MailProvider as MailProviderType,
  MailQueue,
  MailTemplate,
} from '@common/constants/mail.constants';
import { TemplateService } from '../templates/template.service';
import { MailProviderFactory } from '../providers/provider.factory';
import { MailProcessor } from './mail.processor';

jest.mock('bullmq', () => ({
  Worker: jest.fn(),
}));

jest.mock('src/common/utils/redis.util', () => ({
  getRedisOptions: jest.fn().mockReturnValue({ host: 'localhost', port: 6379 }),
}));

describe('MailProcessor', () => {
  type JobCallback = (job: Record<string, unknown>) => Promise<void>;

  const configService = {} as ConfigService;

  const templateService = {
    render: jest.fn(),
  } as unknown as TemplateService;

  const providerSendMock = jest.fn();
  const providerFactory = {
    getProvider: jest.fn().mockReturnValue({ send: providerSendMock }),
  } as unknown as MailProviderFactory;

  const i18n = {
    translate: jest.fn(),
  } as unknown as I18nService;

  const workerOnMock = jest.fn();
  const workerCloseMock = jest.fn().mockResolvedValue(undefined);

  let capturedJobHandler!: JobCallback;
  let processor: MailProcessor;

  beforeEach(() => {
    jest.clearAllMocks();
    (Worker as unknown as jest.Mock).mockImplementation(
      (_queue: unknown, handler: JobCallback) => {
        capturedJobHandler = handler;
        return { on: workerOnMock, close: workerCloseMock };
      },
    );
    processor = new MailProcessor(
      configService,
      templateService,
      providerFactory,
      i18n,
    );
  });

  describe('onModuleInit', () => {
    it('creates a Worker for the mail queue with redis connection options', () => {
      processor.onModuleInit();

      expect(Worker).toHaveBeenCalledWith(
        MailQueue.MAIL,
        expect.any(Function),
        expect.objectContaining({
          connection: { host: 'localhost', port: 6379 },
        }),
      );
    });

    it('registers completed and failed event listeners on the worker', () => {
      processor.onModuleInit();

      expect(workerOnMock).toHaveBeenCalledWith(
        'completed',
        expect.any(Function),
      );
      expect(workerOnMock).toHaveBeenCalledWith('failed', expect.any(Function));
    });
  });

  describe('onModuleDestroy', () => {
    it('closes the worker', async () => {
      processor.onModuleInit();
      await processor.onModuleDestroy();

      expect(workerCloseMock).toHaveBeenCalled();
    });
  });

  describe('job processing', () => {
    const getJobCallback = () => {
      processor.onModuleInit();
      return capturedJobHandler;
    };

    it('translates subject, renders template and sends email via provider', async () => {
      (i18n.translate as jest.Mock).mockResolvedValue('Welcome!');
      (templateService.render as jest.Mock).mockReturnValue(
        '<html>Hello</html>',
      );
      providerSendMock.mockResolvedValue(undefined);

      const jobCallback = getJobCallback();
      await jobCallback({
        name: MailJob.SEND_MAIL,
        data: {
          to: 'user@example.com',
          subjectKey: 'mail.welcome_subject',
          template: MailTemplate.WELCOME,
          context: { name: 'John' },
          language: 'en',
        },
      });

      expect(i18n.translate).toHaveBeenCalledWith('mail.welcome_subject', {
        lang: 'en',
        args: { name: 'John' },
      });
      expect(templateService.render).toHaveBeenCalledWith(
        MailTemplate.WELCOME,
        {
          name: 'John',
          language: 'en',
        },
      );
      expect(providerFactory.getProvider).toHaveBeenCalledWith(
        MailProviderType.NODEMAILER,
      );
      expect(providerSendMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Welcome!',
          html: '<html>Hello</html>',
        }),
      );
    });

    it('uses the specified provider from job data', async () => {
      (i18n.translate as jest.Mock).mockResolvedValue('Reset your password');
      (templateService.render as jest.Mock).mockReturnValue(
        '<html>Reset</html>',
      );
      providerSendMock.mockResolvedValue(undefined);

      const jobCallback = getJobCallback();
      await jobCallback({
        name: MailJob.SEND_MAIL,
        data: {
          to: 'user@example.com',
          subjectKey: 'mail.reset_subject',
          template: MailTemplate.RESET_PASSWORD,
          provider: MailProviderType.SENDGRID,
          language: 'fr',
        },
      });

      expect(providerFactory.getProvider).toHaveBeenCalledWith(
        MailProviderType.SENDGRID,
      );
    });

    it('defaults to NODEMAILER when no provider is set in job data', async () => {
      (i18n.translate as jest.Mock).mockResolvedValue('Subject');
      (templateService.render as jest.Mock).mockReturnValue('<html></html>');
      providerSendMock.mockResolvedValue(undefined);

      const jobCallback = getJobCallback();
      await jobCallback({
        name: MailJob.SEND_MAIL,
        data: {
          to: 'user@example.com',
          subjectKey: 'mail.subject',
          template: MailTemplate.WELCOME,
          language: 'en',
        },
      });

      expect(providerFactory.getProvider).toHaveBeenCalledWith(
        MailProviderType.NODEMAILER,
      );
    });

    it('passes cc, bcc, replyTo and attachments from job data to provider', async () => {
      (i18n.translate as jest.Mock).mockResolvedValue('Subject');
      (templateService.render as jest.Mock).mockReturnValue('<html></html>');
      providerSendMock.mockResolvedValue(undefined);

      const jobCallback = getJobCallback();
      await jobCallback({
        name: MailJob.SEND_MAIL,
        data: {
          to: 'user@example.com',
          subjectKey: 'mail.subject',
          template: MailTemplate.WELCOME,
          language: 'en',
          cc: ['cc@example.com'],
          bcc: ['bcc@example.com'],
          replyTo: 'reply@example.com',
          attachments: [{ filename: 'f.txt', content: 'data' }],
        },
      });

      expect(providerSendMock).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: ['cc@example.com'],
          bcc: ['bcc@example.com'],
          replyTo: 'reply@example.com',
          attachments: [{ filename: 'f.txt', content: 'data' }],
        }),
      );
    });

    it('ignores jobs that are not send_mail', async () => {
      const jobCallback = getJobCallback();
      await jobCallback({ name: 'unknown_job', data: {} });

      expect(i18n.translate).not.toHaveBeenCalled();
      expect(templateService.render).not.toHaveBeenCalled();
      expect(providerSendMock).not.toHaveBeenCalled();
    });
  });
});
