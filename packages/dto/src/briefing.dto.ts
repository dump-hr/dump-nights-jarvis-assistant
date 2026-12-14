export interface BriefingEventDto {
  id: string;
  title: string;
  start?: string;
  end?: string;
  location?: string;
}

export interface BriefingTaskDto {
  id: string;
  listId: string;
  title: string;
  due?: string;
  start?: string;
  end?: string;
  overdue: boolean;
  completed: boolean;
}

export interface BriefingDto {
  date: string;
  summary: string | null;
  summaryError?: string;
  events: BriefingEventDto[] | null;
  tasks: BriefingTaskDto[] | null;
}

export interface UpdateTaskDto {
  completed: boolean;
}
