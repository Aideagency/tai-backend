import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { StorageConfigError, StorageService } from './storage.service';

// Requirement: an upload is stored at `${folder}/${publicId or a UUID}${extension}`, the key is
// returned as publicId, the URL is `${R2_PUBLIC_URL}/${key}`, and the app refuses to start
// without every R2 setting.
describe('StorageService', () => {
  const env = {
    R2_ACCOUNT_ID: 'account',
    R2_ACCESS_KEY_ID: 'key-id',
    R2_SECRET_ACCESS_KEY: 'secret',
    R2_BUCKET: 'tai-media',
    R2_PUBLIC_URL: 'https://media.example.com',
  };
  const saved = { ...process.env };
  let send: jest.SpyInstance;

  beforeEach(() => {
    Object.assign(process.env, env);
    send = jest
      .spyOn(S3Client.prototype, 'send')
      .mockResolvedValue({} as never);
  });

  afterEach(() => {
    process.env = { ...saved };
    jest.restoreAllMocks();
  });

  const file = (originalname: string, mimetype: string) =>
    ({
      originalname,
      mimetype,
      buffer: Buffer.from('x'),
    }) as Express.Multer.File;

  it('stores under folder/uuid.ext and returns the public URL of that key', async () => {
    const stored = await new StorageService().uploadFile(
      file('Photo.JPG', 'image/jpeg'),
      { folder: 'users/profile-pictures' },
    );

    expect(stored.publicId).toMatch(
      /^users\/profile-pictures\/[0-9a-f-]{36}\.jpg$/,
    );
    expect(stored.url).toBe(`https://media.example.com/${stored.publicId}`);
    expect(stored.resourceType).toBe('image');

    const command = send.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({
      Bucket: 'tai-media',
      Key: stored.publicId,
      ContentType: 'image/jpeg',
      CacheControl: 'public, max-age=31536000, immutable',
    });
  });

  it('uses the given publicId and takes the extension from the mimetype when the name has none', async () => {
    const stored = await new StorageService().uploadFile(
      file('scan', 'application/pdf'),
      { folder: 'books/pdfs', publicId: 'guide' },
    );

    expect(stored.publicId).toBe('books/pdfs/guide.pdf');
    expect(stored.url).toBe('https://media.example.com/books/pdfs/guide.pdf');
    expect(stored.resourceType).toBe('raw');
  });

  // Requirement: files are served from a subdomain of the main site, so only types a browser
  // shows as media open inline; anything else, such as HTML or SVG, downloads.
  it.each([
    ['page.html', 'text/html', 'attachment'],
    ['logo.svg', 'image/svg+xml', 'attachment'],
    ['notes.docx', 'application/msword', 'attachment'],
    ['photo.png', 'IMAGE/PNG', undefined],
    ['clip.mp4', 'video/mp4', undefined],
    ['book.pdf', 'application/pdf', undefined],
  ])(
    'serves %s (%s) with Content-Disposition %s',
    async (name, type, disposition) => {
      await new StorageService().uploadFile(file(name, type), {
        folder: 'posts',
      });

      const command = send.mock.calls[0][0] as PutObjectCommand;
      expect(command.input.ContentDisposition).toBe(disposition);
    },
  );

  // Requirement: a file opens through a GET link signed for the bucket's own R2 address that
  // stays valid for a day, so the bucket itself never has to be public.
  it('signs a day-long GET link to the object on the R2 address', async () => {
    const url = new URL(
      await new StorageService().signedUrlFor('posts/a b.jpg'),
    );

    expect(url.origin).toBe(
      'https://tai-media.account.r2.cloudflarestorage.com',
    );
    expect(url.pathname).toBe('/posts/a%20b.jpg');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('86400');
    expect(url.searchParams.get('X-Amz-Credential')).toMatch(/^key-id\//);
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses to start when an R2 setting is missing', () => {
    delete process.env.R2_BUCKET;
    expect(() => new StorageService()).toThrow(StorageConfigError);
    expect(() => new StorageService()).toThrow(/R2_BUCKET/);
  });
});
