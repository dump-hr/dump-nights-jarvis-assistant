import { type Task, TasksService } from '@jarvis/calendar';
import {
  Body,
  Controller,
  Logger,
  Param,
  Patch,
  ServiceUnavailableException,
} from '@nestjs/common';
import { UpdateTaskBody } from './dto/update-task.dto';

@Controller('tasks')
export class TasksController {
  private readonly logger = new Logger(TasksController.name);

  constructor(private readonly tasks: TasksService) {}

  @Patch(':listId/:taskId')
  async update(
    @Param('listId') listId: string,
    @Param('taskId') taskId: string,
    @Body() { completed }: UpdateTaskBody,
  ): Promise<Task> {
    try {
      return await this.tasks.setCompleted(listId, taskId, completed);
    } catch (error) {
      this.logger.error('Updating task failed', error);
      throw new ServiceUnavailableException(
        'Google Tasks could not be updated. Check the Google connection and try again.',
      );
    }
  }
}
