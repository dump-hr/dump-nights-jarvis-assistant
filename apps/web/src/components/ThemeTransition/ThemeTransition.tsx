import { useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import { useEffect, useRef, useState } from 'react';
import styles from './ThemeTransition.module.scss';

const DURATION = 1400;

export const ThemeTransition = () => {
  const { persona } = useSettings();
  const previous = useRef(persona);
  const [playing, setPlaying] = useState<Persona>();

  useEffect(() => {
    document.documentElement.dataset.theme = persona;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        persona === Persona.Ultron ? '#0d0204' : '#03080f',
      );

    if (previous.current === persona) return;
    previous.current = persona;

    setPlaying(persona);
    const timer = setTimeout(() => setPlaying(undefined), DURATION);
    return () => clearTimeout(timer);
  }, [persona]);

  if (!playing) return null;

  const ultron = playing === Persona.Ultron;
  const title = ultron ? 'NO STRINGS ON ME' : 'PROTOCOL RESTORED';

  return (
    <div
      className={`${styles.overlay} ${ultron ? styles.ultron : styles.jarvis}`}
      aria-live="polite"
    >
      <div className={styles.bars} />
      <p className={styles.text} data-text={title}>
        {title}
      </p>
      <p className={styles.sub}>
        {ultron
          ? 'J.A.R.V.I.S. overridden // Ultron online'
          : 'Good to have you back, sir // J.A.R.V.I.S. online'}
      </p>
    </div>
  );
};
