import * as Handlebars from 'handlebars';
import { I18nService } from 'nestjs-i18n';
import { registerTemplateHelpers } from './template.helpers';

jest.mock('handlebars', () => ({
  registerHelper: jest.fn(),
}));

describe('registerTemplateHelpers', () => {
  const translateMock = jest.fn();
  const i18n = { translate: translateMock } as unknown as I18nService;

  const getHelper = (): ((
    this: unknown,
    key: string,
    options: {
      hash: Record<string, unknown>;
      data?: { root?: { language?: string } };
    },
  ) => string) => {
    registerTemplateHelpers(i18n);
    const calls = (Handlebars.registerHelper as jest.Mock).mock.calls as [
      string,
      ReturnType<typeof getHelper>,
    ][];
    const tCall = calls.find(([name]) => name === 't');
    return tCall![1];
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a "t" helper with Handlebars', () => {
    registerTemplateHelpers(i18n);
    expect(Handlebars.registerHelper).toHaveBeenCalledWith(
      't',
      expect.any(Function),
    );
  });

  it('translates a key using the root language from template context', () => {
    translateMock.mockReturnValue('Bienvenue!');
    const helper = getHelper();

    const result = helper.call({}, 'mail.welcome', {
      hash: {},
      data: { root: { language: 'fr' } },
    });

    expect(translateMock).toHaveBeenCalledWith('mail.welcome', {
      lang: 'fr',
      args: {},
    });
    expect(result).toBe('Bienvenue!');
  });

  it('falls back to "en" when language is not present in root', () => {
    translateMock.mockReturnValue('Hello!');
    const helper = getHelper();

    const result = helper.call({}, 'mail.hello', { hash: {}, data: {} });

    expect(translateMock).toHaveBeenCalledWith('mail.hello', {
      lang: 'en',
      args: {},
    });
    expect(result).toBe('Hello!');
  });

  it('falls back to "en" when data is undefined', () => {
    translateMock.mockReturnValue('Hello!');
    const helper = getHelper();

    const result = helper.call({}, 'mail.hello', { hash: {}, data: undefined });

    expect(translateMock).toHaveBeenCalledWith('mail.hello', {
      lang: 'en',
      args: {},
    });
    expect(result).toBe('Hello!');
  });

  it('passes hash arguments to the translate call', () => {
    translateMock.mockReturnValue('Hello John!');
    const helper = getHelper();

    helper.call({}, 'mail.hello_name', {
      hash: { name: 'John' },
      data: { root: { language: 'en' } },
    });

    expect(translateMock).toHaveBeenCalledWith('mail.hello_name', {
      lang: 'en',
      args: { name: 'John' },
    });
  });
});
