import * as Sentry from '@sentry/node';
import { initSentry } from './sentry.config';

jest.mock('@sentry/node', () => ({
  init: jest.fn(),
}));

describe('initSentry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does nothing when DSN is not provided', () => {
    initSentry();

    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it('initializes Sentry with expected options when DSN exists', () => {
    initSentry('https://dsn.example');

    expect(Sentry.init).toHaveBeenCalledWith({
      dsn: 'https://dsn.example',
      tracesSampleRate: 1,
    });
  });
});
