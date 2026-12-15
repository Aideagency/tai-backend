import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuards } from 'src/auth/jwt.guards';
import { InvitePartnerDto } from './dtos/onboarding.dto';
import { Caller, PartnersService } from './partners.service';

type AuthedRequest = { user: Caller };

@ApiTags('Partners')
@ApiBearerAuth()
@UseGuards(JwtGuards)
@Controller('partners')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Current partner link and invites waiting for the caller',
  })
  getMine(@Req() req: AuthedRequest) {
    return this.partnersService.getMine(req.user);
  }

  @Post('invite')
  @HttpCode(201)
  @ApiOperation({ summary: 'Invite a partner or spouse by email' })
  invite(@Req() req: AuthedRequest, @Body() dto: InvitePartnerDto) {
    return this.partnersService.invite(req.user, dto.email);
  }

  @Post('invites/:id/accept')
  @HttpCode(200)
  accept(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.partnersService.accept(req.user, id);
  }

  @Post('invites/:id/decline')
  @HttpCode(200)
  decline(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.partnersService.decline(req.user, id);
  }

  @Delete('me')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Cancel your pending invite or unlink your partner',
  })
  removeMine(@Req() req: AuthedRequest) {
    return this.partnersService.removeMine(req.user);
  }

  @Get('me/answers')
  @ApiOperation({
    summary: "Linked partner's answers, when they chose to share them",
  })
  partnerAnswers(@Req() req: AuthedRequest) {
    return this.partnersService.partnerAnswers(req.user);
  }
}
