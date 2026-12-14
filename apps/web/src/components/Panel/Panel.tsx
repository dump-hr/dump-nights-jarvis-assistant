import type { ReactNode } from 'react';
import styles from './Panel.module.scss';

interface PanelProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export const Panel = ({ title, actions, children }: PanelProps) => (
  <section className={styles.panel}>
    <header className={styles.header}>
      <h3 className={styles.title}>{title}</h3>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
    {children}
  </section>
);
