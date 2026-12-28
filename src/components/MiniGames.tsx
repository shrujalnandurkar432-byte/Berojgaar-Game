import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from '../game/audio';
import { t } from '../game/i18n';
import { evaluateCricketSwing, scorePaniPuriServe } from '../game/simulation';
import type { Locale } from '../game/types';

interface CricketProps {
  locale: Locale;
  onFinish: (runs: number) => void;
  onClose: () => void;
}

export function CricketMiniGame({ locale, onFinish, onClose }: CricketProps) {
  const [ballsLeft, setBallsLeft] = useState(6);
  const [runs, setRuns] = useState(0);
  const [ballPos, setBallPos] = useState(0.08);
  const [active, setActive] = useState(true);
  const [lastCall, setLastCall] = useState<string>('');
  const [done, setDone] = useState(false);

  const swing = useCallback(() => {
    if (!active || done) return;
    const res = evaluateCricketSwing(ballPos);
    setActive(false);
    setLastCall(res.label);
    if (res.runs > 0) {
      audioEngine.playSfx('bat');
      setRuns((r) => r + res.runs);
    } else {
      audioEngine.playSfx('miss');
    }

    const nextBalls = ballsLeft - 1;
    setBallsLeft(nextBalls);
    window.setTimeout(() => {
      if (nextBalls <= 0) {
        setDone(true);
      } else {
        setBallPos(0.05);
        setActive(true);
      }
    }, 620);
  }, [active, ballPos, ballsLeft, done]);

  useEffect(() => {
    if (!active || done) return;
    const speed = 0.72 + (6 - ballsLeft) * 0.06;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setBallPos((p) => {
        const np = p + dt * speed;
        if (np >= 1.02) {
          setActive(false);
          setLastCall('DOT');
          const nextBalls = ballsLeft - 1;
          setBallsLeft(nextBalls);
          window.setTimeout(() => {
            if (nextBalls <= 0) setDone(true);
            else {
              setBallPos(0.05);
              setActive(true);
            }
          }, 500);
          return 1.02;
        }
        return np;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, ballsLeft, done]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        swing();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swing]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E7C27D]/50 bg-[#1F1A15] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#F6D37C]">
            {t('cricket_title', locale)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E7C27D]/30 px-3 py-1 text-xs text-[#E8DBC4] hover:bg-[#2F261E]"
          >
            {t('btn_close', locale)}
          </button>
        </div>

        <p className="text-sm text-[#DDD0BA]">{t('cricket_instruction', locale)}</p>

        <div className="flex items-center justify-between rounded-lg bg-[#2B241C] px-4 py-3 tabular-nums">
          <div>
            <div className="text-xs text-[#C7B69B]">{t('cricket_runs', locale)}</div>
            <div className="font-mono-num text-3xl font-bold text-[#F6D37C]">{runs}</div>
          </div>
          <div className="text-center font-display text-2xl font-bold text-[#F28C38]">
            {lastCall || '—'}
          </div>
          <div className="text-right">
            <div className="text-xs text-[#C7B69B]">{t('cricket_balls', locale)}</div>
            <div className="font-mono-num text-3xl font-bold text-[#F5EDE1]">{ballsLeft}</div>
          </div>
        </div>

        {/* Pitch bar with sweet spot */}
        <div className="relative h-14 overflow-hidden rounded-xl bg-[#7C6E4D] border border-[#3B2E1E]">
          {/* Sweet spot crease zone */}
          <div
            className="absolute top-0 bottom-0 bg-[#F2C14E]/35 border-x-2 border-[#F2C14E]"
            style={{ left: '78%', width: '12%' }}
          />
          {/* Ball */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-7 w-7 rounded-full bg-[#D9E838] border-2 border-[#2C2412] shadow-md"
            style={{ left: `${Math.min(96, Math.max(4, ballPos * 100))}%` }}
          />
          {/* Wooden stumps */}
          <div className="absolute right-2 top-2 bottom-2 w-1.5 rounded bg-[#4A2E1A]" />
        </div>

        {done ? (
          <div className="space-y-3 text-center">
            <p className="font-display text-xl text-[#FAF0DD]">
              {t('cricket_done', locale)} · {runs} {t('cricket_runs', locale)}
            </p>
            <button
              type="button"
              onClick={() => onFinish(runs)}
              className="w-full rounded-lg bg-[#D97B29] py-3 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
            >
              {t('btn_close', locale)}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={swing}
            className="w-full rounded-lg bg-[#D97B29] py-3.5 text-base font-bold text-[#1A110A] hover:bg-[#E88C3B] active:scale-[0.98]"
          >
            {t('cricket_swing', locale)}
          </button>
        )}
      </div>
    </div>
  );
}

type OrderType = 'teekha' | 'meetha' | 'mix';
const ORDERS: OrderType[] = ['teekha', 'meetha', 'mix'];

interface PaniPuriProps {
  locale: Locale;
  onFinish: (plates: number, earned: number) => void;
  onClose: () => void;
}

export function PaniPuriMiniGame({ locale, onFinish, onClose }: PaniPuriProps) {
  const [timeLeft, setTimeLeft] = useState(25);
  const [plates, setPlates] = useState(0);
  const [earned, setEarned] = useState(0);
  const [order, setOrder] = useState<OrderType>('teekha');
  const [feedback, setFeedback] = useState<'ok' | 'miss' | null>(null);
  const [done, setDone] = useState(false);

  const serve = useCallback(
    (choice: OrderType) => {
      if (done) return;
      const res = scorePaniPuriServe(order, choice);
      if (res.ok) {
        audioEngine.playSfx('serve');
        setPlates((p) => p + 1);
        setEarned((e) => e + res.moneyDelta);
        setFeedback('ok');
      } else {
        audioEngine.playSfx('miss');
        setFeedback('miss');
      }
      const nextOrder = ORDERS[Math.floor(Math.random() * ORDERS.length)];
      setOrder(nextOrder);
      const orderLine =
        nextOrder === 'teekha'
          ? locale === 'hi'
            ? 'भैया, एक तीखी प्लेट!'
            : locale === 'mr'
              ? 'भाऊ, एक तिखट प्लेट!'
              : 'Hemu bhai, one spicy plate!'
          : nextOrder === 'meetha'
            ? locale === 'hi'
              ? 'मीठी वाली देना भाई!'
              : locale === 'mr'
                ? 'गोड पाणीपुरी द्या!'
                : 'One sweet pani puri please!'
            : locale === 'hi'
              ? 'एक मिक्स प्लेट लगाओ!'
              : locale === 'mr'
                ? 'एक मिक्स प्लेट द्या!'
                : 'One mix plate, bhai!';
      audioEngine.speak(orderLine, locale, 'customer', 'happy', false, 'shop');
      window.setTimeout(() => setFeedback(null), 260);
    },
    [done, locale, order],
  );

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => {
      setTimeLeft((tLeft) => {
        if (tLeft <= 1) {
          clearInterval(timer);
          setDone(true);
          return 0;
        }
        return tLeft - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [done]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') serve('teekha');
      if (e.key === '2') serve('meetha');
      if (e.key === '3') serve('mix');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [serve]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E7C27D]/50 bg-[#221712] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#F6D37C]">
            {t('panipuri_title', locale)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E7C27D]/30 px-3 py-1 text-xs text-[#E8DBC4] hover:bg-[#33241D]"
          >
            {t('btn_close', locale)}
          </button>
        </div>

        <p className="text-sm text-[#DDD0BA]">{t('panipuri_instruction', locale)}</p>

        <div className="flex items-center justify-between rounded-lg bg-[#2E2019] px-4 py-3 tabular-nums">
          <div>
            <div className="text-xs text-[#C7B69B]">{t('pp_served', locale)}</div>
            <div className="font-mono-num text-3xl font-bold text-[#F6D37C]">{plates}</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-[#C7B69B]">₹</div>
            <div className="font-mono-num text-2xl font-bold text-[#95D5B2]">+₹{earned}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#C7B69B]">{t('pp_time', locale)}</div>
            <div className="font-mono-num text-3xl font-bold text-[#F5EDE1]">{timeLeft}s</div>
          </div>
        </div>

        {/* Active customer order card */}
        <div
          className={`rounded-xl border-2 p-5 text-center transition-colors ${
            feedback === 'ok'
              ? 'border-[#52B788] bg-[#1E3329]'
              : feedback === 'miss'
                ? 'border-[#E07A5F] bg-[#3A201B]'
                : 'border-[#F2C14E]/60 bg-[#2C1F17]'
          }`}
        >
          <div className="font-display text-3xl font-bold text-[#FFF3D6]">
            {t(`pp_${order}`, locale).replace(/^[123]\s·\s/, '')}
          </div>
        </div>

        {done ? (
          <div className="space-y-3 text-center">
            <p className="font-display text-xl text-[#FAF0DD]">
              {t('pp_done', locale)} · {plates} · +₹{earned}
            </p>
            <button
              type="button"
              onClick={() => onFinish(plates, earned)}
              className="w-full rounded-lg bg-[#D97B29] py-3 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
            >
              {t('btn_close', locale)}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => serve('teekha')}
              className="rounded-lg bg-[#2E6F56] py-3.5 text-sm font-bold text-[#FAF2E1] hover:bg-[#3A8468]"
            >
              {t('pp_teekha', locale)}
            </button>
            <button
              type="button"
              onClick={() => serve('meetha')}
              className="rounded-lg bg-[#9C4A22] py-3.5 text-sm font-bold text-[#FAF2E1] hover:bg-[#B8592A]"
            >
              {t('pp_meetha', locale)}
            </button>
            <button
              type="button"
              onClick={() => serve('mix')}
              className="rounded-lg bg-[#C99028] py-3.5 text-sm font-bold text-[#1A110A] hover:bg-[#E0A635]"
            >
              {t('pp_mix', locale)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
