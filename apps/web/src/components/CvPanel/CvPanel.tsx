import { useCvs, useImportCv } from '@/api';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { ACCEPTED_FILES, formatDate } from '@/helpers';
import { Eye, FileText, FileUp, LoaderCircle, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import styles from './CvPanel.module.scss';

interface CvPanelProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onView: (id: string) => void;
}

export const CvPanel = ({ selectedId, onSelect, onView }: CvPanelProps) => {
  const cvs = useCvs('base');
  const importCv = useImportCv();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const baseCvs = cvs.data ?? [];
  const selected = baseCvs.find((cv) => cv.id === selectedId) ?? baseCvs[0];

  const upload = (file?: File) => {
    if (!file || importCv.isPending) return;
    importCv.mutate(file, { onSuccess: (cv) => onSelect(cv.id) });
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    upload(event.target.files?.[0]);
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    upload(event.dataTransfer.files[0]);
  };

  const fileInput = (
    <input
      ref={input}
      type="file"
      accept={ACCEPTED_FILES}
      className={styles.file}
      onChange={onChange}
    />
  );

  if (cvs.isPending) {
    return (
      <Panel title="Your CV">
        <div className={styles.loading}>
          <LoaderCircle size={20} className={styles.spinner} />
        </div>
      </Panel>
    );
  }

  if (!selected) {
    return (
      <Panel title="Your CV">
        <label
          className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          {fileInput}
          {importCv.isPending ? (
            <LoaderCircle size={32} className={styles.spinner} />
          ) : (
            <FileUp size={32} />
          )}
          <span className={styles.dropTitle}>
            {importCv.isPending ? 'Importing...' : 'Import your CV'}
          </span>
          <span className={styles.hint}>
            Drop a file or click to browse. PDF, DOCX, image, TXT or MD, up to
            10 MB.
          </span>
        </label>
      </Panel>
    );
  }

  return (
    <Panel
      title="Your CV"
      actions={
        <Button
          variant="ghost"
          icon={<Upload size={16} />}
          loading={importCv.isPending}
          onClick={() => input.current?.click()}
        >
          Import new
        </Button>
      }
    >
      {fileInput}

      <div className={styles.cv}>
        <FileText size={28} className={styles.cvIcon} />

        <div className={styles.cvInfo}>
          {baseCvs.length > 1 ? (
            <select
              className={styles.select}
              value={selected.id}
              onChange={(event) => onSelect(event.target.value)}
              aria-label="CV to compare"
            >
              {baseCvs.map((cv) => (
                <option key={cv.id} value={cv.id}>
                  {cv.label} · {formatDate(cv.createdAt)}
                </option>
              ))}
            </select>
          ) : (
            <span className={styles.label}>{selected.label}</span>
          )}
          <span className={styles.meta}>
            {selected.path} · imported {formatDate(selected.createdAt)}
          </span>
        </div>

        <button
          type="button"
          className={styles.icon}
          onClick={() => onView(selected.id)}
          aria-label="View CV"
        >
          <Eye size={20} />
        </button>
      </div>
    </Panel>
  );
};
