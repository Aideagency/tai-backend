import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsIn, IsInt, Min } from 'class-validator';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';

export class AddPathCourseDto {
  @ApiProperty({ enum: LifeStage })
  @IsEnum(LifeStage)
  lifeStage: LifeStage;

  @ApiProperty()
  @IsInt()
  @Min(1)
  courseId: number;
}

export class MovePathCourseDto {
  @ApiProperty({ enum: ['up', 'down'] })
  @IsIn(['up', 'down'])
  direction: 'up' | 'down';
}
