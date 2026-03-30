import { Queue } from 'bullmq';
import { MailJob, MailTemplate } from '@common/constants/mail.constants';
import { SendMailDto } from './dto/send-mail.dto';
import { MailService } from './mail.service';

describe('MailService', () => {
  const mailQueue = {
    add: jest.fn(),
  } as unknown as Queue;

  let service: MailService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MailService(mailQueue);
  });

  it('queues a send_mail job with correct data and options', async () => {
    (mailQueue.add as jest.Mock).mockResolvedValue(undefined);

    const data: SendMailDto = {
      to: 'user@example.com',
      subjectKey: 'mail.welcome_subject',
      template: MailTemplate.WELCOME,
      context: { name: 'John' },
      language: 'en',
    };

    await service.send(data);

    expect(mailQueue.add).toHaveBeenCalledWith(MailJob.SEND_MAIL, data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });
  });

  it('queues a job for minimal payload without optional fields', async () => {
    (mailQueue.add as jest.Mock).mockResolvedValue(undefined);

    const data: SendMailDto = {
      to: 'user@example.com',
      subjectKey: 'mail.reset_subject',
      template: MailTemplate.RESET_PASSWORD,
    };

    await service.send(data);

    expect(mailQueue.add).toHaveBeenCalledWith(
      MailJob.SEND_MAIL,
      data,
      expect.objectContaining({ attempts: 3 }),
    );
  });
});
