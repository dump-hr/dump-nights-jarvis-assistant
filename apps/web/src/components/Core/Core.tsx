import { VoiceStatus } from '@/helpers';
import { pokeReactor, useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import { useEffect, useRef, useState } from 'react';
import styles from './Core.module.scss';

const BAR_COUNT = 32;
const MIN_LEVEL = 0.08;
const VOICE_RANGE = 0.25;
const FLINCH_DURATION = 700;

interface CoreProps {
  status: VoiceStatus;
  analyser: AnalyserNode | null;
  compact: boolean;
}

export const Core = ({ status, analyser, compact }: CoreProps) => {
  const { persona } = useSettings();
  const ultron = persona === Persona.Ultron;
  const [flinch, setFlinch] = useState(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const center = useRef<HTMLDivElement>(null);

  const poke = () => {
    if (pokeReactor(persona)) setFlinch(true);
  };

  useEffect(() => {
    if (!flinch) return;
    const timer = setTimeout(() => setFlinch(false), FLINCH_DURATION);
    return () => clearTimeout(timer);
  }, [flinch]);

  useEffect(() => {
    const render = (levelAt: (index: number) => number, average: number) => {
      bars.current.forEach((bar, index) => {
        if (!bar) return;
        const angle = (index * 360) / BAR_COUNT;
        const level = Math.max(levelAt(index), MIN_LEVEL);
        bar.style.transform = `rotate(${angle}deg) translateY(var(--ring-radius)) scaleY(${level})`;
      });

      if (center.current) {
        center.current.style.transform = `scale(${1 + average * 0.35})`;
      }
    };

    if (!analyser) {
      render(() => 0, 0);
      return;
    }

    analyser.fftSize = 256;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const half = BAR_COUNT / 2;
    let frame = 0;

    const draw = () => {
      analyser.getByteFrequencyData(data);

      const levelAt = (index: number) => {
        const mirrored = index < half ? index : BAR_COUNT - 1 - index;
        return data[Math.floor((mirrored * data.length * VOICE_RANGE) / half)] / 255;
      };
      const average = data.reduce((sum, value) => sum + value, 0) / data.length / 255;

      render(levelAt, average);
      frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, [analyser]);

  return (
    <div
      className={`${styles.core} ${styles[status] ?? ''} ${compact ? styles.compact : ''} ${ultron ? styles.ultron : ''} ${flinch ? styles.flinch : ''}`}
      onClick={poke}
    >
      <div className={styles.halo} />

      <svg className={styles.rings} viewBox="0 0 200 200" aria-hidden>
        <circle className={styles.bezel} cx="100" cy="100" r="97" />
        <circle className={styles.ringOuter} cx="100" cy="100" r="90" />
        <circle className={styles.ringMid} cx="100" cy="100" r="80" />
        <circle className={styles.ringInner} cx="100" cy="100" r="40" />
        <g className={styles.ticks}>
          {Array.from({ length: 60 }, (_, index) => (
            <line
              key={index}
              x1="100"
              y1={index % 5 === 0 ? 4 : 7}
              x2="100"
              y2="10"
              transform={`rotate(${index * 6} 100 100)`}
            />
          ))}
        </g>
      </svg>

      <div className={styles.bars}>
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            ref={(element) => {
              bars.current[index] = element;
            }}
            className={styles.bar}
          />
        ))}
      </div>

      <div className={styles.nucleus}>
        <div ref={center} className={styles.center}>
          <span className={styles.heart} />
        </div>
      </div>

      <span className={styles.label}>{ultron ? 'Ultron' : 'Jarvis'}</span>
    </div>
  );
};
