import { join } from 'path';

export enum ROLES {
  ADMIN = 'admin',
  USER = 'user',
}

export enum RecordStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export const UPLOAD_ROOT = join(process.cwd(), 'uploads');

export const USERS_UPLOAD_PATH = join(UPLOAD_ROOT, 'users');

export const PROFILE_UPLOAD_PATH = join(USERS_UPLOAD_PATH, 'profiles');

export const UPLOAD_PUBLIC_URL = '/uploads';

export const PROFILE_IMAGE_PUBLIC_PATH = `${UPLOAD_PUBLIC_URL}/users/profiles`;
