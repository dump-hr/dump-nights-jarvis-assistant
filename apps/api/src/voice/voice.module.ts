import { AppConfig } from '@jarvis/config';
import { SpeechToTextService, TextToSpeechService } from '@jarvis/voice';
import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module';
import { VoiceController } from './voice.controller';
import { VoiceService } from './voice.service';

@Module({
  imports: [AgentModule],
  controllers: [VoiceController],
  providers: [
    VoiceService,
    {
      provide: SpeechToTextService,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        new SpeechToTextService({
          apiKey: config.gemini.apiKey,
          model: config.voice.sttModel,
          languages: config.voice.languages,
        }),
    },
    {
      provide: TextToSpeechService,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        new TextToSpeechService({
          apiKey: config.gemini.apiKey,
          model: config.voice.ttsModel,
          voice: config.voice.ttsVoice,
        }),
    },
  ],
})
export class VoiceModule {}
