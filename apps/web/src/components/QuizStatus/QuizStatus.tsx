import { MASTERY_THRESHOLD, type QuizSummaryDto } from '@jarvis/dto';
import styles from './QuizStatus.module.scss';

interface QuizStatusProps {
  quiz: QuizSummaryDto;
}

export const QuizStatus = ({ quiz }: QuizStatusProps) => {
  if (quiz.lastScore === null) {
    return <span className={`${styles.chip} ${styles.new}`}>New</span>;
  }

  const mastered = quiz.lastScore / quiz.questionCount >= MASTERY_THRESHOLD;

  return (
    <span
      className={`${styles.chip} ${mastered ? styles.mastered : styles.review}`}
      aria-label={`Last score ${quiz.lastScore} of ${quiz.questionCount}`}
    >
      {quiz.lastScore}/{quiz.questionCount}
    </span>
  );
};
