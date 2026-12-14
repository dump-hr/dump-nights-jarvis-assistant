import { FileText } from 'lucide-react';
import styles from './AttachmentCard.module.scss';

interface AttachmentCardProps {
  name: string;
}

export const AttachmentCard = ({ name }: AttachmentCardProps) => (
  <div className={styles.card}>
    <FileText size={22} className={styles.icon} aria-hidden />
    <span className={styles.info}>
      <span className={styles.eyebrow}>Document</span>
      <span className={styles.title}>{name}</span>
    </span>
  </div>
);
