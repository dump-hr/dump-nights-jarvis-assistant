import { Briefing, PageHeader } from '@/components';
import { useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import styles from './HomePage.module.scss';

const greeting = (hour: number) =>
  hour < 5
    ? 'Burning the midnight oil'
    : hour < 12
      ? 'Good morning'
      : hour < 18
        ? 'Good afternoon'
        : 'Good evening';

export const HomePage = () => {
  const { persona } = useSettings();
  const ultron = persona === Persona.Ultron;
  const hello = greeting(new Date().getHours());

  return (
    <div className={styles.page}>
      <PageHeader
        title="Mission briefing"
        subtitle={
          ultron
            ? `${hello}, human. Here is everything you would forget without me.`
            : `${hello}, sir. Your schedule, to-dos and learning for today.`
        }
      />

      <Briefing />
    </div>
  );
};
