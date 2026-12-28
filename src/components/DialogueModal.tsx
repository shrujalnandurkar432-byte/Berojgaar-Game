import { useEffect, useState } from 'react';
import { Loader2, Volume2 } from 'lucide-react';
import { formatVoiceProviderLabel } from '../game/activities';
import { audioEngine, type SpeechStatus } from '../game/audio';
import {
  CHARACTER_DESIGNS,
  inferVoiceContext,
  VOICE_PROFILES,
} from '../game/characterIdentity';
import { pickText, t } from '../game/i18n';
import type { DialogueChoice, DialogueNode, DialogueScene, Locale } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';

interface Props {
  scene: DialogueScene;
  node: DialogueNode;
  locale: Locale;
  ttsEnabled: boolean;
  onChoose: (choice: DialogueChoice) => void;
  onAdvance: () => void;
}

export function DialogueModal({ scene, node, locale, ttsEnabled, onChoose, onAdvance }: Props) {
  const fullText = pickText(node.text, locale);
  const [visibleChars, setVisibleChars] = useState(fullText.length);
  const [speech, setSpeech] = useState<SpeechStatus>(() => audioEngine.getSpeechStatus());
  const voiceContext = inferVoiceContext(node.speaker, scene.id, node.mood);
  const voiceProfile = VOICE_PROFILES[node.speaker];
  const charDesign = CHARACTER_DESIGNS[node.speaker];

  useEffect(() => {
    return audioEngine.subscribeSpeech(setSpeech);
  }, []);

  useEffect(() => {
    setVisibleChars(fullText.length);
    if (ttsEnabled) {
      audioEngine.speak(fullText, locale, node.speaker, node.mood, false, voiceContext);
    }
  }, [fullText, locale, ttsEnabled, node.speaker, node.mood, voiceContext]);

  const speakerName = t(`char_${node.speaker}`, locale);
  const moodLabel = t(`mood_${node.mood}`, locale);
  const isTyping = visibleChars < fullText.length;
  const displayed = isTyping ? fullText.slice(0, visibleChars) : fullText;
  const isThisSpeaking = speech.speaking && speech.speaker === node.speaker;
  const statusLabel = speech.loading
    ? '...'
    : formatVoiceProviderLabel(speech.provider, locale);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex flex-col items-center p-3 md:p-4 pointer-events-none"
      role="dialog"
      aria-label={pickText(scene.title, locale)}
    >
      <div className="pointer-events-auto w-full max-w-4xl rounded-xl border border-[#E7C27D]/45 bg-[#1B1410]/94 px-4 py-3.5 md:px-5 md:py-4 shadow-2xl">
        {/* Scene header + live voice identity & replay */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D7C3A5]">
          <span>
            {pickText(scene.title, locale)} · {moodLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="voice-profile-badge"
              className="rounded bg-[#2A201A] px-2 py-0.5 text-[11px] font-mono-num text-[#E8C57B]"
              title={`${voiceProfile.profileId} · ${voiceProfile.geminiVoice} (${voiceProfile.genderPresentation}, ${voiceProfile.ageGroup}, ${voiceContext})`}
            >
              {voiceProfile.profileId} · {voiceProfile.geminiVoice}
            </span>
            <span
              data-testid="voice-status"
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                speech.provider === 'gemini' && speech.speaking
                  ? 'bg-[#1D4031] text-[#95D5B2]'
                  : speech.provider === 'browser'
                    ? 'bg-[#3D2E18] text-[#F6C86E]'
                    : speech.provider === 'error'
                      ? 'bg-[#3E1F1B] text-[#F2A696]'
                      : 'bg-[#2A201A] text-[#CBB89D]'
              }`}
              title={speech.error || undefined}
            >
              {statusLabel}
            </span>
            <button
              type="button"
              data-testid="btn-speak-dialogue"
              onClick={() =>
                audioEngine.speak(fullText, locale, node.speaker, node.mood, true, voiceContext)
              }
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                isThisSpeaking
                  ? 'border-[#95D5B2]/70 bg-[#1D4031] text-[#D8F3DC]'
                  : 'border-[#E7C27D]/30 text-[#F2D59B] hover:bg-[#2B211A]'
              }`}
            >
              {speech.loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>{t('btn_speak', locale)}</span>
            </button>
          </div>
        </div>

        {node.announcementKey && (
          <div className="mb-3 rounded-lg bg-[#2A2218] px-3.5 py-2 text-xs font-medium text-[#F6C86E]">
            {t(node.announcementKey, locale)}
          </div>
        )}

        {/* Portrait + Dialogue prose */}
        <div
          className="flex flex-col sm:flex-row gap-4 sm:items-start cursor-pointer"
          onClick={() => {
            if (isTyping) setVisibleChars(fullText.length);
          }}
        >
          <CharacterPortrait
            character={node.speaker}
            mood={node.mood}
            size={96}
            speaking={isThisSpeaking}
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3
                className={`font-display text-lg font-bold transition-colors ${
                  isThisSpeaking ? 'text-[#95D5B2]' : 'text-[#F6D37C]'
                }`}
              >
                {speakerName}
              </h3>
              <span className="text-xs font-medium text-[#C7B59B]">
                {charDesign.labelRole}
              </span>
              {voiceContext !== 'normal' && (
                <span className="text-[11px] uppercase tracking-wider text-[#B69B78]">
                  · {voiceContext.replace('_', ' ')}
                </span>
              )}
            </div>
            <p className="text-base md:text-lg leading-relaxed text-[#F7EFE2]">
              {displayed}
            </p>
          </div>
        </div>

        {/* Choices or Next */}
        <div className="mt-5 flex flex-col gap-2">
          {node.choices && node.choices.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {node.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChoose(choice)}
                  className="group flex flex-col items-start gap-0.5 rounded-lg border border-[#E7C27D]/30 bg-[#271E18] px-4 py-2.5 text-left transition-colors hover:border-[#F2C14E] hover:bg-[#35281F] focus-visible:outline-2 focus-visible:outline-[#F2C14E]"
                >
                  <span className="text-[11px] font-semibold text-[#E8B85B]">
                    {t(`tone_${choice.tone}`, locale)}
                  </span>
                  <span className="text-sm leading-snug text-[#F5EDE1]">
                    {pickText(choice.text, locale)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onAdvance}
                className="rounded-lg bg-[#D97B29] px-6 py-2.5 text-sm font-bold text-[#1A110A] transition-colors hover:bg-[#E88C3B]"
              >
                {node.nextNodeId ? t('btn_next', locale) : t('btn_close', locale)}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
