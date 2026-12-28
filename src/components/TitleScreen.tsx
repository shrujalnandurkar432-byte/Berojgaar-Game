import { useEffect } from 'react';
import { LOCALE_NAMES, SUPPORTED_LOCALES, t } from '../game/i18n';
import type { Locale } from '../game/types';
import { TITLE_BACKDROP } from '../game/worldData';

interface Props {
  locale: Locale;
  hasSave: boolean;
  onLocaleChange: (loc: Locale) => void;
  onStart: () => void;
  onContinue: () => void;
}

export function TitleScreen({ locale, hasSave, onLocaleChange, onStart, onContinue }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  const titleText = t('game_title', locale);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181310]">
      {/* Key-art backdrop */}
      <img
        src={TITLE_BACKDROP}
        alt="Dharavi Mumbai chawl balcony at golden hour"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Measured scrim keeping left negative space legible without washing out the balcony */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(16, 13, 18, 0.88) 0%, rgba(18, 14, 18, 0.62) 42%, rgba(18, 14, 16, 0.14) 75%, rgba(18, 14, 16, 0.25) 100%)',
        }}
      />

      {/* Left-anchored composition inside calm sky space */}
      <main className="relative z-10 flex h-full w-full flex-col justify-between p-8 md:p-14">
        {/* Top clean language selector */}
        <div className="flex flex-wrap items-center gap-2">
          {SUPPORTED_LOCALES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => onLocaleChange(loc)}
              className={`rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] ${
                locale === loc
                  ? 'bg-[#F2C14E] text-[#1D140E]'
                  : 'bg-[#1D1612]/80 text-[#EFE3CE] border border-[#EFE3CE]/25 hover:bg-[#2C211A]'
              }`}
            >
              {LOCALE_NAMES[loc]}
            </button>
          ))}
        </div>

        {/* Center-left bespoke title emblem + CTA */}
        <div className="max-w-xl space-y-6">
          {/* Custom inline SVG plaque title lockup */}
          <div className="space-y-3">
            <svg
              viewBox="0 0 540 96"
              className="w-full max-w-[460px] h-auto overflow-visible"
              role="img"
              aria-label={titleText}
            >
              <line x1="2" y1="12" x2="72" y2="12" stroke="#F2C14E" strokeWidth="3" strokeLinecap="round" />
              <circle cx="84" cy="12" r="3" fill="#F2C14E" />
              <text
                x="0"
                y="68"
                fill="#FAF1DF"
                fontFamily='"Fraunces", "Noto Sans Devanagari", Georgia, serif'
                fontWeight="700"
                fontSize={locale === 'en' || locale === 'hinglish' ? '58' : '54'}
                letterSpacing="-0.02em"
                style={{ paintOrder: 'stroke fill', stroke: 'rgba(18,12,8,0.65)', strokeWidth: 6 }}
              >
                {titleText}
              </text>
              <line x1="2" y1="88" x2="210" y2="88" stroke="#D97B29" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            <p className="text-base md:text-lg leading-relaxed text-[#E9DBC5] max-w-md">
              {t('game_tagline', locale)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="rounded-lg bg-[#D97B29] px-7 py-3.5 text-base font-bold text-[#1A110A] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#E88C3B] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF1DF]"
            >
              {t('btn_start', locale)}
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="rounded-lg border border-[#F2C14E]/60 bg-[#221A15]/90 px-6 py-3.5 text-base font-semibold text-[#FAF1DF] transition-colors hover:bg-[#31251E] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E]"
              >
                {t('btn_continue', locale)}
              </button>
            )}
          </div>
        </div>

        {/* Bottom quiet control hint */}
        <p className="text-xs md:text-sm text-[#D9CBB5]/85">
          {t('controls_hint', locale)}
        </p>
      </main>
    </div>
  );
}
