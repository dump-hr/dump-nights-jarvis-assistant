import { MASTERY_THRESHOLD } from '@jarvis/dto';
import styles from './AccuracyBar.module.scss';

interface AccuracyBarProps {
  accuracy: number;
}

export const AccuracyBar = ({ accuracy }: AccuracyBarProps) => (
  <div className={styles.bar} aria-hidden>
    <div
      className={`${styles.fill} ${accuracy >= MASTERY_THRESHOLD ? styles.mastered : styles.weak}`}
      style={{ width: `${Math.round(accuracy * 100)}%` }}
    />
    <div
      className={styles.threshold}
      style={{ left: `${MASTERY_THRESHOLD * 100}%` }}
    />
  </div>
);
