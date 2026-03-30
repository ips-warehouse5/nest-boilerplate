import configuration from './configuration';

describe('configuration', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('maps environment variables to application config', () => {
    process.env = {
      ...originalEnv,
      APP_PORT: '4000',
      APP_ENV: 'staging',
      CORS_ORIGIN: 'http://localhost:3001',
      SOCKET_CORS_ORIGIN: 'http://localhost:3002',
      SOCKET_PATH: '/ws',
      DB_HOST: 'db-host',
      DB_PORT: '5433',
      DB_USER: 'postgres',
      DB_PASSWORD: 'secret',
      DB_NAME: 'nest_structure',
      JWT_SECRET: 'jwt-secret',
      JWT_EXPIRES_IN: '1d',
      SENTRY_DSN: 'https://dsn.example',
      REDIS_HOST: 'redis-host',
      REDIS_PORT: '6379',
      REDIS_PASSWORD: 'redis-password',
      STRIPE_SUCCESS_URL: 'http://localhost:3000/payment-success',
      STRIPE_CANCEL_URL: 'http://localhost:3000/payment-cancel',
    };

    expect(configuration()).toEqual({
      app: {
        port: 4000,
        env: 'staging',
      },
      cors: {
        origin: 'http://localhost:3001',
      },
      socket: {
        corsOrigin: 'http://localhost:3002',
        path: '/ws',
      },
      database: {
        host: 'db-host',
        port: 5433,
        username: 'postgres',
        password: 'secret',
        name: 'nest_structure',
      },
      jwt: {
        secret: 'jwt-secret',
        expiresIn: '1d',
      },
      sentry: {
        dsn: 'https://dsn.example',
      },
      redis: {
        host: 'redis-host',
        port: 6379,
        password: 'redis-password',
      },
      nodemailer: {
        host: undefined,
        port: 587,
        user: undefined,
        pass: undefined,
        from: undefined,
      },
      sendgrid: {
        apiKey: undefined,
        from: undefined,
      }
    });
  });

  it('uses defaults when optional values are missing', () => {
    process.env = { ...originalEnv };

    expect(configuration()).toMatchObject({
      app: {
        port: 3000,
        env: 'development',
      },
      socket: {
        path: '/socket.io',
      },
      database: {
        port: 5432,
      },
      nodemailer: {
        port: 587,
      },
    });
  });

  it('maps nodemailer environment variables to config', () => {
    process.env = {
      ...originalEnv,
      NODEMAILER_SMTP_HOST: 'smtp.example.com',
      NODEMAILER_SMTP_PORT: '465',
      NODEMAILER_SMTP_USER: 'smtp-user',
      NODEMAILER_SMTP_PASS: 'smtp-pass',
      NODEMAILER_MAIL_FROM: 'no-reply@example.com',
    };

    expect(configuration().nodemailer).toEqual({
      host: 'smtp.example.com',
      port: 465,
      user: 'smtp-user',
      pass: 'smtp-pass',
      from: 'no-reply@example.com',
    });
  });

  it('maps sendgrid environment variables to config', () => {
    process.env = {
      ...originalEnv,
      SENDGRID_API_KEY: 'SG.test-key',
      SENDGRID_MAIL_FROM: 'no-reply@sendgrid.example.com',
    };

    expect(configuration().sendgrid).toEqual({
      apiKey: 'SG.test-key',
      from: 'no-reply@sendgrid.example.com',
    });
  });

  it('maps stripe environment variables to config', () => {
    process.env = {
      ...originalEnv,
      STRIPE_SECRET_KEY:
        'STRIPE-KEY',
      STRIPE_WEBHOOK_SECRET: 'WEBHOOK-SECRET',
      STRIPE_SUCCESS_URL: 'http://localhost:3000/payment-success',
      STRIPE_CANCEL_URL: 'http://localhost:3000/payment-cancel',
    };

    expect(configuration().stripe).toEqual({
      secretKey:
        'STRIPE-KEY',
      webhookSecret: 'WEBHOOK-SECRET',
      successUrl: 'http://localhost:3000/payment-success',
      cancelUrl: 'http://localhost:3000/payment-cancel',
    });
  });
});
