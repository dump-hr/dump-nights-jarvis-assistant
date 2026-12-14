import { useBriefing, useToggleTask } from '@/api';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { toErrorMessage } from '@/helpers';
import type { BriefingEventDto, BriefingTaskDto } from '@jarvis/dto';
import {
  Circle,
  CircleCheck,
  LoaderCircle,
  MapPin,
  RotateCw,
} from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './Briefing.module.scss';

const dayFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDayFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
});

const formatDay = (date: string) =>
  dayFormatter.format(new Date(`${date}T12:00:00`));

const formatShortDay = (date: string) =>
  shortDayFormatter.format(new Date(`${date}T12:00:00`));

const formatTime = (iso: string) => timeFormatter.format(new Date(iso));

const formatTimeRange = (start: string, end: string) =>
  `${formatTime(start)} – ${formatTime(end)}`;

const renderInline = (text: string) =>
  text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, index) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={index}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    );

const renderMarkdown = (markdown: string) => {
  const blocks: ReactNode[] = [];
  let items: string[] = [];

  const flushList = () => {
    if (!items.length) return;
    blocks.push(
      <ul key={blocks.length} className={styles.list}>
        {items.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    items = [];
  };

  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim();
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const heading = /^#{1,6}\s+(.*)$/.exec(line);

    if (bullet) {
      items.push(bullet[1]);
      continue;
    }

    flushList();

    if (heading) {
      blocks.push(
        <h4 key={blocks.length} className={styles.heading}>
          {heading[1]}
        </h4>,
      );
    } else if (line) {
      blocks.push(
        <p key={blocks.length} className={styles.paragraph}>
          {renderInline(line)}
        </p>,
      );
    }
  }

  flushList();
  return blocks;
};

const Schedule = ({ events }: { events: BriefingEventDto[] | null }) => {
  if (!events) {
    return (
      <p className={styles.error}>
        Google Calendar could not be loaded. Check the Google connection.
      </p>
    );
  }

  if (!events.length) {
    return <p className={styles.empty}>Nothing in your calendar today.</p>;
  }

  return (
    <ul className={styles.items}>
      {events.map((event) => (
        <li key={event.id} className={styles.event}>
          <span className={styles.time}>
            {event.start && event.end
              ? formatTimeRange(event.start, event.end)
              : 'All day'}
          </span>
          <div className={styles.details}>
            <span className={styles.itemTitle}>
              {event.title || '(No title)'}
            </span>
            {event.location && (
              <span className={styles.meta}>
                <MapPin size={14} />
                {event.location}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

const TaskItem = ({ task, date }: { task: BriefingTaskDto; date: string }) => {
  const toggle = useToggleTask();
  const Icon = task.completed ? CircleCheck : Circle;

  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        className={`${styles.task} ${task.completed ? styles.done : ''}`}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate({ ...task, completed: !task.completed })}
      >
        <Icon size={20} className={styles.check} />
        <div className={styles.details}>
          <span className={styles.itemTitle}>
            {task.title || '(No title)'}
          </span>
          {task.overdue && task.due ? (
            <span className={`${styles.meta} ${styles.overdue}`}>
              Overdue since {formatShortDay(task.due)}
            </span>
          ) : task.start ? (
            <span className={`${styles.meta} ${styles.taskTime}`}>
              {task.end
                ? formatTimeRange(task.start, task.end)
                : formatTime(task.start)}
            </span>
          ) : (
            task.due === date && <span className={styles.meta}>Due today</span>
          )}
        </div>
      </button>
    </li>
  );
};

const Tasks = ({
  tasks,
  date,
}: {
  tasks: BriefingTaskDto[] | null;
  date: string;
}) => {
  if (!tasks) {
    return (
      <p className={styles.error}>
        Google Tasks could not be loaded.{' '}
        <a href="/api/google/auth" target="_blank" rel="noreferrer">
          Sign in to Google
        </a>{' '}
        again, allow access to Tasks and put the new refresh token in .env.
      </p>
    );
  }

  if (!tasks.length) {
    return <p className={styles.empty}>No tasks due today.</p>;
  }

  return (
    <ul className={styles.items}>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} date={date} />
      ))}
    </ul>
  );
};

export const Briefing = () => {
  const { data, isPending, error, refetch, isFetching } = useBriefing();

  if (isPending) {
    return (
      <Panel title="Today">
        <div className={styles.status}>
          <LoaderCircle size={20} className={styles.spinner} />
          <span>Preparing your briefing…</span>
        </div>
      </Panel>
    );
  }

  if (error) {
    return (
      <Panel title="Today">
        <div className={styles.failure}>
          <p className={styles.error}>{toErrorMessage(error)}</p>
          <Button
            variant="ghost"
            icon={<RotateCw size={18} />}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <div className={styles.briefing}>
      <p className={styles.date}>{formatDay(data.date)}</p>

      <div className={styles.columns}>
        <Panel title="Schedule">
          <Schedule events={data.events} />
        </Panel>
        <Panel title="Tasks">
          <Tasks tasks={data.tasks} date={data.date} />
        </Panel>
      </div>

      <Panel
        title="Jarvis summary"
        actions={
          <Button
            variant="ghost"
            icon={<RotateCw size={18} />}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
        }
      >
        {data.summary ? (
          <div className={styles.content}>{renderMarkdown(data.summary)}</div>
        ) : (
          <p className={styles.error}>{data.summaryError}</p>
        )}
      </Panel>
    </div>
  );
};
