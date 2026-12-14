import {
  AIService,
  AgentService as CoreAgentService,
  CareerService,
  agentSystemPrompt,
  personaPrompt,
} from '@jarvis/ai';
import { CalendarService, TasksService } from '@jarvis/calendar';
import { QuizStoreService, VectorStoreService } from '@jarvis/database';
import { EmbeddingsService, ObsidianService } from '@jarvis/memory';
import {
  createBriefingTools,
  createCalendarTools,
  createCareerTools,
  createNotesTools,
  createQuizTools,
  createSkillTools,
  createSummaryTools,
  createTasksTools,
} from '@jarvis/tools';
import { Module } from '@nestjs/common';
import { BriefingModule } from '../briefing/briefing.module';
import { BriefingService } from '../briefing/briefing.service';
import { CareerModule } from '../career/career.module';
import { DocumentsModule } from '../documents/documents.module';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';

@Module({
  imports: [DocumentsModule, QuizzesModule, BriefingModule, CareerModule],
  controllers: [AgentController],
  exports: [AgentService],
  providers: [
    AgentService,
    {
      provide: CoreAgentService,
      inject: [
        AIService,
        ObsidianService,
        EmbeddingsService,
        VectorStoreService,
        QuizStoreService,
        CalendarService,
        TasksService,
        BriefingService,
        CareerService,
      ],
      useFactory: (
        ai: AIService,
        obsidian: ObsidianService,
        embeddings: EmbeddingsService,
        vectorStore: VectorStoreService,
        quizStore: QuizStoreService,
        calendar: CalendarService,
        tasks: TasksService,
        briefing: BriefingService,
        career: CareerService,
      ) =>
        new CoreAgentService({
          ai,
          tools: [
            ...createNotesTools({ obsidian, embeddings, vectorStore }),
            ...createSummaryTools({ obsidian }),
            ...createQuizTools({ quizStore }),
            ...createSkillTools(),
            ...createCalendarTools({ calendar }),
            ...createTasksTools({ tasks }),
            ...createBriefingTools({
              getBriefing: (date) => briefing.getOrCreate(date),
            }),
            ...createCareerTools({ career }),
          ],
          systemPrompt: (persona) =>
            agentSystemPrompt() + personaPrompt(persona),
          maxIterations: 10,
        }),
    },
  ],
})
export class AgentModule {}
