import { CalendarService, TasksService } from '@jarvis/calendar';
import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { GoogleAuthModule } from '../google-auth/google-auth.module';
import { GoogleAuthService } from '../google-auth/google-auth.service';
import { BriefingController } from './briefing.controller';
import { BriefingScheduler } from './briefing.scheduler';
import { BriefingService } from './briefing.service';
import { TasksController } from './tasks.controller';

@Module({
  imports: [DocumentsModule, GoogleAuthModule],
  controllers: [BriefingController, TasksController],
  providers: [
    BriefingService,
    BriefingScheduler,
    {
      provide: CalendarService,
      inject: [GoogleAuthService],
      useFactory: (googleAuth: GoogleAuthService) =>
        new CalendarService(googleAuth.getClient()),
    },
    {
      provide: TasksService,
      inject: [GoogleAuthService],
      useFactory: (googleAuth: GoogleAuthService) =>
        new TasksService(googleAuth.getClient()),
    },
  ],
  exports: [BriefingService, CalendarService, TasksService],
})
export class BriefingModule {}
