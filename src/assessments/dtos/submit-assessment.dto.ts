import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import { AssessmentAnswers } from '../assessment-scoring';

export class SubmitAssessmentDto {
  @ApiProperty({
    description:
      'Question id to answer: an option id for choice questions, a whole number for scale questions',
    example: { q1: 'b', q2: 4 },
  })
  @IsObject()
  answers: AssessmentAnswers;
}
