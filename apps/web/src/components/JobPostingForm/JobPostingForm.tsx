import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { JobInputMode, JobInputModeLabels } from '@/helpers';
import type { AnalyzeJobRequestDto } from '@jarvis/dto';
import { ClipboardPaste, Link2, Sparkles } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import styles from './JobPostingForm.module.scss';

const ModeIcons = {
  [JobInputMode.Text]: ClipboardPaste,
  [JobInputMode.Link]: Link2,
};

const isHttpUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

interface JobPostingFormProps {
  hasCv: boolean;
  analyzing: boolean;
  onAnalyze: (body: Omit<AnalyzeJobRequestDto, 'cvId'>) => void;
}

export const JobPostingForm = ({
  hasCv,
  analyzing,
  onAnalyze,
}: JobPostingFormProps) => {
  const [mode, setMode] = useState(JobInputMode.Text);
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');

  const value = (mode === JobInputMode.Text ? text : url).trim();
  const valid = mode === JobInputMode.Text ? !!value : isHttpUrl(value);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasCv || !valid || analyzing) return;
    onAnalyze(mode === JobInputMode.Text ? { text: value } : { url: value });
  };

  return (
    <Panel title="Job posting">
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.modes} role="tablist">
          {Object.values(JobInputMode).map((option) => {
            const Icon = ModeIcons[option];
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={mode === option}
                className={`${styles.mode} ${mode === option ? styles.active : ''}`}
                onClick={() => setMode(option)}
              >
                <Icon size={16} />
                {JobInputModeLabels[option]}
              </button>
            );
          })}
        </div>

        {mode === JobInputMode.Text ? (
          <textarea
            className={`${styles.field} ${styles.textarea}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Paste the full job posting here..."
            disabled={analyzing}
          />
        ) : (
          <input
            className={styles.field}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://company.com/careers/frontend-developer"
            disabled={analyzing}
          />
        )}

        <div className={styles.footer}>
          <span className={styles.hint}>
            {hasCv
              ? 'The posting is saved to your vault under Jobs/.'
              : 'Import your CV first.'}
          </span>
          <Button
            type="submit"
            icon={<Sparkles size={18} />}
            loading={analyzing}
            disabled={!hasCv || !valid}
          >
            {analyzing ? 'Analyzing...' : 'Analyze match'}
          </Button>
        </div>
      </form>
    </Panel>
  );
};
