import { useEffect, useState } from 'react';
import styles from './MatchResult.module.scss';

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STRONG_SCORE = 75;
const PARTIAL_SCORE = 45;

const verdict = (score: number) =>
  score >= STRONG_SCORE
    ? 'Strong match'
    : score >= PARTIAL_SCORE
      ? 'Partial match'
      : 'Weak match';

interface ScoreRingProps {
  score: number;
}

export const ScoreRing = ({ score }: ScoreRingProps) => {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(frame);
  }, [score]);

  return (
    <div
      className={`${styles.ring} ${score < PARTIAL_SCORE ? styles.weak : ''}`}
      role="img"
      aria-label={`${score}% match, ${verdict(score)}`}
    >
      <div className={styles.arcs} />
      <svg viewBox="0 0 120 120" className={styles.svg}>
        <circle cx="60" cy="60" r={RADIUS} className={styles.track} />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          className={styles.progress}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - shown / 100)}
        />
      </svg>
      <div className={styles.score}>
        <span className={styles.value}>{score}%</span>
        <span className={styles.verdict}>{verdict(score)}</span>
      </div>
    </div>
  );
};
