import {
  BadRequestException,
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ROLES } from '../../../src/common/constants/constants';
import { RolesGuard } from '../../../src/common/guards/roles.guard';
import { JwtAuthGuard } from '../../../src/modules/auth/guards/jwt-auth.guard';
import { AdminPlanController } from '../../../src/modules/plans/controllers/admin-plan.controller';
import { PlanController } from '../../../src/modules/plans/controllers/plan.controller';
import { PlansService } from '../../../src/modules/plans/services/plans.service';
import { createE2eApp } from '../setup/create-e2e-app';

type RequestWithAuthUser = {
  user?: {
    userId: string;
    email: string;
    role: ROLES;
  };
};

describe('Plans routes (e2e)', () => {
  let app: INestApplication;

  const plansServiceMock = {
    getActivePlans: jest.fn(),
    getPlanById: jest.fn(),
    createPlan: jest.fn(),
    findAll: jest.fn(),
    createPrice: jest.fn(),
  };

  const attachAdminUser = (context: ExecutionContext): boolean => {
    const req = context.switchToHttp().getRequest<RequestWithAuthUser>();
    req.user = {
      userId: 'admin-1',
      email: 'admin@example.com',
      role: ROLES.ADMIN,
    };

    return true;
  };

  const jwtAuthGuardMock = {
    canActivate: jest.fn(attachAdminUser),
  };

  const rolesGuardMock = {
    canActivate: jest.fn(() => true),
  };

  beforeAll(async () => {
    app = await createE2eApp(
      Test.createTestingModule({
        controllers: [PlanController, AdminPlanController],
        providers: [{ provide: PlansService, useValue: plansServiceMock }],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue(jwtAuthGuardMock)
        .overrideGuard(RolesGuard)
        .useValue(rolesGuardMock),
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jwtAuthGuardMock.canActivate.mockImplementation(attachAdminUser);
    rolesGuardMock.canActivate.mockReturnValue(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/plans returns active plans', async () => {
    plansServiceMock.getActivePlans.mockResolvedValue([
      {
        id: 'plan-1',
        name: 'Starter',
        prices: [{ id: 'price-1', amount: 10, interval: 'month' }],
      },
    ]);

    const response = await request(app.getHttpServer())
      .get('/api/v1/plans')
      .expect(200);

    expect(plansServiceMock.getActivePlans).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: [
        {
          id: 'plan-1',
          name: 'Starter',
          prices: [{ id: 'price-1', amount: 10, interval: 'month' }],
        },
      ],
    });
  });

  it('GET /api/v1/plans/:id returns plan details', async () => {
    plansServiceMock.getPlanById.mockResolvedValue({
      id: 'plan-1',
      name: 'Pro',
      prices: [{ id: 'price-2', amount: 25, interval: 'month' }],
    });

    const response = await request(app.getHttpServer())
      .get('/api/v1/plans/plan-1')
      .expect(200);

    expect(plansServiceMock.getPlanById).toHaveBeenCalledWith('plan-1');
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        id: 'plan-1',
        name: 'Pro',
        prices: [{ id: 'price-2', amount: 25, interval: 'month' }],
      },
    });
  });

  it('GET /api/v1/plans/:id returns 400 for unknown plan', async () => {
    plansServiceMock.getPlanById.mockRejectedValue(
      new BadRequestException('Plan not found'),
    );

    const response = await request(app.getHttpServer())
      .get('/api/v1/plans/missing-plan')
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 400,
      message: 'Plan not found',
      path: '/api/v1/plans/missing-plan',
    });
  });

  it('POST /api/v1/admin/plans creates a plan', async () => {
    plansServiceMock.createPlan.mockResolvedValue({
      id: 'plan-2',
      name: 'Enterprise',
      description: 'Advanced feature set',
      type: 'subscription',
    });

    const payload = {
      name: 'Enterprise',
      description: 'Advanced feature set',
      type: 'subscription',
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/plans')
      .send(payload)
      .expect(201);

    expect(plansServiceMock.createPlan).toHaveBeenCalledWith(payload);
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        id: 'plan-2',
        name: 'Enterprise',
        description: 'Advanced feature set',
        type: 'subscription',
      },
    });
  });

  it('POST /api/v1/admin/plans validates payload', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/plans')
      .send({
        name: 123,
        type: 'weekly',
        extra: true,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 400,
      path: '/api/v1/admin/plans',
      message: expect.arrayContaining([
        'property extra should not exist',
        'name must be a string',
        'type must be one of the following values: subscription, one_time',
      ]),
    });
    expect(plansServiceMock.createPlan).not.toHaveBeenCalled();
  });

  it('GET /api/v1/admin/plans returns all plans', async () => {
    plansServiceMock.findAll.mockResolvedValue([
      { id: 'plan-1', name: 'Starter' },
      { id: 'plan-2', name: 'Pro' },
    ]);

    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/plans')
      .expect(200);

    expect(plansServiceMock.findAll).toHaveBeenCalledTimes(1);
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: [
        { id: 'plan-1', name: 'Starter' },
        { id: 'plan-2', name: 'Pro' },
      ],
    });
  });

  it('POST /api/v1/admin/plans/:id/prices creates a plan price', async () => {
    plansServiceMock.createPrice.mockResolvedValue({
      id: 'price-3',
      amount: 50,
      currency: 'usd',
      interval: 'month',
    });

    const payload = {
      amount: 50,
      currency: 'usd',
      interval: 'month',
      quantityEnabled: true,
    };

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/plans/plan-2/prices')
      .send(payload)
      .expect(201);

    expect(plansServiceMock.createPrice).toHaveBeenCalledWith(
      'plan-2',
      payload,
    );
    expect(response.body).toEqual({
      success: true,
      message: 'Request successful',
      data: {
        id: 'price-3',
        amount: 50,
        currency: 'usd',
        interval: 'month',
      },
    });
  });

  it('POST /api/v1/admin/plans/:id/prices validates payload', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/plans/plan-2/prices')
      .send({
        amount: 'fifty',
        currency: 1,
        interval: 'weekly',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 400,
      path: '/api/v1/admin/plans/plan-2/prices',
      message: expect.arrayContaining([
        'amount must be a number conforming to the specified constraints',
        'currency must be a string',
        'interval must be one of the following values: month, year, one_time',
      ]),
    });
    expect(plansServiceMock.createPrice).not.toHaveBeenCalled();
  });

  it('GET /api/v1/admin/plans returns 403 when role guard rejects', async () => {
    rolesGuardMock.canActivate.mockReturnValueOnce(false);

    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/plans')
      .expect(403);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 403,
      message: 'Forbidden resource',
      path: '/api/v1/admin/plans',
    });
  });

  it('POST /api/v1/admin/plans returns 401 when JWT guard rejects', async () => {
    jwtAuthGuardMock.canActivate.mockImplementationOnce(() => {
      throw new UnauthorizedException();
    });

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/plans')
      .send({
        name: 'Starter',
        type: 'subscription',
      })
      .expect(401);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 401,
      path: '/api/v1/admin/plans',
    });
  });
});
