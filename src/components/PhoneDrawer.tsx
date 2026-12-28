import { useState } from 'react';
import { X } from 'lucide-react';
import { t } from '../game/i18n';
import { formatClock } from '../game/simulation';
import type { CharacterId, DialogueEffect, GameData, LocationId } from '../game/types';
import { MAP_LOCATIONS } from '../game/worldData';
import { CharacterPortrait } from './CharacterPortrait';

interface Props {
  data: GameData;
  onClose: () => void;
  onReplyMessage: (msgId: string, replyId: string, effect: DialogueEffect) => void;
  onMarkRead: (msgId: string) => void;
  onTravel: (loc: LocationId) => void;
  onConcludeChapter: () => void;
}

type TabId = 'messages' | 'people' | 'map' | 'bag' | 'journal';

const PEOPLE_ORDER: CharacterId[] = ['hemu', 'lata', 'riyu', 'kabir', 'rohan', 'meera', 'kavita', 'ramesh'];

export function PhoneDrawer({
  data,
  onClose,
  onReplyMessage,
  onMarkRead,
  onTravel,
  onConcludeChapter,
}: Props) {
  const [tab, setTab] = useState<TabId>('messages');
  const loc = data.locale;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/50">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E7C27D]/35 bg-[#1C1511] text-[#F5EDE1] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7C27D]/20 px-5 py-4">
          <h2 className="font-display text-xl font-bold text-[#F6D37C]">
            {t('btn_phone', loc)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close', loc)}
            className="rounded-md p-1.5 text-[#E8DBC4] hover:bg-[#2E231C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-[#E7C27D]/15 px-3 py-2 overflow-x-auto">
          {(['messages', 'people', 'map', 'bag', 'journal'] as TabId[]).map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === tb
                  ? 'bg-[#F2C14E] text-[#1A110A]'
                  : 'text-[#D7C7AE] hover:bg-[#2A2019]'
              }`}
            >
              {t(`tab_${tb}`, loc)}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className="scroll-warm flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'messages' &&
            data.messages.map((m) => (
              <div
                key={m.id}
                onClick={() => {
                  if (!m.read) onMarkRead(m.id);
                }}
                className={`rounded-xl border p-3.5 space-y-2 ${
                  m.read
                    ? 'border-[#E7C27D]/15 bg-[#251C16]'
                    : 'border-[#F2C14E]/60 bg-[#2E2219]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#E8C57B]">
                  <span className="font-bold">{t(`char_${m.from}`, loc)}</span>
                  <span className="font-mono-num text-[#BAA98E]">
                    {t('day_label', loc)} {m.day} · {formatClock(m.timeMinutes)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#F5EDE1]">{t(m.textKey, loc)}</p>
                {m.replied ? (
                  <p className="text-xs italic text-[#95D5B2]">
                    {t('char_shru', loc)}: {t(m.replied, loc)}
                  </p>
                ) : (
                  m.replyOptions && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.replyOptions.map((rep) => (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReplyMessage(m.id, rep.labelKey, rep.effect);
                          }}
                          className="rounded-md border border-[#F2C14E]/45 bg-[#33261D] px-3 py-1.5 text-xs font-medium text-[#FAF0DD] hover:bg-[#423226]"
                        >
                          {t(rep.labelKey, loc)}
                        </button>
                      ))}
                    </div>
                  )
                )}
              </div>
            ))}

          {tab === 'people' &&
            PEOPLE_ORDER.map((id) => {
              const rel = data.relationships[id];
              return (
                <div
                  key={id}
                  className="rounded-xl border border-[#E7C27D]/20 bg-[#251C16] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <CharacterPortrait character={id} mood={rel.mood} size={56} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[#FAF0DD]">{t(`char_${id}`, loc)}</div>
                      <div className="text-xs text-[#CBB89D]">
                        {t(`role_${id}`, loc)} · {t(`mood_${rel.mood}`, loc)}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs tabular-nums">
                    <StatBar label={t('stat_trust', loc)} value={rel.trust} color="#68B0AB" />
                    <StatBar label={t('stat_affection', loc)} value={rel.affection} color="#E07A5F" />
                    <StatBar label={t('stat_respect', loc)} value={rel.respect} color="#F2C14E" />
                    <StatBar label={t('stat_frustration', loc)} value={rel.frustration} color="#B84B3E" />
                  </div>
                  <div className="text-[11px] text-[#C8B79D]">
                    {t('memories_label', loc)}:{' '}
                    {rel.memories.length > 0
                      ? rel.memories.map((mem) => mem.replace(/_/g, ' ')).join(' · ')
                      : t('no_memories', loc)}
                  </div>
                </div>
              );
            })}

          {tab === 'map' && (
            <div className="space-y-2.5">
              {MAP_LOCATIONS.map((locId) => {
                const unlocked = data.unlockedLocations.includes(locId);
                const here = data.location === locId;
                return (
                  <div
                    key={locId}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      here
                        ? 'border-[#F2C14E] bg-[#30241B]'
                        : unlocked
                          ? 'border-[#E7C27D]/20 bg-[#251C16]'
                          : 'border-[#E7C27D]/10 bg-[#1F1813] opacity-65'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-[#FAF0DD]">{t(`loc_${locId}`, loc)}</div>
                      {!unlocked && (
                        <div className="text-xs text-[#C7B69B]">{t('location_locked', loc)}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || here}
                      onClick={() => onTravel(locId)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                        here
                          ? 'bg-[#3C2F24] text-[#F2C14E]'
                          : unlocked
                            ? 'bg-[#D97B29] text-[#1A110A] hover:bg-[#E88C3B]'
                            : 'bg-[#2C241E] text-[#8E7D67]'
                      }`}
                    >
                      {here ? t('here_now', loc) : t('travel_here', loc)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bag' && (
            <div className="space-y-2">
              {data.inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-[#E7C27D]/20 bg-[#251C16] px-4 py-3 text-sm"
                >
                  <span>{t(item.id, loc)}</span>
                  <span className="font-mono-num text-[#F2C14E]">×{item.count}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'journal' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E7C27D]/25 bg-[#261D17] p-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#C8B79D]">{t('ending_stat_family', loc)}</span>
                  <span className="font-mono-num text-[#F6D37C]">{data.familyHarmony}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C8B79D]">{t('ending_stat_social', loc)}</span>
                  <span className="font-mono-num text-[#F6D37C]">{data.socialScore}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C8B79D]">{t('ending_stat_craft', loc)}</span>
                  <span className="font-mono-num text-[#F6D37C]">{data.iotProgress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C8B79D]">{t('ending_stat_bond', loc)}</span>
                  <span className="font-mono-num text-[#F6D37C]">{data.romanceSpark}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onConcludeChapter}
                className="w-full rounded-lg border border-[#F2C14E]/60 bg-[#32251B] py-2.5 text-sm font-semibold text-[#FAF0DD] hover:bg-[#413022]"
              >
                {t('btn_conclude_chapter', loc)}
              </button>

              <div className="space-y-2 pt-2">
                {data.history.length === 0 ? (
                  <p className="text-xs text-[#BDA98E]">{t('no_memories', loc)}</p>
                ) : (
                  data.history
                    .slice()
                    .reverse()
                    .map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg bg-[#241B15] px-3 py-2 text-xs text-[#E8DBC5]"
                      >
                        {t('day_label', loc)} {ev.day} · {ev.labelKey}
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-[#D9CBB5]">
        <span>{label}</span>
        <span className="font-mono-num">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#17110D]">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
