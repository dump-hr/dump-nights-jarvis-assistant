import { ProgressDto } from '@jarvis/dto';
import { Controller, Get } from '@nestjs/common';
import { ProgressService } from './progress.service';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  getProgress(): Promise<ProgressDto> {
    return this.progressService.getProgress();
  }
}
