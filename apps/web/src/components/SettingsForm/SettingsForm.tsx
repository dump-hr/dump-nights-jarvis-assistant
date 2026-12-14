import { useModels } from '@/api';
import {
  GeminiTtsModelLabels,
  GeminiVoiceLabels,
  SpeechInput,
  SpeechInputLabels,
  isSpeechRecognitionSupported,
} from '@/helpers';
import type { ChatModel, GeminiTtsModel, GeminiVoice } from '@jarvis/dto';
import { Select, toSelectOptions } from '@/components/Select';
import styles from './SettingsForm.module.scss';

interface SettingsFormProps {
  model?: ChatModel;
  voice: GeminiVoice;
  ttsModel: GeminiTtsModel;
  speechInput: SpeechInput;
  onSelectModel: (model: ChatModel) => void;
  onSelectVoice: (voice: GeminiVoice) => void;
  onSelectTtsModel: (model: GeminiTtsModel) => void;
  onSelectSpeechInput: (input: SpeechInput) => void;
}

const ttsModelOptions = toSelectOptions(GeminiTtsModelLabels);
const voiceOptions = toSelectOptions(GeminiVoiceLabels);
const speechInputOptions = toSelectOptions(SpeechInputLabels).filter(
  ({ value }) => value === SpeechInput.Gemini || isSpeechRecognitionSupported(),
);

export const SettingsForm = ({
  model,
  voice,
  ttsModel,
  speechInput,
  onSelectModel,
  onSelectVoice,
  onSelectTtsModel,
  onSelectSpeechInput,
}: SettingsFormProps) => {
  const { data } = useModels();

  return (
    <div className={styles.form}>
      {data && model && (
        <Select
          label="Model"
          value={model}
          options={data.models.map(({ id, label }) => ({ value: id, label }))}
          onChange={onSelectModel}
        />
      )}
      <Select
        label="Speech input"
        value={speechInput}
        options={speechInputOptions}
        onChange={onSelectSpeechInput}
      />
      <Select
        label="Speech output"
        value={ttsModel}
        options={ttsModelOptions}
        onChange={onSelectTtsModel}
      />
      <Select
        label="Voice"
        value={voice}
        options={voiceOptions}
        onChange={onSelectVoice}
      />
    </div>
  );
};
