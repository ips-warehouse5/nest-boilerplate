import { existsSync } from 'fs';
import { join } from 'path';

export const resolveI18nPath = (currentDir: string): string => {
  const candidates = [
    join(currentDir, 'i18n'),
    join(currentDir, '../../i18n'),
    join(process.cwd(), 'src/i18n'),
    join(process.cwd(), 'dist/src/i18n'),
  ];

  return candidates.find((path) => existsSync(path)) || candidates[2];
};
