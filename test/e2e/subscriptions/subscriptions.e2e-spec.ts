import {
  ExecutionContext,
  INestApplication,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../../../src/modules/auth/guards/jwt-auth.guard';
import { SubscriptionsController } from '../../../src/modules/subscriptions/controllers/subscriptions.controller';
import { SubscriptionsService } from '../../../src/modules/subscriptions/services/subscriptions.service';
import { createE2eApp } from '../setup/create-e2e-app';

type RequestWithAuthUser = {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
};

describe('Subscriptions routes (e2e)', () => {
  let app: INestApplication;

  const subscriptionsServiceMock = {
    changePlan: jest.fn(),
    cancelSubscription: jest.fn(),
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
        controllers: [SubscriptionsController],
        providers: [
          { provide: SubscriptionsService, useValue: subscriptionsServiceMock },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue(jwtAuthGuardMock),
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jwtAuthGuardMock.canActivate.mockImplementation(attachUser);
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/subscriptions/change-plan updates subscription plan', async () => {
    subscriptionsServiceMock.changePlan.mockResolvedValue({
      message: 'Subscription updated',
    });

    const response = await request(app.getHttpServer())
      .post('/api/subscriptions/change-plan')
      .send({
        planPriceId: 'price-1',
      })
      .expect(201);

    expect(subscriptionsServiceMock.changePlan).toHaveBeenCalledWith(
      'user-1',
      'price-1',
    );
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        message: 'Subscription updated',
      },
    });
  });

  it('POST /api/subscriptions/change-plan propagates service errors', async () => {
    subscriptionsServiceMock.changePlan.mockRejectedValue(
      new NotFoundException('Subscription not found'),
    );

    const response = await request(app.getHttpServer())
      .post('/api/subscriptions/change-plan')
      .send({
        planPriceId: 'missing-price',
      })
      .expect(404);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 404,
      message: 'Subscription not found',
      path: '/api/subscriptions/change-plan',
    });
  });

  it('POST /api/subscriptions/cancel cancels subscription', async () => {
    subscriptionsServiceMock.cancelSubscription.mockResolvedValue({
      message: 'Subscription will cancel at period end',
    });

    const response = await request(app.getHttpServer())
      .post('/api/subscriptions/cancel')
      .expect(201);

    expect(subscriptionsServiceMock.cancelSubscription).toHaveBeenCalledWith(
      'user-1',
    );
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        message: 'Subscription will cancel at period end',
      },
    });
  });

  it('POST /api/subscriptions/change-plan returns 401 when JWT guard rejects', async () => {
    jwtAuthGuardMock.canActivate.mockImplementationOnce(() => {
      throw new UnauthorizedException();
    });

    const response = await request(app.getHttpServer())
      .post('/api/subscriptions/change-plan')
      .send({
        planPriceId: 'price-1',
      })
      .expect(401);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 401,
      path: '/api/subscriptions/change-plan',
    });
  });
});
