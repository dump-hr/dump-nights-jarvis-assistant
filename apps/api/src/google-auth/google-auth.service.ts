import { AppConfig } from '@jarvis/config';
import { Injectable } from '@nestjs/common';
import { Auth, google } from 'googleapis';

@Injectable()
export class GoogleAuthService {
  private readonly oauth2Client: Auth.OAuth2Client;

  constructor(config: AppConfig) {
    const { clientId, clientSecret, redirectUri, refreshToken } = config.google;

    this.oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri,
    );

    if (refreshToken) {
      this.oauth2Client.setCredentials({ refresh_token: refreshToken });
    }
  }

  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: [
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/calendar.freebusy',
        'https://www.googleapis.com/auth/tasks',
      ],
    });
  }

  async getTokens(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      throw new Error('Google did not return a refresh token');
    }

    return tokens;
  }

  getClient(): Auth.OAuth2Client {
    return this.oauth2Client;
  }
}
