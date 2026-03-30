import {
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../../../src/modules/auth/guards/jwt-auth.guard';
import { PaymentsController } from '../../../src/modules/payments/controllers/payments.controller';
import { WebhookController } from '../../../src/modules/payments/controllers/webhook.controller';
import { PaymentsService } from '../../../src/modules/payments/services/payments.service';
import { PaymentsWebhookService } from '../../../src/modules/payments/services/payments-webhook.service';
import { StripeService } from '../../../src/modules/stripe/stripe.service';
import { createE2eApp } from '../setup/create-e2e-app';

type RequestWithAuthUser = {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
};

describe('Payments routes (e2e)', () => {
  let app: INestApplication;

  const paymentsServiceMock = {
    createCheckoutSession: jest.fn(),
  };

  const paymentsWebhookServiceMock = {
    processEvent: jest.fn(),
  };

  const stripeConstructEventMock = jest.fn();

  const stripeServiceMock = {
    getClient: jest.fn(() => ({
      webhooks: {
        constructEvent: stripeConstructEventMock,
      },
    })),
  };

  const configServiceMock = {
    get: jest.fn((key: string, defaultValue?: string) => {
      if (key === 'stripe.webhookSecret') {
        return 'whsec_test';
      }

      return defaultValue;
    }),
  };

  const attachUser = (context: ExecutionContext): boolean => {
    const req = context.switchToHttp().getRequest<RequestWithAuthUser>();
    req.user = {
      userId: 'user-1',
      email: 'john@example.com',
      role: 'user',
    };

    return true;
  };

  const jwtAuthGuardMock = {
    canActivate: jest.fn(attachUser),
  };

  beforeAll(async () => {
    app = await createE2eApp(
      Test.createTestingModule({
        controllers: [PaymentsController, WebhookController],
        providers: [
          { provide: PaymentsService, useValue: paymentsServiceMock },
          {
            provide: PaymentsWebhookService,
            useValue: paymentsWebhookServiceMock,
          },
          { provide: StripeService, useValue: stripeServiceMock },
          { provide: ConfigService, useValue: configServiceMock },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue(jwtAuthGuardMock),
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jwtAuthGuardMock.canActivate.mockImplementation(attachUser);
    stripeConstructEventMock.mockReturnValue({
      id: 'evt_1',
      type: 'checkout.session.completed',
    });
    paymentsWebhookServiceMock.processEvent.mockResolvedValue(undefined);
    configServiceMock.get.mockImplementation(
      (key: string, defaultValue?: string) => {
        if (key === 'stripe.webhookSecret') {
          return 'whsec_test';
        }

        return defaultValue;
      },
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/payments/checkout creates checkout session', async () => {
    paymentsServiceMock.createCheckoutSession.mockResolvedValue({
      checkoutUrl: 'https://checkout.stripe.com/c/session_test_1',
    });

    const payload = {
      priceId: '550e8400-e29b-41d4-a716-446655440000',
      quantity: 2,
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/payments/checkout')
      .send(payload)
      .expect(201);

    expect(paymentsServiceMock.createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        email: 'john@example.com',
        role: 'user',
      }),
      payload,
    );
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        checkoutUrl: 'https://checkout.stripe.com/c/session_test_1',
      },
    });
  });

  it('POST /api/v1/payments/checkout validates request body', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/payments/checkout')
      .send({
        priceId: 'not-a-uuid',
        quantity: 'many',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 400,
      path: '/api/v1/payments/checkout',
      message: expect.arrayContaining(['priceId must be a UUID']),
    });
    expect(paymentsServiceMock.createCheckoutSession).not.toHaveBeenCalled();
  });

  it('POST /api/v1/payments/checkout returns 401 when JWT guard rejects', async () => {
    jwtAuthGuardMock.canActivate.mockImplementationOnce(() => {
      throw new UnauthorizedException();
    });

    const response = await request(app.getHttpServer())
      .post('/api/v1/payments/checkout')
      .send({
        priceId: '550e8400-e29b-41d4-a716-446655440000',
      })
      .expect(401);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 401,
      path: '/api/v1/payments/checkout',
    });
  });

  it('GET /api/v1/payments/success returns success message', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/payments/success')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        message: 'Payment successful! You can close this page.',
      },
    });
  });

  it('GET /api/v1/payments/cancel returns cancellation message', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/payments/cancel')
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        message: 'Payment canceled. You can close this page.',
      },
    });
  });

  it('POST /api/payments/webhook returns received and dispatches event', async () => {
    const mockEvent = {
      id: 'evt_1',
      type: 'checkout.session.completed',
    };

    stripeConstructEventMock.mockReturnValueOnce(mockEvent);

    const response = await request(app.getHttpServer())
      .post('/api/payments/webhook')
      .set('stripe-signature', 'sig_test')
      .send({ id: 'evt_1' })
      .expect(201);

    expect(stripeServiceMock.getClient).toHaveBeenCalledTimes(1);
    expect(stripeConstructEventMock).toHaveBeenCalledTimes(1);
    expect(stripeConstructEventMock).toHaveBeenCalledWith(
      undefined,
      'sig_test',
      'whsec_test',
    );

    expect(paymentsWebhookServiceMock.processEvent).toHaveBeenCalledWith(
      mockEvent,
    );
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        received: true,
      },
    });
  });

  it('POST /api/payments/webhook still acknowledges when async processing fails', async () => {
    paymentsWebhookServiceMock.processEvent.mockRejectedValueOnce(
      new Error('Webhook handling failed'),
    );

    const response = await request(app.getHttpServer())
      .post('/api/payments/webhook')
      .set('stripe-signature', 'sig_test')
      .send({ id: 'evt_2' })
      .expect(201);

    expect(paymentsWebhookServiceMock.processEvent).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        received: true,
      },
    });
  });
});
