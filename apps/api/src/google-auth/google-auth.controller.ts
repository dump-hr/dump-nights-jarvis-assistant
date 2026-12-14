import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Redirect,
} from '@nestjs/common';
import { RawResponse } from '../common/decorators';
import { GoogleAuthService } from './google-auth.service';

@Controller('google')
export class GoogleAuthController {
  constructor(private readonly googleAuthService: GoogleAuthService) {}

  @Get('auth')
  @RawResponse()
  @Redirect()
  auth() {
    return { url: this.googleAuthService.getAuthUrl() };
  }

  @Get('callback')
  async callback(@Query('code') code?: string) {
    if (!code) {
      throw new BadRequestException('Missing authorization code');
    }

    const { refresh_token } = await this.googleAuthService.getTokens(code);
    return { refreshToken: refresh_token };
  }
}
