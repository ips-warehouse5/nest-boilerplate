import * as Handlebars from 'handlebars';
import { I18nService } from 'nestjs-i18n';

interface HelperRootData {
  language?: string;
}

interface HelperOptions extends Handlebars.HelperOptions {
  data?: {
    root?: HelperRootData;
  };
}

export const registerTemplateHelpers = (i18nService: I18nService): void => {
  const i18n = i18nService as unknown as {
    translate: (
      key: string,
      options?: {
        lang?: string;
        args?: Record<string, unknown>;
      },
    ) => string;
  };

  Handlebars.registerHelper(
    't',
    function (this: unknown, key: string, options: HelperOptions): string {
      const lang = options?.data?.root?.language ?? 'en';

      const args = (options.hash as Record<string, unknown> | undefined) ?? {};

      const translated = i18n.translate(key, {
        lang,
        args,
      });

      return translated;
    },
  );
};
