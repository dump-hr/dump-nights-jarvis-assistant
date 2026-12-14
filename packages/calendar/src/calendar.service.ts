import { type Auth, type calendar_v3, google } from 'googleapis';
import { taskLinkId } from './tasks.service';

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  description?: string;
}

export interface NewCalendarEvent {
  title: string;
  start: Date;
  end: Date;
  description?: string;
  location?: string;
}

export interface TaskSlot {
  taskLinkId: string;
  start: string;
  end: string;
}

export interface Agenda {
  events: CalendarEvent[];
  taskSlots: TaskSlot[];
}

export interface FreeSlot {
  start: string;
  end: string;
}

const TIME_ZONE = 'Europe/Zagreb';

function toLocalIso(date: Date): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'longOffset',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );

  const offset = parts.timeZoneName.replace('GMT', '') || '+00:00';

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${offset}`;
}

function toCalendarEvent(event: calendar_v3.Schema$Event): CalendarEvent {
  return {
    id: event.id ?? '',
    title: event.summary ?? '',
    start: event.start?.dateTime ?? '',
    end: event.end?.dateTime ?? '',
    location: event.location ?? undefined,
    description: event.description ?? undefined,
  };
}

export class CalendarService {
  private readonly calendar: calendar_v3.Calendar;

  constructor(auth: Auth.OAuth2Client) {
    this.calendar = google.calendar({ version: 'v3', auth });
  }

  async listEvents(from: Date, to: Date): Promise<CalendarEvent[]> {
    return (await this.listAgenda(from, to)).events;
  }

  async listAgenda(from: Date, to: Date): Promise<Agenda> {
    try {
      const { data } = await this.calendar.events.list({
        calendarId: 'primary',
        timeMin: from.toISOString(),
        timeMax: to.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const items = data.items ?? [];

      return {
        events: items
          .filter((event) => !taskLinkId(event.description))
          .map(toCalendarEvent),
        taskSlots: items.flatMap((event) => {
          const linkId = taskLinkId(event.description);
          return linkId && event.start?.dateTime
            ? [
                {
                  taskLinkId: linkId,
                  start: event.start.dateTime,
                  end: event.end?.dateTime ?? '',
                },
              ]
            : [];
        }),
      };
    } catch (error) {
      throw new Error('Failed to list calendar events', { cause: error });
    }
  }

  async createEvent(event: NewCalendarEvent): Promise<CalendarEvent> {
    try {
      const { data } = await this.calendar.events.insert({
        calendarId: 'primary',
        requestBody: {
          summary: event.title,
          description: event.description,
          location: event.location,
          start: {
            dateTime: event.start.toISOString(),
            timeZone: TIME_ZONE,
          },
          end: {
            dateTime: event.end.toISOString(),
            timeZone: TIME_ZONE,
          },
        },
      });

      return toCalendarEvent(data);
    } catch (error) {
      throw new Error('Failed to create calendar event', { cause: error });
    }
  }

  async findFreeSlots(
    from: Date,
    to: Date,
    durationMinutes = 60,
  ): Promise<FreeSlot[]> {
    if (from >= to) {
      throw new Error('Start date must be before end date.');
    }

    if (durationMinutes <= 0) {
      throw new Error('Duration must be greater than zero.');
    }

    try {
      const { data } = await this.calendar.freebusy.query({
        requestBody: {
          timeMin: from.toISOString(),
          timeMax: to.toISOString(),
          timeZone: TIME_ZONE,
          items: [{ id: 'primary' }],
        },
      });

      const busy = (data.calendars?.primary?.busy ?? [])
        .map(({ start, end }) => ({
          start: new Date(start!),
          end: new Date(end!),
        }))
        .sort((a, b) => a.start.getTime() - b.start.getTime());

      const slots: FreeSlot[] = [];
      const duration = durationMinutes * 60_000;

      let cursor = from.getTime();

      for (const event of busy) {
        const busyStart = event.start.getTime();
        const busyEnd = event.end.getTime();

        if (busyStart - cursor >= duration) {
          slots.push({
            start: toLocalIso(new Date(cursor)),
            end: toLocalIso(new Date(busyStart)),
          });
        }

        cursor = Math.max(cursor, busyEnd);
      }

      if (to.getTime() - cursor >= duration) {
        slots.push({
          start: toLocalIso(new Date(cursor)),
          end: toLocalIso(to),
        });
      }

      return slots;
    } catch (error) {
      throw new Error('Failed to find free slots', { cause: error });
    }
  }
}
