import styles from './Loader.module.scss';

interface LoaderProps {
  label: string;
}

export const Loader = ({ label }: LoaderProps) => (
  <div className={styles.loader} role="status">
    <span className={styles.reactor} aria-hidden>
      <span />
      <span />
    </span>
    <span className={styles.label}>{label}</span>
  </div>
);
