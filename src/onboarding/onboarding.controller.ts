import {
  Body,
  Controller,
  Get,
  Patch,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuards } from 'src/auth/jwt.guards';
import {
  UpdateOnboardingPrivacyDto,
  UpsertOnboardingDto,
} from './dtos/onboarding.dto';
import { OnboardingService } from './onboarding.service';

@ApiTags('Onboarding')
@ApiBearerAuth()
@UseGuards(JwtGuards)
@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('me')
  @ApiOperation({
    summary: "Get the caller's onboarding answers (null when not onboarded)",
  })
  getMine(@Req() req: { user: { id: number } }) {
    return this.onboardingService.getMine(req.user.id);
  }

  @Put('me')
  @ApiOperation({ summary: "Create or update the caller's onboarding answers" })
  upsertMine(
    @Req() req: { user: { id: number } },
    @Body() dto: UpsertOnboardingDto,
  ) {
    return this.onboardingService.upsertMine(req.user.id, dto);
  }

  @Patch('me/privacy')
  @ApiOperation({
    summary: 'Choose whether a linked partner can see your answers',
  })
  updatePrivacy(
    @Req() req: { user: { id: number } },
    @Body() dto: UpdateOnboardingPrivacyDto,
  ) {
    return this.onboardingService.updatePrivacy(req.user.id, dto);
  }
}
