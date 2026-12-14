import { flipProtocol, useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import styles from './ModeToggle.module.scss';

export const ModeToggle = () => {
  const { persona, togglePersona } = useSettings();
  const ultron = persona === Persona.Ultron;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={ultron}
      aria-label="Ultron mode"
      title={ultron ? 'Restore J.A.R.V.I.S. protocol' : 'Engage Ultron protocol'}
      className={`${styles.toggle} ${ultron ? styles.on : ''}`}
      onClick={() => {
        flipProtocol(ultron ? Persona.Jarvis : Persona.Ultron);
        togglePersona();
      }}
    >
      <span className={`${styles.name} ${ultron ? '' : styles.current}`}>
        Jarvis
      </span>
      <span className={styles.track} aria-hidden>
        <span className={styles.thumb}>
          <span className={styles.core} />
        </span>
      </span>
      <span className={`${styles.name} ${ultron ? styles.current : ''}`}>
        Ultron
      </span>
    </button>
  );
};
