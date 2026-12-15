import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuards } from 'src/auth/jwt.guards';
import { UpdatePreferencesDto } from './dtos/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Preferences')
@ApiBearerAuth()
@UseGuards(JwtGuards)
@Controller('users/me/preferences')
export class PreferencesController {
  constructor(private readonly preferencesService: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: "Get the caller's opt-outs and referral answer" })
  getMine(@Req() req: { user: { id: number } }) {
    return this.preferencesService.getMine(req.user.id);
  }

  @Patch()
  @ApiOperation({ summary: "Update some of the caller's preferences" })
  updateMine(
    @Req() req: { user: { id: number } },
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.preferencesService.updateMine(req.user.id, dto);
  }
}
