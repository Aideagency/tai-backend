import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminJwtGuard } from 'src/admin/auth/admin-jwt.guard';
import { AppContentService } from './app-content.service';
import { UpdateCategoryDescriptionsDto } from './dtos/update-category-descriptions.dto';

@ApiTags('App content')
@Controller('app-content')
export class AppContentController {
  constructor(private readonly appContentService: AppContentService) {}

  @Get('category-descriptions')
  @ApiOperation({ summary: 'One-line descriptions shown under each category' })
  getCategoryDescriptions() {
    return this.appContentService.getCategoryDescriptions();
  }
}

@Controller('admin/app-content')
export class AdminAppContentController {
  constructor(private readonly appContentService: AppContentService) {}

  @Put('category-descriptions')
  @UseGuards(AdminJwtGuard)
  @ApiExcludeEndpoint()
  updateCategoryDescriptions(@Body() dto: UpdateCategoryDescriptionsDto) {
    return this.appContentService.updateCategoryDescriptions(dto);
  }
}
