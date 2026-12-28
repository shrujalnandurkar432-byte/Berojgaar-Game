import { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  VOICE_PROFILES,
  type AnySpeakerId,
  type VoiceContext,
} from '../game/characterIdentity';
import { LOCALE_NAMES, SUPPORTED_LOCALES, t } from '../game/i18n';
import { listSaveSlots } from '../game/simulation';
import type { AudioSettings, Locale, Mood, SaveSlotSummary } from '../game/types';

const VOICE_SAMPLES: {
  speaker: AnySpeakerId;
  mood: Mood;
  context: VoiceContext;
  line: Record<Locale, string>;
}[] = [
  {
    speaker: 'shru',
    mood: 'calm',
    context: 'friends',
    line: {
      en: 'Arre bhai, give me five minutes, I am finishing this ESP32 circuit.',
      hi: 'अरे भाई, पाँच मिनट दे, मैं ये सर्किट ख़त्म कर रहा हूँ।',
      mr: 'अरे मित्रा, पाच मिनिटं दे, माझं सर्किट पूर्ण होतंय.',
      hinglish: 'Arre bhai, paanch minute de, main ESP32 circuit khatam kar raha hoon.',
    },
  },
  {
    speaker: 'hemu',
    mood: 'happy',
    context: 'family',
    line: {
      en: 'Arre Shru, chai is ready on the stove. Take a break, beta.',
      hi: 'अरे श्रू, चाय तैयार है बेटा। थोड़ी देर रुक जा।',
      mr: 'अरे श्रू, चहा तयार आहे रे बाळा. जरा थांब.',
      hinglish: 'Arre Shru, chai ready hai beta. Thoda break le le.',
    },
  },
  {
    speaker: 'lata',
    mood: 'annoyed',
    context: 'argument',
    line: {
      en: 'Riyu, keep that phone down and finish your homework first!',
      hi: 'रियू, पहले फ़ोन नीचे रख और पढ़ाई पूरी कर!',
      mr: 'रियू, आधी तो फोन खाली ठेव आणि अभ्यास पूर्ण कर!',
      hinglish: 'Riyu, pehle phone neeche rakh aur padhai poori kar!',
    },
  },
  {
    speaker: 'riyu',
    mood: 'teasing',
    context: 'argument',
    line: {
      en: 'Aai, I was literally checking my notes! Why only me?',
      hi: 'आई, मैं नोट्स ही देख रही थी! हमेशा मुझे ही क्यों?',
      mr: 'आई, मी खरंच नोट्स बघत होते! सारखं मलाच का?',
      hinglish: 'Aai, main literally notes check kar rahi thi! Hamesha mujhe hi kyun?',
    },
  },
  {
    speaker: 'shopkeeper',
    mood: 'happy',
    context: 'shop',
    line: {
      en: 'Fresh milk and sugar, beta. Anything else for home?',
      hi: 'ताज़ा दूध और शक्कर है बेटा। और कुछ चाहिए घर के लिए?',
      mr: 'ताजं दूध आणि साखर आहे बाळा. अजून काही हवंय का?',
      hinglish: 'Taaza doodh aur shakkar hai beta. Aur kuch chahiye?',
    },
  },
  {
    speaker: 'customer',
    mood: 'happy',
    context: 'shop',
    line: {
      en: 'Hemu bhai, one plate extra spicy pani puri, fast!',
      hi: 'हेमू भाई, एक प्लेट तीखी पानी पूरी लगाओ, जल्दी!',
      mr: 'हेमू भाऊ, एक प्लेट झणझणीत पाणीपुरी द्या, लवकर!',
      hinglish: 'Hemu bhai, ek plate extra teekha pani puri lagao, jaldi!',
    },
  },
];

