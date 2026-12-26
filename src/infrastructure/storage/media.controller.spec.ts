import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { MediaController } from './media.controller';
import { StorageService } from './storage.service';

// Requirement: every link the app stores, `${R2_PUBLIC_URL}/${key}` with R2_PUBLIC_URL set to
// the API's /media address, redirects to a signed link for that same key, and the redirect is
// cached for less time than the signed link lasts.
describe('MediaController', () => {
  const publicUrl = 'https://api.example.com/media';
  const signedUrlFor = jest.fn((key: string) =>
    Promise.resolve(`https://r2.example.com/${encodeURIComponent(key)}?sig=1`),
  );
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [{ provide: StorageService, useValue: { signedUrlFor } }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => signedUrlFor.mockClear());

  // Links are built the way StorageService.urlFor builds them.
  const pathFor = (key: string) =>
    new URL(`${publicUrl}/${key.split('/').map(encodeURIComponent).join('/')}`)
      .pathname;

  it.each([
    'users/profile-pictures/7d2c1d0e-1f1e-4b7a-9a59-0c1c3c7a5b11.jpg',
    'books/pdfs/guide (1).pdf',
    'posts/a b#c?d%e.png',
    'events/covers/ünïcödé.webp',
  ])('redirects the link for %s to a signed link for that key', async (key) => {
    const res = await request(app.getHttpServer()).get(pathFor(key));

    expect(res.status).toBe(302);
    expect(signedUrlFor).toHaveBeenCalledWith(key);
    expect(res.headers.location).toBe(await signedUrlFor.mock.results[0].value);
    expect(res.headers['cache-control']).toBe('private, max-age=3600');
  });

  it('answers 404 without signing when no file is named', async () => {
    const res = await request(app.getHttpServer()).get('/media/');

    expect(res.status).toBe(404);
    expect(signedUrlFor).not.toHaveBeenCalled();
  });
});
