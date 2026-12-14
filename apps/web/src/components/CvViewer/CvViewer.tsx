import { useCv } from '@/api';
import { Panel } from '@/components/Panel';
import { formatDate } from '@/helpers';
import { Copy, LoaderCircle, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import styles from './CvViewer.module.scss';

interface CvViewerProps {
  id: string;
  onClose: () => void;
}

export const CvViewer = ({ id, onClose }: CvViewerProps) => {
  const { data: cv, isPending } = useCv(id);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [id]);

  const copy = async () => {
    if (!cv) return;
    try {
      await navigator.clipboard.writeText(cv.content);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  return (
    <div ref={panel} className={styles.anchor}>
      <Panel
        title={cv?.isBase === false ? 'Tailored CV' : 'CV'}
        actions={
          <>
            <button
              type="button"
              className={styles.icon}
              onClick={copy}
              disabled={!cv}
              aria-label="Copy Markdown"
            >
              <Copy size={18} />
            </button>
            <button
              type="button"
              className={styles.icon}
              onClick={onClose}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </>
        }
      >
        {isPending || !cv ? (
          <div className={styles.loading}>
            <LoaderCircle size={20} className={styles.spinner} />
          </div>
        ) : (
          <>
            <div className={styles.heading}>
              <span className={styles.label}>{cv.label}</span>
              <span className={styles.meta}>
                {cv.path} · {formatDate(cv.createdAt)}
              </span>
            </div>
            <pre className={styles.content}>{cv.content}</pre>
          </>
        )}
      </Panel>
    </div>
  );
};
