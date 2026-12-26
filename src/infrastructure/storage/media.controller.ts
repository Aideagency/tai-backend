import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Redirect,
} from '@nestjs/common';
import { StorageService } from './storage.service';

/**
 * Opens stored files: each link redirects to a short-lived signed link on R2.
 *
 * No login is required, like the public Cloudinary links these replace: image loaders send no
 * token, and uploaded files are named with a random UUID, so a link cannot be guessed.
 */
@Controller('media')
export class MediaController {
  constructor(private readonly storage: StorageService) {}

  /** Redirects to a signed link for the file stored under the requested key. */
  @Get('*')
  @Redirect()
  // Signed links last a day, so a redirect cached for an hour never points at an expired one.
  @Header('Cache-Control', 'private, max-age=3600')
  async open(@Param('0') key: string) {
    if (!key) throw new NotFoundException();
    return { url: await this.storage.signedUrlFor(key), statusCode: 302 };
  }
}
