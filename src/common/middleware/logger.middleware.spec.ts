import { NextFunction, Request, Response } from 'express';
import { LoggerService } from '@common/logger/logger.service';
import { LoggerMiddleware } from './logger.middleware';

describe('LoggerMiddleware', () => {
  const logger = {
    log: jest.fn(),
  } as unknown as LoggerService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('logs method, route, status and timing on response finish', () => {
    const middleware = new LoggerMiddleware(logger);
    const request = {
      method: 'GET',
      originalUrl: '/api/v1/health',
    } as Request;

    let finishHandler: (() => void) | undefined;

    const response = {
      statusCode: 200,
      on: jest.fn((event: string, callback: () => void) => {
        if (event === 'finish') {
          finishHandler = callback;
        }
      }),
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    const dateNowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValueOnce(100)
      .mockReturnValueOnce(126);

    middleware.use(request, response, next);
    finishHandler?.();

    expect(next).toHaveBeenCalledTimes(1);
    expect(logger.log).toHaveBeenCalledWith(
      'GET /api/v1/health 200 - 26ms',
      'HTTP',
    );

    dateNowSpy.mockRestore();
  });
});
