import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { AppRoutes, formatPercent } from '@/helpers';
import { MASTERY_THRESHOLD, type AttemptResultDto } from '@jarvis/dto';
import { RotateCcw, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import styles from './QuizResult.module.scss';

interface QuizResultProps {
  result: AttemptResultDto;
  onRetake: () => void;
}

export const QuizResult = ({ result, onRetake }: QuizResultProps) => {
  const navigate = useNavigate();
  const accuracy = result.score / result.total;
  const mastered = accuracy >= MASTERY_THRESHOLD;

  return (
    <Panel title="Result">
      <div className={styles.summary} role="status">
        <div className={`${styles.score} ${mastered ? styles.mastered : styles.weak}`}>
          <span className={styles.value}>
            {result.score}/{result.total}
          </span>
          <span className={styles.percent}>{formatPercent(accuracy)}</span>
        </div>

        <div className={styles.message}>
          <h3 className={styles.heading}>
            {mastered ? 'Well done' : 'Worth another look'}
          </h3>
          <p className={styles.text}>
            {mastered
              ? 'You know this note well. Check your progress to find the next note to practise.'
              : 'Read the explanations below, review the note and try again.'}
          </p>
        </div>
      </div>

      <div className={styles.actions}>
        <Button variant="ghost" icon={<RotateCcw size={16} />} onClick={onRetake}>
          Try again
        </Button>
        <Button
          icon={<TrendingUp size={16} />}
          onClick={() => navigate(AppRoutes.progress)}
        >
          See progress
        </Button>
      </div>
    </Panel>
  );
};
