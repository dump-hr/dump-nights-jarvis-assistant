import type { CalendarService } from '@jarvis/calendar';
import type { Tool } from './tool';

export interface CalendarToolsDeps {
  calendar: CalendarService;
}

function parseRange(from: string, to: string): { start: Date; end: Date } {
  const start = new Date(from);
  const end = new Date(to);

  if (Number.isNaN(start.getTime())) {
    throw new TypeError('Invalid start date. Use ISO 8601 format.');
  }

  if (Number.isNaN(end.getTime())) {
    throw new TypeError('Invalid end date. Use ISO 8601 format.');
  }

  if (start >= end) {
    throw new Error('Start date must be before end date.');
  }

  return { start, end };
}

export function createCalendarTools({ calendar }: CalendarToolsDeps): Tool[] {
  const listEvents: Tool = {
    definition: {
      name: 'list_events',
      description:
        "Lists the events in the user's calendar between two moments, ordered by start time. Each event has its title, start, end, and, when set, its location and description.",
      parameters: {
        type: 'object',
        properties: {
          from: {
            type: 'string',
            description:
              'Start of the range as an ISO 8601 date-time with timezone offset, e.g. 2026-12-06T00:00:00+01:00',
          },
          to: {
            type: 'string',
            description:
              'End of the range as an ISO 8601 date-time with timezone offset, e.g. 2026-12-06T23:59:59+01:00',
          },
        },
        required: ['from', 'to'],
      },
    },
    async execute({ from, to }: { from: string; to: string }) {
      const { start, end } = parseRange(from, to);
      return calendar.listEvents(start, end);
    },
  };

  const findFreeSlots: Tool = {
    definition: {
      name: 'find_free_slots',
      description:
        "Finds free time slots in the user's calendar. Each slot is a free window; an event of the requested duration can start anywhere inside it.",
      parameters: {
        type: 'object',
        properties: {
          from: {
            type: 'string',
            description:
              'Start of the search range as an ISO 8601 date-time with timezone offset, e.g. 2026-12-07T00:00:00+01:00',
          },
          to: {
            type: 'string',
            description:
              'End of the search range as an ISO 8601 date-time with timezone offset, e.g. 2026-12-11T23:59:59+01:00',
          },
          durationMinutes: {
            type: 'number',
            description: 'Minimum length of the free slot in minutes.',
          },
        },
        required: ['from', 'to', 'durationMinutes'],
      },
    },
    async execute({
      from,
      to,
      durationMinutes,
    }: {
      from: string;
      to: string;
      durationMinutes: number;
    }) {
      const { start, end } = parseRange(from, to);
      return calendar.findFreeSlots(start, end, durationMinutes);
    },
  };

  const addEvent: Tool = {
    definition: {
      name: 'add_event',
      description:
        "Adds a new event to the user's calendar. Call it only if the user explicitly stated the title, the start time and the length of the event in their message. If any of these is missing, do not call this tool: ask the user for it, or propose the missing details and wait for their confirmation in the next message.",
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Title of the event.' },
          start: {
            type: 'string',
            description:
              'Start of the event as an ISO 8601 date-time with timezone offset, e.g. 2026-12-06T10:00:00+01:00',
          },
          end: {
            type: 'string',
            description:
              'End of the event as an ISO 8601 date-time with timezone offset, e.g. 2026-12-06T11:00:00+01:00',
          },
          description: {
            type: 'string',
            description: 'Optional description or notes for the event.',
          },
          location: {
            type: 'string',
            description: 'Optional location of the event.',
          },
          ignoreConflicts: {
            type: 'boolean',
            description:
              'Set to true only after the user has confirmed that the event may overlap with existing events.',
          },
        },
        required: ['title', 'start', 'end'],
      },
    },
    async execute({
      title,
      start,
      end,
      description,
      location,
      ignoreConflicts,
    }: {
      title: string;
      start: string;
      end: string;
      description?: string;
      location?: string;
      ignoreConflicts?: boolean;
    }) {
      const range = parseRange(start, end);

      if (range.start < new Date()) {
        throw new Error('Cannot add an event in the past.');
      }

      if (!ignoreConflicts) {
        const freeSlots = await calendar.findFreeSlots(
          range.start,
          range.end,
          (range.end.getTime() - range.start.getTime()) / 60_000,
        );

        if (freeSlots.length === 0) {
          throw new Error('The event overlaps with an existing event.');
        }
      }

      return calendar.createEvent({
        title,
        start: range.start,
        end: range.end,
        description,
        location,
      });
    },
  };

  return [listEvents, findFreeSlots, addEvent];
}
