import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

const trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class UpdateCategoryDescriptionsDto {
  @ApiProperty({ maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  challenges: string;

  @ApiProperty({ maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  prayers: string;

  @ApiProperty({ maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  hubs: string;

  @ApiProperty({ maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  counseling: string;

  @ApiProperty({ maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  resources: string;
}
