import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsObject,
  IsOptional,
} from 'class-validator';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';

export class UpsertOnboardingDto {
  @ApiProperty({ enum: LifeStage })
  @IsEnum(LifeStage)
  lifeStage: LifeStage;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Shape depends on lifeStage; validated by the service.',
    example: { age: 24, stage: 'Final year at university' },
  })
  @IsObject()
  answers: Record<string, unknown>;

  @ApiProperty({
    required: false,
    description: 'Leave out to keep the current choice.',
  })
  @IsOptional()
  @IsBoolean()
  shareAnswersWithPartner?: boolean;
}

export class UpdateOnboardingPrivacyDto {
  @ApiProperty()
  @IsBoolean()
  shareAnswersWithPartner: boolean;
}

export class InvitePartnerDto {
  @ApiProperty({ example: 'partner@example.com' })
  @IsEmail()
  email: string;
}
