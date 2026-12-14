import { AIService } from '@jarvis/ai';
import { ModelsResponseDto } from '@jarvis/dto';
import { Controller, Get } from '@nestjs/common';

@Controller('models')
export class ModelsController {
  constructor(private readonly ai: AIService) {}

  @Get()
  list(): ModelsResponseDto {
    return this.ai.listModels();
  }
}
