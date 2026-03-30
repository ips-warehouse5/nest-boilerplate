export default () => ({
  app: {
    port: parseInt(process.env.APP_PORT || '3000', 10),
    env: process.env.APP_ENV || 'development',
  },

  cors: {
    origin: process.env.CORS_ORIGIN,
  },

  socket: {
    corsOrigin: process.env.SOCKET_CORS_ORIGIN || process.env.CORS_ORIGIN,
    path: process.env.SOCKET_PATH || '/socket.io',
  },

  database: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    name: process.env.DB_NAME,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
  },

  sentry: {
    dsn: process.env.SENTRY_DSN,
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  nodemailer: {
    host: process.env.NODEMAILER_SMTP_HOST,
    port: parseInt(process.env.NODEMAILER_SMTP_PORT || '587', 10),
    user: process.env.NODEMAILER_SMTP_USER,
    pass: process.env.NODEMAILER_SMTP_PASS,
    from: process.env.NODEMAILER_MAIL_FROM,
  },

  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY,
    from: process.env.SENDGRID_MAIL_FROM,
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    successUrl: process.env.STRIPE_SUCCESS_URL,
    cancelUrl: process.env.STRIPE_CANCEL_URL,
  },
});
