import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuards } from 'src/auth/jwt.guards';
import { LearningPathService } from './learning-path.service';

@ApiTags('Learning path')
@ApiBearerAuth()
@UseGuards(JwtGuards)
@Controller('learning-path')
export class LearningPathController {
  constructor(private readonly learningPathService: LearningPathService) {}

  @Get('me')
  @ApiOperation({ summary: "Caller's life-stage learning path with progress" })
  getMine(@Req() req: { user: { id: number } }) {
    return this.learningPathService.getMine(req.user.id);
  }
}
