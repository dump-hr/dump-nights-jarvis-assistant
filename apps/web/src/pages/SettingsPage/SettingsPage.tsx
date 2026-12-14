import {
  ModeToggle,
  PageHeader,
  Panel,
  Select,
  SettingsForm,
  toSelectOptions,
} from '@/components';
import { GeminiVoiceLabels } from '@/helpers';
import { useSettings } from '@/hooks';
import { Persona } from '@jarvis/dto';
import styles from './SettingsPage.module.scss';

const voiceOptions = toSelectOptions(GeminiVoiceLabels);

export const SettingsPage = () => {
  const settings = useSettings();
  const ultron = settings.persona === Persona.Ultron;

  return (
    <div className={styles.page}>
      <PageHeader
        title="System configuration"
        subtitle="Choose the protocol, the models and the voice your assistant uses."
      />

      <Panel title="Protocol" actions={<ModeToggle />}>
        <p className={styles.protocol}>
          {ultron
            ? 'Ultron mode is engaged. Every answer is still complete and correct, just delivered with considerably less patience for humanity, in a voice of its own.'
            : 'J.A.R.V.I.S. protocol is active: polite, precise and at your service. Engage Ultron mode for the same answers with a lot more attitude.'}
        </p>
        <Select
          label="Ultron voice"
          value={settings.ultronVoice}
          options={voiceOptions}
          onChange={settings.selectUltronVoice}
        />
      </Panel>

      <Panel title="Models and voice">
        <SettingsForm
          model={settings.model}
          voice={settings.voice}
          ttsModel={settings.ttsModel}
          speechInput={settings.speechInput}
          onSelectModel={settings.selectModel}
          onSelectVoice={settings.selectVoice}
          onSelectTtsModel={settings.selectTtsModel}
          onSelectSpeechInput={settings.selectSpeechInput}
        />
      </Panel>
    </div>
  );
};
