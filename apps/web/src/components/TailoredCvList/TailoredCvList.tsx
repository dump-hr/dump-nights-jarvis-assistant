import { useCvs } from '@/api';
import { Panel } from '@/components/Panel';
import { formatDate } from '@/helpers';
import { ChevronRight, FileText } from 'lucide-react';
import styles from './TailoredCvList.module.scss';

interface TailoredCvListProps {
  activeId: string | null;
  onOpen: (id: string) => void;
}

export const TailoredCvList = ({ activeId, onOpen }: TailoredCvListProps) => {
  const { data: cvs = [], isPending } = useCvs('tailored');

  return (
    <Panel title="Tailored CVs">
      {isPending ? null : cvs.length === 0 ? (
        <p className={styles.empty}>
          No tailored CVs yet. Analyze a job posting and tailor your CV to it.
        </p>
      ) : (
        <ul className={styles.list}>
          {cvs.map((cv) => (
            <li key={cv.id}>
              <button
                type="button"
                className={`${styles.item} ${cv.id === activeId ? styles.active : ''}`}
                onClick={() => onOpen(cv.id)}
              >
                <FileText size={20} className={styles.fileIcon} />
                <span className={styles.info}>
                  <span className={styles.label}>{cv.label}</span>
                  <span className={styles.meta}>{formatDate(cv.createdAt)}</span>
                </span>
                <ChevronRight size={18} className={styles.chevron} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};
