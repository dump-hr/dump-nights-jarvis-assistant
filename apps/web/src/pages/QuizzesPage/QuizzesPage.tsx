import { useQuizzes } from '@/api';
import { Button, Loader, PageHeader, Panel, QuizStatus } from '@/components';
import { AppRoutes, formatDate, noteTitle, quizPath } from '@/helpers';
import type { QuizSummaryDto } from '@jarvis/dto';
import { ChevronRight, ListChecks, MessageSquare } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './QuizzesPage.module.scss';

const QuizRow = ({ quiz }: { quiz: QuizSummaryDto }) => (
  <li>
    <Link to={quizPath(quiz.id)} className={styles.row}>
      <ListChecks size={20} className={styles.icon} aria-hidden />
      <span className={styles.info}>
        <span className={styles.title}>{quiz.title}</span>
        <span className={styles.meta}>
          {noteTitle(quiz.notePath)} · {quiz.questionCount} questions ·{' '}
          {quiz.attemptCount
            ? `${quiz.attemptCount} ${quiz.attemptCount === 1 ? 'attempt' : 'attempts'}`
            : formatDate(quiz.createdAt)}
        </span>
      </span>
      <QuizStatus quiz={quiz} />
      <ChevronRight size={18} className={styles.chevron} aria-hidden />
    </Link>
  </li>
);

export const QuizzesPage = () => {
  const navigate = useNavigate();
  const { data: quizzes = [], isPending, isError } = useQuizzes();

  const fresh = quizzes.filter((quiz) => quiz.attemptCount === 0);
  const solved = quizzes.filter((quiz) => quiz.attemptCount > 0);

  const body = () => {
    if (isPending) return <Loader label="Loading quizzes..." />;
    if (isError) return <p className={styles.empty}>Quizzes could not be loaded.</p>;

    if (quizzes.length === 0) {
      return (
        <Panel title="No quizzes yet">
          <p className={styles.empty}>
            Ask Jarvis something like "make a quiz about my JavaScript note".
            It will show up here, ready to solve.
          </p>
          <div>
            <Button
              icon={<MessageSquare size={16} />}
              onClick={() => navigate(AppRoutes.home)}
            >
              Talk to Jarvis
            </Button>
          </div>
        </Panel>
      );
    }

    return (
      <>
        {fresh.length > 0 && (
          <Panel title={`New · ${fresh.length}`}>
            <ul className={styles.list}>
              {fresh.map((quiz) => (
                <QuizRow key={quiz.id} quiz={quiz} />
              ))}
            </ul>
          </Panel>
        )}

        {solved.length > 0 && (
          <Panel title="Solved">
            <ul className={styles.list}>
              {solved.map((quiz) => (
                <QuizRow key={quiz.id} quiz={quiz} />
              ))}
            </ul>
          </Panel>
        )}
      </>
    );
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Quizzes"
        subtitle={
          <>
            Quizzes Jarvis made from your notes. Solved ones count toward your{' '}
            <Link to={AppRoutes.progress}>progress</Link>.
          </>
        }
      />
      {body()}
    </div>
  );
};
