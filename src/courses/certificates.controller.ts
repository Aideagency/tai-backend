import { Controller, Get, Param, ParseUUIDPipe, Render } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { CourseCertificatesService } from './course-certificates.service';

@ApiExcludeController()
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly certificates: CourseCertificatesService) {}

  @Get(':code')
  @Render('certificate')
  show(@Param('code', ParseUUIDPipe) code: string) {
    return this.certificates.page(code);
  }
}
