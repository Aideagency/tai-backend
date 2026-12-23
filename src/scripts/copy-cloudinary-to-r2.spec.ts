import {
  CopyError,
  findCloudinaryUrls,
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
      ),
    ).toEqual({
      key: 'users/profile-pictures/a b.jpg',
      cloudinaryPublicId: 'users/profile-pictures/a b',
    });
  });

  it('keeps the extension in the public id of raw files', () => {
    expect(
      toR2Key('https://res.cloudinary.com/tai/raw/upload/v9/books/pdfs/g.pdf'),
    ).toEqual({
      key: 'books/pdfs/g.pdf',
      cloudinaryPublicId: 'books/pdfs/g.pdf',
    });
  });

  it('rejects URLs that are not plain uploads', () => {
    expect(() =>
      toR2Key('https://res.cloudinary.com/tai/image/fetch/https://x.com/a.jpg'),
    ).toThrow(CopyError);
  });
});
