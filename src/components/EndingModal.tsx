import { t } from '../game/i18n';
import type { EndingResult, Locale } from '../game/types';

interface Props {
  ending: EndingResult;
  locale: Locale;
  onKeepLiving: () => void;
  onPlayAgain: () => void;
}

export function EndingModal({ ending, locale, onKeepLiving, onPlayAgain }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#F2C14E]/55 bg-[#1D1510] p-7 shadow-2xl space-y-6 text-center">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#E8C57B]">
            {t('day_label', locale)} {ending.daysLived} · {t('game_title', locale)}
          </div>
          <h2 className="font-display text-3xl font-bold text-[#FAF0DD]">
            {t(ending.titleKey, locale)}
          </h2>
        </div>

        <p className="text-sm md:text-base leading-relaxed text-[#E3D5BE]">
          {t(ending.summaryKey, locale)}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#271E17] p-4 tabular-nums">
          <div>
            <div className="text-[11px] text-[#C8B79D]">{t('ending_stat_family', locale)}</div>
            <div className="font-mono-num text-xl font-bold text-[#F6D37C]">{ending.familyScore}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#C8B79D]">{t('ending_stat_social', locale)}</div>
            <div className="font-mono-num text-xl font-bold text-[#F6D37C]">{ending.socialScore}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#C8B79D]">{t('ending_stat_craft', locale)}</div>
            <div className="font-mono-num text-xl font-bold text-[#F6D37C]">{ending.iotScore}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#C8B79D]">{t('ending_stat_bond', locale)}</div>
            <div className="font-mono-num text-xl font-bold text-[#F6D37C]">{ending.romanceScore}</div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onKeepLiving}
            className="rounded-lg border border-[#F2C14E]/60 bg-[#2C2119] px-6 py-2.5 text-sm font-semibold text-[#FAF0DD] hover:bg-[#3A2C21]"
          >
            {t('btn_keep_living', locale)}
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="rounded-lg bg-[#D97B29] px-6 py-2.5 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
          >
            {t('btn_play_again', locale)}
          </button>
        </div>
      </div>
    </div>
  );
}
