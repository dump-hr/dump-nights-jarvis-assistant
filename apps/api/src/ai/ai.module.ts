import { AIService } from '@jarvis/ai';
import { AppConfig } from '@jarvis/config';
import { Global, Logger, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ModelsController } from './models.controller';
import { ProviderUnavailableFilter } from './provider-unavailable.filter';

@Global()
@Module({
  controllers: [ModelsController],
  providers: [
    {
      provide: AIService,
      inject: [AppConfig],
      useFactory: (config: AppConfig) => {
        if (!config.anthropic) {
          new Logger('AIService').log(
            'ANTHROPIC_API_KEY is not set. Only Gemini models are available.',
          );
        }
        return new AIService({
          gemini: config.gemini,
          anthropic: config.anthropic,
        });
      },
    },
    { provide: APP_FILTER, useClass: ProviderUnavailableFilter },
  ],
  exports: [AIService],
})
export class AIModule {}
