import type { UpdateTaskDto } from '@jarvis/dto';
import { IsBoolean } from 'class-validator';

export class UpdateTaskBody implements UpdateTaskDto {
  @IsBoolean()
  completed: boolean;
}
