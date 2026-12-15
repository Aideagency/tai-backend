import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuards } from 'src/auth/jwt.guards';
import { AssessmentsService } from './assessments.service';
import { SubmitAssessmentDto } from './dtos/submit-assessment.dto';
import { ListAssessmentsQueryDto } from './dtos/list-assessments.query.dto';

@ApiTags('Assessments')
@ApiBearerAuth()
@UseGuards(JwtGuards)
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  @Get('me')
  @ApiOperation({
    summary:
      "Assessments for the caller's life stage, or a course's quizzes when courseId is given",
  })
  listMine(
    @Req() req: { user: { id: number } },
    @Query() query: ListAssessmentsQueryDto,
  ) {
    return this.assessmentsService.listMine(req.user.id, query.courseId);
  }

  @Get(':id')
  @ApiOperation({
    summary: "An assessment's questions and the caller's latest result",
  })
  getOne(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.assessmentsService.getOne(req.user.id, id);
  }

  @Post(':id/results')
  @ApiOperation({
    summary:
      "Score and save the caller's answers; results are visible only to the caller",
  })
  submit(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitAssessmentDto,
  ) {
    return this.assessmentsService.submit(req.user.id, id, dto.answers);
  }
}
