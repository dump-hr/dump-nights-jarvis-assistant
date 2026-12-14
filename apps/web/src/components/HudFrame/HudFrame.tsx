import styles from './HudFrame.module.scss';

export const HudFrame = () => (
  <div className={styles.frame} aria-hidden>
    <span className={`${styles.corner} ${styles.tl}`} />
    <span className={`${styles.corner} ${styles.tr}`} />
    <span className={`${styles.corner} ${styles.bl}`} />
    <span className={`${styles.corner} ${styles.br}`} />
    <span className={`${styles.ticks} ${styles.left}`} />
    <span className={`${styles.ticks} ${styles.right}`} />
  </div>
);
