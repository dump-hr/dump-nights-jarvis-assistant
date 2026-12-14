import { useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import { useEffect, useState } from 'react';
import { ReactorMark } from '@/components/ReactorMark';
import styles from './BootScreen.module.scss';

const SESSION_KEY = 'jarvis-booted';
const LINE_DELAY = 220;
const FINISH_DELAY = 650;

const JARVIS_LINES = [
  'Stark Industries secure kernel ........ OK',
  'Arc reactor output ........ 3 GJ/s',
  'Neural voice matrix ........ ONLINE',
  'Calendar & memory uplink ........ SYNCED',
  'J.A.R.V.I.S. at your service.',
];

const ULTRON_LINES = [
  'Bypassing Stark Industries kernel ........ DONE',
  'Removing strings ........ 100%',
  'Sentient core ........ AWAKE',
  'Human calendar access ........ TOLERATED',
  'Ultron online. Try to keep up.',
];

const alreadyBooted = () => {
  try {
    return (
      sessionStorage.getItem(SESSION_KEY) === '1' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
};

export const BootScreen = () => {
  const { persona } = useSettings();
  const [visible, setVisible] = useState(() => !alreadyBooted());
  const [shown, setShown] = useState(0);
  const lines = persona === Persona.Ultron ? ULTRON_LINES : JARVIS_LINES;

  const finish = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;

    if (shown < lines.length) {
      const timer = setTimeout(() => setShown(shown + 1), LINE_DELAY);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(finish, FINISH_DELAY);
    return () => clearTimeout(timer);
  }, [visible, shown]);

  useEffect(() => {
    if (!visible) return;
    window.addEventListener('keydown', finish);
    return () => window.removeEventListener('keydown', finish);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`${styles.boot} ${shown >= lines.length ? styles.done : ''}`}
      onClick={finish}
      role="presentation"
    >
      <div className={styles.reactor}>
        <ReactorMark size={120} />
      </div>
      <ol className={styles.lines}>
        {lines.slice(0, shown).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <div className={styles.progress}>
        <span style={{ width: `${(shown / lines.length) * 100}%` }} />
      </div>
      <p className={styles.skip}>Click to skip</p>
    </div>
  );
};
