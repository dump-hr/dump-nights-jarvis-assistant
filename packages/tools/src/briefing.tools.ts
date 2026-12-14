import type { Tool } from './tool';

export interface BriefingToolsDeps {
  getBriefing(date?: string): Promise<string>;
}

export function createBriefingTools({ getBriefing }: BriefingToolsDeps): Tool[] {
  const getDailyBriefing: Tool = {
    definition: {
      name: 'get_daily_briefing',
      description:
        'Get the daily briefing (schedule, to-dos, learning) for a day. Use it when the user asks what is on today or on a given date. The briefing is generated if it does not exist yet.',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: 'Date in YYYY-MM-DD format (default today)',
          },
        },
        required: [],
      },
    },
    execute: ({ date }: { date?: string }) => getBriefing(date),
  };

  return [getDailyBriefing];
}
