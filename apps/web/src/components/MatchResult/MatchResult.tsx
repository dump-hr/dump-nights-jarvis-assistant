import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import type { CvMatchDto } from '@jarvis/dto';
import { Check, WandSparkles, X } from 'lucide-react';
import styles from './MatchResult.module.scss';
import { ScoreRing } from './ScoreRing';

interface SkillListProps {
  title: string;
  skills: string[];
  missing?: boolean;
  empty: string;
}

const SkillList = ({ title, skills, missing = false, empty }: SkillListProps) => {
  const Icon = missing ? X : Check;

  return (
    <div className={styles.skills}>
      <h4 className={styles.skillsTitle}>
        {title} <span className={styles.count}>{skills.length}</span>
      </h4>
      {skills.length ? (
        <ul className={styles.chips}>
          {skills.map((skill) => (
            <li
              key={skill}
              className={`${styles.chip} ${missing ? styles.missing : ''}`}
            >
              <Icon size={14} />
              {skill}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{empty}</p>
      )}
    </div>
  );
};

interface MatchResultProps {
  match: CvMatchDto;
  tailoring: boolean;
  onTailor: () => void;
}

export const MatchResult = ({ match, tailoring, onTailor }: MatchResultProps) => (
  <Panel title="Match">
    <div className={styles.overview}>
      <ScoreRing score={match.score} />

      <div className={styles.details}>
        <h3 className={styles.job}>{match.job.title}</h3>
        <span className={styles.meta}>
          Compared with {match.cv.label} · {match.job.path}
        </span>
        <p className={styles.summary}>{match.summary}</p>
      </div>
    </div>

    <div className={styles.columns}>
      <SkillList
        title="Matching"
        skills={match.matchingSkills}
        empty="No requirements matched."
      />
      <SkillList
        title="Missing"
        skills={match.missingSkills}
        missing
        empty="Nothing missing."
      />
    </div>

    <div className={styles.footer}>
      <span className={styles.note}>
        Reorders and rephrases your real experience only. Your original CV
        stays unchanged.
      </span>
      <Button
        icon={<WandSparkles size={18} />}
        loading={tailoring}
        onClick={onTailor}
      >
        {tailoring ? 'Tailoring...' : 'Tailor CV'}
      </Button>
    </div>
  </Panel>
);
