import { useModels } from '@/api';
import {
  DEFAULT_SPEECH_INPUT,
  DEFAULT_TTS_MODEL,
  DEFAULT_ULTRON_VOICE,
  DEFAULT_VOICE,
  SpeechInput,
  StorageKey,
  isSpeechRecognitionSupported,
} from '@/helpers';
import {
  type ChatModel,
  type GeminiTtsModel,
  type GeminiVoice,
  Persona,
} from '@jarvis/dto';
import { useLocalStorage } from './useLocalStorage';

export const useSettingsState = () => {
  const { data: models } = useModels();
  const [storedModel, selectModel] = useLocalStorage<ChatModel>(
    StorageKey.Model,
  );
  const [ttsModel = DEFAULT_TTS_MODEL, selectTtsModel] =
    useLocalStorage<GeminiTtsModel>(StorageKey.TtsModel);
  const [voice = DEFAULT_VOICE, selectVoice] = useLocalStorage<GeminiVoice>(
    StorageKey.Voice,
  );
  const [storedSpeechInput = DEFAULT_SPEECH_INPUT, selectSpeechInput] =
    useLocalStorage<SpeechInput>(StorageKey.SpeechInput);
  const [persona = Persona.Jarvis, selectPersona] = useLocalStorage<Persona>(
    StorageKey.Persona,
  );
  const [ultronVoice = DEFAULT_ULTRON_VOICE, selectUltronVoice] =
    useLocalStorage<GeminiVoice>(StorageKey.UltronVoice);

  const model =
    models && !models.models.some(({ id }) => id === storedModel)
      ? models.defaultModel
      : storedModel;

  const speechInput = isSpeechRecognitionSupported()
    ? storedSpeechInput
    : SpeechInput.Gemini;

  const speechVoice = persona === Persona.Ultron ? ultronVoice : voice;

  return {
    model,
    persona,
    speechVoice,
    ultronVoice,
    selectUltronVoice,
    selectPersona,
    togglePersona: () =>
      selectPersona(
        persona === Persona.Ultron ? Persona.Jarvis : Persona.Ultron,
      ),
    ttsModel,
    voice,
    speechInput,
    selectModel,
    selectTtsModel,
    selectVoice,
    selectSpeechInput,
  };
};
