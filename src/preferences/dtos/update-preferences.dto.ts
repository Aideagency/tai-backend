import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';
import { ReferralSource } from 'src/database/entities/user-preferences.entity';

export class UpdatePreferencesDto {
  @ApiPropertyOptional({ enum: ReferralSource })
  @ValidateIf((dto: UpdatePreferencesDto) => dto.referralSource !== undefined)
  @IsEnum(ReferralSource)
  referralSource?: ReferralSource;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 200,
    description: 'Required when referralSource is OTHER; null otherwise.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf(
    (dto: UpdatePreferencesDto) =>
      dto.referralSourceOther !== undefined && dto.referralSourceOther !== null,
  )
  @IsString()
  @Length(1, 200)
  referralSourceOther?: string | null;

  @ApiPropertyOptional()
  @ValidateIf((dto: UpdatePreferencesDto) => dto.optOutHubs !== undefined)
  @IsBoolean()
  optOutHubs?: boolean;

  @ApiPropertyOptional()
  @ValidateIf((dto: UpdatePreferencesDto) => dto.optOutPrayerWall !== undefined)
  @IsBoolean()
  optOutPrayerWall?: boolean;

  @ApiPropertyOptional()
  @ValidateIf((dto: UpdatePreferencesDto) => dto.optOutChallenges !== undefined)
  @IsBoolean()
  optOutChallenges?: boolean;
}
