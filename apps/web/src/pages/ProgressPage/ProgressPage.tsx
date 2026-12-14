import { useProgress } from '@/api';
import { AccuracyBar, Button, Loader, PageHeader, Panel } from '@/components';
import {
  AppRoutes,
  formatDate,
  formatPercent,
  noteTitle,
  quizPath,
} from '@/helpers';
import {
  MASTERY_THRESHOLD,
  type NoteProgressDto,
  type QuizProgressDto,
} from '@jarvis/dto';
import { ListChecks, RotateCcw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './ProgressPage.module.scss';

const MASTERY = formatPercent(MASTERY_THRESHOLD);

interface NoteRowProps {
  note: NoteProgressDto;
  onRetake?: (quizId: string) => void;
}

const NoteRow = ({ note, onRetake }: NoteRowProps) => (
  <li className={styles.note}>
    <div className={styles.noteHeader}>
      <span className={styles.noteInfo}>
        <span className={styles.noteTitle}>{noteTitle(note.path)}</span>
        <span className={styles.meta}>
          {note.correct}/{note.total} correct · {note.quizCount}{' '}
          {note.quizCount === 1 ? 'quiz' : 'quizzes'}
        </span>
      </span>
      <span className={styles.percent}>{formatPercent(note.accuracy)}</span>
      {onRetake && (
        <Button
          variant="ghost"
          icon={<RotateCcw size={16} />}
          onClick={() => onRetake(note.retakeQuizId)}
          aria-label={`Retake a quiz about ${noteTitle(note.path)}`}
        >
          Retake
        </Button>
      )}
    </div>
    <AccuracyBar accuracy={note.accuracy} />
  </li>
);

const Improvement = ({ value }: { value: number | null }) => {
  if (!value) return null;

  return (
    <span className={value > 0 ? styles.up : styles.down}>
      {value > 0 ? `+${value}` : value} since last time
    </span>
  );
};

const QuizRow = ({ quiz }: { quiz: QuizProgressDto }) => (
  <li>
    <Link to={quizPath(quiz.quizId)} className={styles.quiz}>
      <ListChecks size={20} className={styles.icon} aria-hidden />
      <span className={styles.noteInfo}>
        <span className={styles.noteTitle}>{quiz.title}</span>
        <span className={styles.meta}>
          {noteTitle(quiz.notePath)} · {quiz.attemptCount}{' '}
          {quiz.attemptCount === 1 ? 'attempt' : 'attempts'} ·{' '}
          {formatDate(quiz.lastAttemptAt)}
        </span>
      </span>
      <span className={styles.scores}>
        <span>
          Last {quiz.lastScore}/{quiz.total} · Best {quiz.bestScore}/{quiz.total}
        </span>
        <Improvement value={quiz.improvement} />
      </span>
    </Link>
  </li>
);

export const ProgressPage = () => {
  const navigate = useNavigate();
  const { data: progress, isPending, isError } = useProgress();

  const header = (
    <PageHeader
      title="Progress"
      subtitle={`Accuracy uses your latest attempt at each quiz, so retaking a quiz updates it. A note is mastered at ${MASTERY}.`}
    />
  );

  if (isPending) {
    return (
      <div className={styles.page}>
        {header}
        <Loader label="Loading progress..." />
      </div>
    );
  }

  if (isError || progress.overview.attemptCount === 0) {
    return (
      <div className={styles.page}>
        {header}
        <Panel title={isError ? 'Unavailable' : 'No progress yet'}>
          <p className={styles.muted}>
            {isError
              ? 'Progress could not be loaded.'
              : 'Solve a quiz and your accuracy per note shows up here.'}
          </p>
          {!isError && (
            <div>
              <Button
                icon={<ListChecks size={16} />}
                onClick={() => navigate(AppRoutes.quizzes)}
              >
                Go to quizzes
              </Button>
            </div>
          )}
        </Panel>
      </div>
    );
  }

  const { overview, notes, weakestNotes, quizzes } = progress;
  const retake = (quizId: string) => navigate(quizPath(quizId));

  return (
    <div className={styles.page}>
      {header}

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statValue}>
            {formatPercent(overview.accuracy ?? 0)}
          </span>
          <span className={styles.statLabel}>
            Accuracy · {overview.correct}/{overview.total}
          </span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{overview.quizCount}</span>
          <span className={styles.statLabel}>Quizzes solved</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statValue}>{overview.attemptCount}</span>
          <span className={styles.statLabel}>Attempts</span>
        </div>
      </div>

      <Panel title="Weakest notes">
        {weakestNotes.length ? (
          <ul className={styles.list}>
            {weakestNotes.map((note) => (
              <NoteRow key={note.path} note={note} onRetake={retake} />
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>
            Every note is at {MASTERY} or above. Ask Jarvis for a quiz on a new
            note to keep going.
          </p>
        )}
      </Panel>

      {notes.length > 0 && (
        <Panel title="Accuracy by note">
          <ul className={styles.list}>
            {notes.map((note) => (
              <NoteRow key={note.path} note={note} />
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Quiz history">
        <ul className={styles.list}>
          {quizzes.map((quiz) => (
            <QuizRow key={quiz.quizId} quiz={quiz} />
          ))}
        </ul>
      </Panel>
    </div>
  );
};
