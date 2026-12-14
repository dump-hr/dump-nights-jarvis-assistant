import styles from './ReactorMark.module.scss';

interface ReactorMarkProps {
  size?: number;
  masked?: boolean;
}

const SEGMENTS = 10;

export const ReactorMark = ({ size = 34, masked = false }: ReactorMarkProps) => (
  <svg
    className={styles.mark}
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden
  >
    <circle cx="32" cy="32" r="30" className={styles.outer} />
    {masked ? (
      <g className={styles.mask}>
        <path d="M18 14 Q32 6 46 14 L48 36 Q46 52 32 58 Q18 52 16 36 Z" />
        <path className={styles.slit} d="M22 27 h8 v3 h-8z M34 27 h8 v3 h-8z" />
        <path className={styles.slit} d="M27 44 h10 M29 48 h6" />
        {[20, 26, 38, 44].map((x) => (
          <circle key={x} cx={x} cy="38" r="1" className={styles.rivet} />
        ))}
      </g>
    ) : (
      <>
        <g className={styles.segments}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <rect
              key={i}
              x="30"
              y="6"
              width="4"
              height="9"
              rx="1"
              transform={`rotate(${(i * 360) / SEGMENTS} 32 32)`}
            />
          ))}
        </g>
        <circle cx="32" cy="32" r="14" className={styles.ring} />
        <polygon points="32,22 41,38 23,38" className={styles.core} />
      </>
    )}
  </svg>
);
