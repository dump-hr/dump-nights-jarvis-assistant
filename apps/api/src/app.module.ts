import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AgentModule } from './agent/agent.module';
import { AIModule } from './ai/ai.module';
import { BriefingModule } from './briefing/briefing.module';
import { CareerModule } from './career/career.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AppConfigModule } from './config/app-config.module';
import { DocumentsModule } from './documents/documents.module';
import { GoogleAuthModule } from './google-auth/google-auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProgressModule } from './progress/progress.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { VoiceModule } from './voice/voice.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', 'web', 'dist'),
      exclude: ['/api/{*path}'],
    }),
    AppConfigModule,
    AIModule,
    PrismaModule,
    ScheduleModule.forRoot(),
    DocumentsModule,
    GoogleAuthModule,
    QuizzesModule,
    ProgressModule,
    BriefingModule,
    CareerModule,
    AgentModule,
    VoiceModule,
  ],
  providers: [{ provide: APP_INTERCEPTOR, useClass: ResponseInterceptor }],
})
export class AppModule {}
