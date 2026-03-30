import Joi from 'joi';

export const envValidationSchema: Joi.ObjectSchema<Record<string, unknown>> =
  Joi.object<Record<string, unknown>>({
    APP_PORT: Joi.number().port().default(3000),
    APP_ENV: Joi.string()
      .valid('development', 'staging', 'production', 'test')
      .default('development'),

    CORS_ORIGIN: Joi.string().required(),
    SOCKET_CORS_ORIGIN: Joi.string().allow('').optional(),
    SOCKET_PATH: Joi.string().default('/socket.io'),

    DB_HOST: Joi.string().required(),
    DB_PORT: Joi.number().port().default(5432),
    DB_USER: Joi.string().required(),
    DB_PASSWORD: Joi.string().required(),
    DB_NAME: Joi.string().required(),

    JWT_SECRET: Joi.string().required(),
    JWT_EXPIRES_IN: Joi.string().required(),

    SENTRY_DSN: Joi.string().allow('').optional(),

    REDIS_HOST: Joi.string().default('localhost'),
    REDIS_PORT: Joi.number().port().default(6379),
    REDIS_PASSWORD: Joi.string().allow('').optional(),

    NODEMAILER_SMTP_HOST: Joi.string().allow('').optional(),
    NODEMAILER_SMTP_PORT: Joi.number().port().default(587),
    NODEMAILER_SMTP_USER: Joi.string().allow('').optional(),
    NODEMAILER_SMTP_PASS: Joi.string().allow('').optional(),
    NODEMAILER_MAIL_FROM: Joi.string().allow('').optional(),

    SENDGRID_API_KEY: Joi.string().allow('').optional(),
    SENDGRID_MAIL_FROM: Joi.string().allow('').optional(),

    STRIPE_SECRET_KEY: Joi.string().allow('').optional(),
    STRIPE_WEBHOOK_SECRET: Joi.string().allow('').optional(),
    STRIPE_SUCCESS_URL: Joi.string().allow('').optional(),
    STRIPE_CANCEL_URL: Joi.string().allow('').optional(),
  }).unknown(true);

export const validateEnv = (
  config: Record<string, unknown>,
): Record<string, unknown> => {
  const { error, value } = envValidationSchema.validate(config, {
    abortEarly: false,
  });

  if (error) {
    throw error;
  }

  return value;
};
