import type { TasksService } from '@jarvis/calendar';
import type { Tool } from './tool';

export interface TasksToolsDeps {
  tasks: TasksService;
}

export function createTasksTools({ tasks }: TasksToolsDeps): Tool[] {
  const listTasks: Tool = {
    definition: {
      name: 'list_tasks',
      description:
        "Lists the user's open (not completed) tasks from Google Tasks, the tasks shown in Google Calendar, ordered by due date. Without dates it returns all open tasks, including those without a due date.",
      parameters: {
        type: 'object',
        properties: {
          dueFrom: {
            type: 'string',
            description:
              'Only tasks due on or after this date, in YYYY-MM-DD format.',
          },
          dueTo: {
            type: 'string',
            description:
              'Only tasks due on or before this date, in YYYY-MM-DD format.',
          },
        },
        required: [],
      },
    },
    execute: ({ dueFrom, dueTo }: { dueFrom?: string; dueTo?: string }) =>
      tasks.listTasks({ dueFrom, dueTo }),
  };

  const addTask: Tool = {
    definition: {
      name: 'add_task',
      description:
        "Adds a task to the user's default list in Google Tasks, so it also shows in Google Calendar. Call it only when the user asked for a task or a to-do, not for an event with a start and end time.",
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'What has to be done.' },
          due: {
            type: 'string',
            description:
              'Optional due date in YYYY-MM-DD format. Google Tasks keeps only the date, not the time.',
          },
          notes: {
            type: 'string',
            description: 'Optional notes for the task.',
          },
        },
        required: ['title'],
      },
    },
    execute: ({
      title,
      due,
      notes,
    }: {
      title: string;
      due?: string;
      notes?: string;
    }) => tasks.createTask({ title, due, notes }),
  };

  const completeTask: Tool = {
    definition: {
      name: 'complete_task',
      description:
        'Marks a task from list_tasks as done, or as not done again. Use the id and listId that list_tasks returned for that task.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'The id of the task.' },
          listId: {
            type: 'string',
            description: 'The listId of the task.',
          },
          completed: {
            type: 'boolean',
            description: 'false marks the task as not done again. Default true.',
          },
        },
        required: ['id', 'listId'],
      },
    },
    execute: ({
      id,
      listId,
      completed = true,
    }: {
      id: string;
      listId: string;
      completed?: boolean;
    }) => tasks.setCompleted(listId, id, completed),
  };

  return [listTasks, addTask, completeTask];
}
