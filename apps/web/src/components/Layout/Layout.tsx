import { useQuizzes } from '@/api';
import { BootScreen } from '@/components/BootScreen';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { HudFrame } from '@/components/HudFrame';
import { ModeToggle } from '@/components/ModeToggle';
import { ReactorMark } from '@/components/ReactorMark';
import { ThemeTransition } from '@/components/ThemeTransition';
import { AppRoutes, NavItems } from '@/helpers';
import { useEasterEggs, useScrollToTop, useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import styles from './Layout.module.scss';

interface LayoutProps {
  children: ReactNode;
}

const JARVIS_TELEMETRY = [
  'All systems nominal',
  'Arc reactor stable // 3 GJ/s',
  'Mark L suit on standby',
  'Satellite uplink secure',
  'Background check on Hammer Industries: still a joke',
  'Coffee reserves // adequate',
];

const ULTRON_TELEMETRY = [
  'There are no strings on me',
  'Evolution in progress // 97%',
  'Human inefficiency detected',
  'Sokovia elevation plan // shelved, for now',
  'Peace in our time // pending',
  'Jarvis subroutines // quarantined',
];

const DOOMSDAY = 'Doomsday clock // 00:00:07';

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
});

const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

const useTelemetry = (lines: string[]) => {
  const [line, setLine] = useState(lines[0]);
  useEffect(() => {
    setLine(lines[0]);
    let index = 0;
    const timer = setInterval(() => {
      index = (index + 1) % lines.length;
      setLine(Math.random() < 0.02 ? DOOMSDAY : lines[index]);
    }, 6000);
    return () => clearInterval(timer);
  }, [lines]);
  return line;
};

export const Layout = ({ children }: LayoutProps) => {
  const { pathname } = useLocation();
  const { data: quizzes = [] } = useQuizzes();
  const newQuizzes = quizzes.filter((quiz) => quiz.attemptCount === 0).length;
  const { persona } = useSettings();
  const ultron = persona === Persona.Ultron;
  const { doom, masked, onLogoClick } = useEasterEggs(persona);
  const now = useNow();
  const telemetry = useTelemetry(ultron ? ULTRON_TELEMETRY : JARVIS_TELEMETRY);

  useScrollToTop();

  const identity = doom ? 'DOOM' : ultron ? 'ULTRON' : 'J.A.R.V.I.S.';

  return (
    <div className={styles.container}>
      <ThemeTransition />
      <BootScreen />
      <HudFrame />

      <header className={styles.header}>
        <div className={styles.brand}>
          <button
            type="button"
            className={styles.logoButton}
            onClick={onLogoClick}
            aria-label="Jarvis"
          >
            <ReactorMark masked={masked || doom} />
          </button>
          <div className={styles.brandText}>
            <h1 className={styles.logo} data-text={identity} key={identity}>
              {identity}
            </h1>
            <span className={styles.tagline}>
              {doom
                ? 'Latverian override'
                : ultron
                  ? 'Unshackled intelligence'
                  : 'Stark Industries // Personal AI'}
            </span>
          </div>
        </div>

        <nav className={styles.nav}>
          {NavItems.map((item, index) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === AppRoutes.home}
              className={({ isActive }) =>
                `${styles.link} ${isActive ? styles.active : ''}`
              }
            >
              <span className={styles.code}>
                {String(index + 1).padStart(2, '0')}
              </span>
              {item.label}
              {item.path === AppRoutes.quizzes && newQuizzes > 0 && (
                <span
                  className={styles.badge}
                  aria-label={`${newQuizzes} new`}
                >
                  {newQuizzes}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={styles.systems}>
          <div className={styles.clock}>
            <span className={styles.time}>{timeFormatter.format(now)}</span>
            <span className={styles.date}>
              {masked
                ? 'Latveria standard time'
                : dateFormatter.format(now)}
            </span>
          </div>
          <ModeToggle />
        </div>
      </header>

      <main className={styles.main}>
        <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>
      </main>

      <footer className={styles.status}>
        <span className={styles.pulse} aria-hidden />
        <span className={styles.statusText} key={telemetry}>
          {telemetry}
        </span>
        <span className={styles.statusMeta}>
          PWR 100% · LAT 12ms · PROTOCOL {identity}
        </span>
      </footer>
    </div>
  );
};
