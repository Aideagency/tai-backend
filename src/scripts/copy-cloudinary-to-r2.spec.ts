import {
  CopyError,
  findCloudinaryUrls,
  planTargets,
  toR2Key,
} from './copy-cloudinary-to-r2';

// Requirement: each stored Cloudinary URL is copied to the key of its public id path (version
// dropped), and rows whose publicId holds the Cloudinary public id are matched to that key.
describe('copy-cloudinary-to-r2', () => {
  it('finds URLs inside JSON and HTML without the surrounding quotes', () => {
    const url = 'https://res.cloudinary.com/tai/image/upload/v1/a.jpg';
    expect(findCloudinaryUrls(`{"u":"${url}"}<img src='${url}'>`)).toEqual([
      url,
      url,
    ]);
  });

  it('maps an image URL to its path key and its extension-less public id', () => {
    expect(
      toR2Key(
        'https://res.cloudinary.com/tai/image/upload/v1712345678/users/profile-pictures/a%20b.jpg',
        'tai',
      ),
    ).toEqual({
      key: 'users/profile-pictures/a b.jpg',
      cloudinaryPublicId: 'users/profile-pictures/a b',
    });
  });

  it('keeps the extension in the public id of raw files', () => {
    expect(
      toR2Key(
        'https://res.cloudinary.com/tai/raw/upload/v9/books/pdfs/g.pdf',
        'tai',
      ),
    ).toEqual({
      key: 'books/pdfs/g.pdf',
      cloudinaryPublicId: 'books/pdfs/g.pdf',
    });
  });

  it('rejects URLs that are not plain uploads', () => {
    expect(() =>
      toR2Key(
        'https://res.cloudinary.com/tai/image/fetch/https://x.com/a.jpg',
        'tai',
      ),
    ).toThrow(CopyError);
  });

  // Requirement: only files of the app's own Cloudinary account are copied. Links that users
  // typed to other accounts stay as they are, and a key clash fails only the later link.
  it('leaves links to other Cloudinary accounts unchanged', () => {
    expect(
      toR2Key(
        'https://res.cloudinary.com/someone/image/upload/v1/a.jpg',
        'tai',
      ),
    ).toBeNull();
  });

  it('plans own files, skips other accounts and fails only the clashing link', () => {
    const column = { table: 'post', column: 'body', dataType: 'text' };
    const found = (...urls: string[]) =>
      new Map(urls.map((url) => [url, new Set([column])]));
    const own = 'https://res.cloudinary.com/tai/image/upload/v1/posts/a.jpg';
    const ownVariant = `${own}?_a=x`;
    const clash = 'https://res.cloudinary.com/tai/image/upload/v2/posts/a.jpg';
    const foreign = 'https://res.cloudinary.com/someone/image/upload/v1/x.jpg';

    const plan = planTargets(found(own, ownVariant, clash, foreign), 'tai');

    expect(plan.targets.map((t) => t.url)).toEqual([own, ownVariant]);
    expect(plan.targets.every((t) => t.key === 'posts/a.jpg')).toBe(true);
    expect(plan.skipped).toEqual([foreign]);
    expect(plan.failures).toHaveLength(1);
    expect(plan.failures[0]).toContain(clash);
  });
});
