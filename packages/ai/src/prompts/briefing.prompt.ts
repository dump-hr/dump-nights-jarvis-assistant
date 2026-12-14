export interface BriefingQuizResult {
  quizTitle: string;
  correct: number;
  total: number;
  takenAt: string;
}

export interface BriefingEvent {
  title: string;
  time: string;
  location?: string;
}

export interface BriefingTask {
  title: string;
  time?: string;
  overdueSince?: string;
}

export interface BriefingData {
  date: string;
  events: BriefingEvent[];
  tasks: BriefingTask[];
  dailyNote: string | null;
  quizResults: BriefingQuizResult[];
  unavailable: string[];
}

export function briefingPrompt({
  date,
  events,
  tasks,
  dailyNote,
  quizResults,
  unavailable,
}: BriefingData): string {
  const sections: string[] = [];

  if (events.length) {
    const lines = events.map(
      ({ title, time, location }) =>
        `- ${time} ${title}${location ? ` (${location})` : ''}`,
    );
    sections.push(`## Calendar\n${lines.join('\n')}`);
  }

  if (tasks.length) {
    const lines = tasks.map(
      ({ title, time, overdueSince }) =>
        `- ${time ? `${time} ` : ''}${title}${overdueSince ? ` (overdue, was due ${overdueSince})` : ''}`,
    );
    sections.push(`## Tasks\n${lines.join('\n')}`);
  }

  if (dailyNote?.trim()) {
    sections.push(`## Daily note\n${dailyNote.trim()}`);
  }

  if (quizResults.length) {
    const lines = quizResults.map(
      ({ quizTitle, correct, total, takenAt }) =>
        `- ${takenAt}: "${quizTitle}" – ${correct}/${total} correct`,
    );
    sections.push(
      `## Recent quizzes\nLatest attempt of each quiz, weakest result first.\n${lines.join('\n')}`,
    );
  }

  if (unavailable.length) {
    const lines = unavailable.map((source) => `- ${source}`);
    sections.push(`## Unavailable sources\n${lines.join('\n')}`);
  }

  const data = sections.length
    ? sections.join('\n\n')
    : 'No data is available for today.';

  const hasQuizzes = quizResults.length > 0;
  const hasSchedule = events.length > 0 || tasks.length > 0;
  const hasDailyNote = Boolean(dailyNote?.trim());
  const rules = [
    ...(hasSchedule
      ? [
          'Focus has two to four bullet points, each one short, simple sentence. The first bullet always has the form: First up is "X" at HH:MM. For X, take the item from the Calendar or Tasks section that starts earliest today and has a time, and write its exact title and time. If no item has a time but there are tasks, write only: First up is "X". Do not judge what is most important.',
          `The other bullets say which tasks are overdue, whether events and tasks overlap or there is time between them${hasDailyNote ? ', and anything important from the daily note' : ''}. Give the time of any item you mention if it has one, and never invent a time for a task without one.`,
        ]
      : [
          'There are no events or tasks for today. Focus has one short bullet saying that nothing is scheduled. Do not write a "First up" bullet and do not invent any event, task or time.',
        ]),
    ...(unavailable.length
      ? [
          'Make no claims about the sources listed under Unavailable sources; in one Focus bullet, say briefly that they cannot be checked right now.',
        ]
      : []),
    'If there is no data at all for today, write one sentence saying the day is free.',
    ...(hasQuizzes
      ? [
          'In the Learning section, point out the quizzes with the weakest results and suggest what to review.',
        ]
      : []),
    'Keep the whole briefing short, at most 8 lines. Do not add an introduction or a conclusion.',
  ];

  return `Write a short morning briefing for ${date} in English, in Markdown.

Use only the data below and do not make anything up. The user already sees the schedule and the task list separately, so do not copy them item by item. ${
    hasQuizzes
      ? 'The briefing has at most these sections, in this order:\n## Focus\n## Learning'
      : 'The briefing has only this section:\n## Focus'
  }

${rules.join('\n')}

Data:

${data}`;
}
