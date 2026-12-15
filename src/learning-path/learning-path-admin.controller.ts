import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AdminJwtGuard } from 'src/admin/auth/admin-jwt.guard';
import {
  AddPathCourseDto,
  MovePathCourseDto,
} from './dtos/learning-path-admin.dto';
import { LearningPathAdminService } from './learning-path-admin.service';

@ApiExcludeController()
@UseGuards(AdminJwtGuard)
@Controller('admin/learning-paths')
export class LearningPathAdminController {
  constructor(private readonly adminService: LearningPathAdminService) {}

  @Get()
  overview() {
    return this.adminService.overview();
  }

  @Post()
  @HttpCode(201)
  add(@Body() dto: AddPathCourseDto) {
    return this.adminService.add(dto.lifeStage, dto.courseId);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.remove(id);
  }

  @Post(':id/move')
  @HttpCode(200)
  move(@Param('id', ParseIntPipe) id: number, @Body() dto: MovePathCourseDto) {
    return this.adminService.move(id, dto.direction);
  }
}
