import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';

export type ResourceType = 'image' | 'raw' | 'video';

export interface StoredFile {
  url: string;
  publicId: string;
  resourceType: ResourceType;
}

export class StorageConfigError extends Error {}

const REQUIRED_ENV = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
  'R2_PUBLIC_URL',
] as const;

type R2Env = Record<(typeof REQUIRED_ENV)[number], string>;

function readR2Env(): R2Env {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new StorageConfigError(
      `File storage is not configured: set ${missing.join(', ')}.`,
    );
  }
  const env = Object.fromEntries(
    REQUIRED_ENV.map((name) => [name, process.env[name].trim()]),
  ) as R2Env;
  if (!/^https:\/\/\S+[^/]$/.test(env.R2_PUBLIC_URL)) {
    throw new StorageConfigError(
      'R2_PUBLIC_URL must start with https:// and have no trailing slash.',
    );
  }
  return env;
}

// Files may be served from a subdomain of the main site, where an uploaded page could run
// with the site's cookies, so only media a browser cannot run as a page opens inline.
const INLINE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'audio/mpeg',
  'audio/mp4',
  'application/pdf',
]);

// Long enough that a video paused for hours still resumes from the same link.
const SIGNED_URL_SECONDS = 24 * 60 * 60;

function fileExtension(file: Express.Multer.File): string {
  const fromName = extname(file.originalname ?? '').toLowerCase();
  if (/^\.[a-z0-9]{1,10}$/.test(fromName)) return fromName;
  const subtype = file.mimetype?.split('/')[1]?.toLowerCase() ?? '';
  return /^[a-z0-9]{1,10}$/.test(subtype) ? `.${subtype}` : '';
}

function resourceTypeOf(mimetype: string): ResourceType {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  return 'raw';
}

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor() {
    const env = readR2Env();
    this.bucket = env.R2_BUCKET;
    this.publicUrl = env.R2_PUBLIC_URL;
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    options: {
      folder: string;
      publicId?: string;
      resourceType?: ResourceType;
    },
  ): Promise<StoredFile> {
    const key = `${options.folder}/${options.publicId ?? randomUUID()}${fileExtension(file)}`;
    const url = await this.putObject(key, file.buffer, file.mimetype);
    return {
      url,
      publicId: key,
      resourceType: options.resourceType ?? resourceTypeOf(file.mimetype),
    };
  }

  async deleteFile(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ContentDisposition: INLINE_TYPES.has(contentType.toLowerCase())
          ? undefined
          : 'attachment',
        // Keys are never reused, so a cached copy can never go stale.
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return this.urlFor(key);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return true;
    } catch (error) {
      if (error instanceof NotFound) return false;
      throw error;
    }
  }

  signedUrlFor(key: string): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: SIGNED_URL_SECONDS },
    );
  }

  urlFor(key: string): string {
    return `${this.publicUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
  }
}