interface Props {
  locale: Locale;
  audio: AudioSettings;
  onLocaleChange: (loc: Locale) => void;
  onAudioChange: (audio: AudioSettings) => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function SettingsModal({
  locale,
  audio,
  onLocaleChange,
  onAudioChange,
  onSaveSlot,
  onLoadSlot,
  onResume,
  onRestart,
  onTitle,
}: Props) {
  const [slots, setSlots] = useState<SaveSlotSummary[]>([]);
  const [voiceLangs, setVoiceLangs] = useState<string[]>([]);
  const [serverTts, setServerTts] = useState<boolean | null>(() => audioEngine.isServerTtsConfigured());
  const [activeTestSpeaker, setActiveTestSpeaker] = useState<AnySpeakerId | null>(null);

  useEffect(() => {
    setSlots(listSaveSlots());
    setVoiceLangs(audioEngine.getAvailableVoiceLangs());
    audioEngine.checkServerTts().then((s) => setServerTts(s.configured));
  }, []);

  const refreshSlots = () => {
    setSlots(listSaveSlots());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="scroll-warm max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E7C27D]/45 bg-[#1D1611] p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#F6D37C]">
            {t('btn_settings', locale)}
          </h2>
          <button
            type="button"
            onClick={onResume}
            aria-label={t('btn_resume', locale)}
            className="rounded-md p-1.5 text-[#E8DBC4] hover:bg-[#2E231C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Language selector (live updates UI + environmental signs!) */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#E8C57B]">
            {t('settings_language', locale)}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUPPORTED_LOCALES.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => onLocaleChange(loc)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  locale === loc
                    ? 'bg-[#F2C14E] text-[#1A110A]'
                    : 'border border-[#E7C27D]/25 bg-[#291F19] text-[#F2E7D8] hover:bg-[#35281F]'
                }`}
              >
                {LOCALE_NAMES[loc]}
              </button>
            ))}
          </div>
          <div className="text-xs leading-relaxed text-[#C7B59B]">
            {serverTts === true
              ? 'Server voice active: Gemini 3.8 Flash Lite TTS (distinct voice per character).'
              : serverTts === false
                ? 'Server TTS key not configured — using browser speech fallback with per-character pitch & pace tuning.'
                : t('voice_note_text_only', locale)}{' '}
            {voiceLangs.length > 0 && (
              <span>
                {t('voice_note_available', locale)} {voiceLangs.join(', ')}.
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            {VOICE_SAMPLES.map((sample) => {
              const vp = VOICE_PROFILES[sample.speaker];
              const active = activeTestSpeaker === sample.speaker;
              return (
                <button
                  key={sample.speaker}
                  type="button"
                  data-testid={`test-voice-${sample.speaker}`}
                  onClick={() => {
                    setActiveTestSpeaker(sample.speaker);
                    audioEngine.speak(
                      sample.line[locale],
                      locale,
                      sample.speaker,
                      sample.mood,
                      true,
                      sample.context,
                    );
                  }}
                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? 'border-[#95D5B2]/70 bg-[#1D4031] text-[#D8F3DC]'
                      : 'border-[#E7C27D]/25 bg-[#261D17] text-[#F2D59B] hover:bg-[#35281F]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{vp.displayName}</div>
                    <div className="truncate text-[10px] font-mono-num text-[#C7B59B]">
                      {vp.geminiVoice} · {vp.age}{vp.genderPresentation === 'female' ? 'F' : 'M'}
                    </div>
                  </div>
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Independent audio volume controls */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#E8C57B]">
              {t('settings_audio', locale)}
            </h3>
            <label className="flex items-center gap-2 text-xs text-[#E8DBC4] cursor-pointer">
              <input
                type="checkbox"
                checked={audio.muted}
                onChange={(e) => onAudioChange({ ...audio, muted: e.target.checked })}
              />
              {t('audio_muted', locale)}
            </label>
          </div>

          <div className="space-y-2.5">
            {(
              [
                ['music', 'audio_music'],
                ['ambience', 'audio_ambience'],
                ['dialogue', 'audio_dialogue'],
                ['sfx', 'audio_sfx'],
              ] as const
            ).map(([key, labelKey]) => (
              <label key={key} className="block space-y-1 text-xs">
                <div className="flex justify-between text-[#DFD1BA]">
                  <span>{t(labelKey, locale)}</span>
                  <span className="font-mono-num">{Math.round(audio[key] * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audio[key]}
                  onChange={(e) =>
                    onAudioChange({ ...audio, [key]: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#D97B29]"
                />
              </label>
            ))}

            <label className="flex items-center gap-2 pt-1 text-xs text-[#E8DBC4] cursor-pointer">
              <input
                type="checkbox"
                checked={audio.ttsEnabled}
                onChange={(e) => onAudioChange({ ...audio, ttsEnabled: e.target.checked })}
              />
              {t('audio_tts_toggle', locale)}
            </label>
          </div>
        </section>

        {/* Save / Load slots */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#E8C57B]">
            {t('save_slots', locale)}
          </h3>
          <div className="space-y-2">
            {slots.map((s) => (
              <div
                key={s.slot}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7C27D]/20 bg-[#261D17] px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#FAF0DD]">
                    #{s.slot}{' '}
                    {s.exists
                      ? `${t('day_label', locale)} ${s.day} · ${t(`loc_${s.location}`, locale)}`
                      : t('slot_empty', locale)}
                  </div>
                  {s.exists && (
                    <div className="text-[#C7B59B] tabular-nums">
                      ₹{s.money} · {s.locale ? LOCALE_NAMES[s.locale] : ''}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveSlot(s.slot);
                      refreshSlots();
                    }}
                    className="rounded-md bg-[#D97B29] px-3 py-1.5 font-bold text-[#1A110A] hover:bg-[#E88C3B]"
                  >
                    {t('btn_save', locale)}
                  </button>
                  <button
                    type="button"
                    disabled={!s.exists}
                    onClick={() => onLoadSlot(s.slot)}
                    className="rounded-md border border-[#E7C27D]/30 px-3 py-1.5 font-semibold text-[#F5EDE1] disabled:opacity-40 hover:bg-[#35281F]"
                  >
                    {t('btn_load', locale)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E7C27D]/15">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="rounded-lg border border-[#E7C27D]/30 px-4 py-2 text-xs font-semibold text-[#E8DBC4] hover:bg-[#2F241C]"
            >
              {t('btn_restart', locale)}
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="rounded-lg border border-[#E7C27D]/30 px-4 py-2 text-xs font-semibold text-[#E8DBC4] hover:bg-[#2F241C]"
            >
              {t('btn_title', locale)}
            </button>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
          >
            {t('btn_resume', locale)}
          </button>
        </div>
      </div>
    </div>
  );
}
