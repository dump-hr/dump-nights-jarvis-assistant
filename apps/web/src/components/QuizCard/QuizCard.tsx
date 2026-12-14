import { useQuizzes } from '@/api';
import { QuizStatus } from '@/components/QuizStatus';
import { noteTitle, quizPath } from '@/helpers';
import { ArrowRight, ListChecks, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './QuizCard.module.scss';

interface QuizCardProps {
  quizId: string;
}

export const QuizCard = ({ quizId }: QuizCardProps) => {
  const { data: quizzes, isPending, isFetching, isError } = useQuizzes();
  const quiz = quizzes?.find((item) => item.id === quizId);

  if (!quiz && (isPending || isFetching)) {
    return (
      <div className={`${styles.card} ${styles.muted}`} role="status">
        <LoaderCircle size={20} className={styles.spinner} aria-hidden />
        Loading quiz...
      </div>
    );
  }

  if (!quiz) {
    return isError ? (
      <Link to={quizPath(quizId)} className={styles.card}>
        <ListChecks size={22} className={styles.icon} aria-hidden />
        <span className={styles.title}>Open quiz</span>
        <ArrowRight size={18} className={styles.arrow} aria-hidden />
      </Link>
    ) : (
      <div className={`${styles.card} ${styles.muted}`}>
        This quiz is no longer available.
      </div>
    );
  }

  return (
    <Link to={quizPath(quiz.id)} className={styles.card}>
      <ListChecks size={22} className={styles.icon} aria-hidden />
      <span className={styles.info}>
        <span className={styles.eyebrow}>
          Quiz · {quiz.questionCount} questions
        </span>
        <span className={styles.title}>{quiz.title}</span>
        <span className={styles.meta}>{noteTitle(quiz.notePath)}</span>
      </span>
      <QuizStatus quiz={quiz} />
      <span className={styles.cta}>
        {quiz.attemptCount ? 'Retake' : 'Start'}
        <ArrowRight size={18} aria-hidden />
      </span>
    </Link>
  );
};
