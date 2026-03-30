import { diskStorage } from 'multer';
import { BadRequestException } from '@nestjs/common';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { Request } from 'express';

import {
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_IMAGE_EXTENSIONS,
  PROFILE_UPLOAD_PATH,
} from '@common/constants/constants';

type RequestWithUser = Request & {
  user?: {
    userId: string | number;
  };
};

function ensureDirectoryExists(path: string): void {
  if (!existsSync(path)) {
    mkdirSync(path, { recursive: true });
  }
}

export const profileMulterOptions = {
  storage: diskStorage({
    destination: (
      _req: Request,
      _file: Express.Multer.File,
      cb: (error: Error | null, destination: string) => void,
    ) => {
      ensureDirectoryExists(PROFILE_UPLOAD_PATH);
      cb(null, PROFILE_UPLOAD_PATH);
    },

    filename: (
      req: RequestWithUser,
      file: Express.Multer.File,
      cb: (error: Error | null, filename: string) => void,
    ) => {
      const userId = req.user?.userId;

      if (!userId) {
        return cb(new BadRequestException('User not found'), '');
      }

      const extension = extname(file.originalname).toLowerCase();

      if (!ALLOWED_IMAGE_EXTENSIONS.includes(extension)) {
        return cb(new BadRequestException('Invalid file extension'), '');
      }

      const filename = `${userId}-${Date.now()}${extension}`;

      cb(null, filename);
    },
  }),

  limits: {
    fileSize: MAX_FILE_SIZE,
  },

  fileFilter: (
    _req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new BadRequestException('Invalid file type. Only images allowed'),
        false,
      );
    }

    cb(null, true);
  },
};
