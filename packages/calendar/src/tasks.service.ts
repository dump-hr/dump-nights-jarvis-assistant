import { type Auth, google, type tasks_v1 } from 'googleapis';

export interface Task {
  id: string;
  title: string;
  due?: string;
  notes?: string;
  list: string;
  listId: string;
  linkId?: string;
  completed: boolean;
}

export interface NewTask {
  title: string;
  due?: string;
  notes?: string;
}

export interface TaskQuery {
  dueFrom?: string;
  dueTo?: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_LIST_ID = '@default';

export function taskLinkId(text?: string | null): string | undefined {
  return /tasks\.google\.com\/task\/(\w+)/.exec(text ?? '')?.[1];
}

function toUtcMidnight(date: string): string {
  return `${date}T00:00:00.000Z`;
}

function nextDay(date: string): string {
  const next = new Date(toUtcMidnight(date));
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString();
}

function assertDate(date: string, name: string): void {
  if (!DATE_PATTERN.test(date) || Number.isNaN(Date.parse(date))) {
    throw new Error(`Invalid ${name} "${date}", expected YYYY-MM-DD.`);
  }
}

export class TasksService {
  private readonly tasks: tasks_v1.Tasks;

  constructor(auth: Auth.OAuth2Client) {
    this.tasks = google.tasks({ version: 'v1', auth });
  }

  async listTasks({ dueFrom, dueTo }: TaskQuery = {}): Promise<Task[]> {
    if (dueFrom) assertDate(dueFrom, 'dueFrom');
    if (dueTo) assertDate(dueTo, 'dueTo');

    try {
      const { data: lists } = await this.tasks.tasklists.list({
        maxResults: 100,
      });

      const perList = await Promise.all(
        (lists.items ?? []).map(async (list) => {
          const { data } = await this.tasks.tasks.list({
            tasklist: list.id!,
            showCompleted: false,
            showHidden: false,
            maxResults: 100,
            dueMin: dueFrom ? toUtcMidnight(dueFrom) : undefined,
            dueMax: dueTo ? nextDay(dueTo) : undefined,
          });

          return (data.items ?? []).map((task) => this.toTask(task, list));
        }),
      );

      return perList
        .flat()
        .filter((task) => !dueTo || !task.due || task.due <= dueTo)
        .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
    } catch (error) {
      throw new Error('Failed to list tasks', { cause: error });
    }
  }

  async createTask(task: NewTask): Promise<Task> {
    if (task.due) assertDate(task.due, 'due');

    try {
      const { data } = await this.tasks.tasks.insert({
        tasklist: DEFAULT_LIST_ID,
        requestBody: {
          title: task.title,
          notes: task.notes,
          due: task.due ? toUtcMidnight(task.due) : undefined,
        },
      });

      return this.toTask(data, { id: DEFAULT_LIST_ID });
    } catch (error) {
      throw new Error('Failed to create task', { cause: error });
    }
  }

  async setCompleted(
    listId: string,
    taskId: string,
    completed: boolean,
  ): Promise<Task> {
    try {
      const { data } = await this.tasks.tasks.patch({
        tasklist: listId,
        task: taskId,
        requestBody: completed
          ? { status: 'completed' }
          : { status: 'needsAction', completed: null },
      });

      return this.toTask(data, { id: listId });
    } catch (error) {
      throw new Error('Failed to update task', { cause: error });
    }
  }

  private toTask(
    task: tasks_v1.Schema$Task,
    list: tasks_v1.Schema$TaskList,
  ): Task {
    return {
      id: task.id ?? '',
      title: task.title ?? '',
      due: task.due?.slice(0, 10),
      notes: task.notes || undefined,
      list: list.title ?? '',
      listId: list.id ?? '',
      linkId: taskLinkId(task.webViewLink),
      completed: task.status === 'completed',
    };
  }
}
