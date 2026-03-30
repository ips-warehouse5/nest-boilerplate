import * as Sentry from '@sentry/node';

export const initSentry = (dsn?: string) => {
  if (!dsn) {
    console.warn('Sentry DSN is not provided. Sentry is not initialized.');
    return;
  }

  Sentry.init({
    dsn,
    tracesSampleRate: 1.0,
  });
};
