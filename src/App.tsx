import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  Music,
  Pause,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { audioEngine } from './game/audio';
import { DIALOGUE_SCENES, pickText, t } from './game/i18n';
import {
  advanceClock,
  applyDialogueEffect,
  computeEnding,
  createInitialGameData,
  formatClock,
  getSceneForNpc,
  getTimePeriod,
  listSaveSlots,
  loadGameFromSlot,
  loadSavedLocale,
  LOCALE_STORAGE_KEY,
  restToNextDay,
  saveGameToSlot,
} from './game/simulation';
import type {
  AudioSettings,
  DialogueChoice,
  DialogueEffect,
  EndingResult,
  GameData,
  InteractableDef,
  Locale,
  LocationId,
  ScreenState,
} from './game/types';
import { DialogueModal } from './components/DialogueModal';
import { EndingModal } from './components/EndingModal';
import {
  EverydayActivityModal,
  type EverydayActivityKind,
  type EverydayActivityResult,
} from './components/EverydayActivityModal';
import { IoTWorkbenchActivity } from './components/IoTWorkbenchActivity';
import { CricketMiniGame, PaniPuriMiniGame } from './components/MiniGames';
import { PhoneDrawer } from './components/PhoneDrawer';
import { SettingsModal } from './components/SettingsModal';
import { TeaMakingActivity } from './components/TeaMakingActivity';
import { TitleScreen } from './components/TitleScreen';
import { WorldCanvas } from './components/WorldCanvas';
import type { IoTProjectId, TeaEvaluation } from './game/activities';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'title';
  });

  const [gameData, setGameData] = useState<GameData>(() => {
    const savedLoc = loadSavedLocale();
    const base = createInitialGameData(savedLoc ?? 'en');
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('autostart') === '1') {
        const validLocs: LocationId[] = ['home', 'passage', 'street', 'maidan', 'station', 'train', 'marine'];
        const locParam = qs.get('loc') as LocationId | null;
        if (locParam && validLocs.includes(locParam)) {
          base.location = locParam;
          base.playerX = locParam === 'street' ? 0.62 : locParam === 'train' ? 0.36 : 0.34;
          base.tutorialSeen = true;
        }
        const timeParam = qs.get('time');
        if (timeParam !== null && Number.isFinite(Number(timeParam))) {
          base.timeMinutes = Math.max(0, Math.min(1439, Math.round(Number(timeParam))));
        }
        const pxParam = qs.get('px');
        if (pxParam !== null && Number.isFinite(Number(pxParam))) {
          base.playerX = Math.max(0.08, Math.min(0.92, Number(pxParam)));
        }
        if (qs.get('bhajan') === '1') {
          base.trainBhajanActive = true;
        } else if (qs.get('bhajan') === '0') {
          base.trainBhajanActive = false;
        }
      }
    }
    return base;
  });

  const [hasSave, setHasSave] = useState<boolean>(() =>
    listSaveSlots().some((s) => s.exists),
  );
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [miniGame, setMiniGame] = useState<'cricket' | 'panipuri' | null>(null);
  const [teaOpen, setTeaOpen] = useState(false);
  const [iotOpen, setIotOpen] = useState(false);
  const [everydayActivity, setEverydayActivity] = useState<EverydayActivityKind | null>(null);
  const [nearest, setNearest] = useState<InteractableDef | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ending, setEnding] = useState<EndingResult | null>(null);

  const anyModalOpen =
    phoneOpen || Boolean(miniGame) || teaOpen || iotOpen || Boolean(everydayActivity);

  useEffect(() => {
    audioEngine.checkServerTts().catch(() => {});
    if (typeof window !== 'undefined') {
      (window as unknown as { __abhiAudioState?: () => ReturnType<typeof audioEngine.getDebugAudioState> }).__abhiAudioState =
        () => audioEngine.getDebugAudioState();
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Keep audio engine synced with location, weather, bhajan state, and ducking
  useEffect(() => {
    audioEngine.applySettings(gameData.audio);
    audioEngine.setContext(gameData.location, gameData.weather, gameData.trainBhajanActive);
    audioEngine.setDucking(Boolean(activeSceneId) || screen === 'paused');
  }, [gameData.audio, gameData.location, gameData.weather, gameData.trainBhajanActive, activeSceneId, screen]);

  // Keyboard shortcuts: P/Esc pause, M mute
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title') return;
      const k = e.key.toLowerCase();
      if (k === 'm') {
        audioEngine.unlock();
        setGameData((prev) => ({
          ...prev,
          audio: { ...prev.audio, muted: !prev.audio.muted },
        }));
      } else if (k === 'p' || e.key === 'Escape') {
        if (phoneOpen) {
          setPhoneOpen(false);
        } else if (activeSceneId) {
          setActiveSceneId(null);
          setActiveNodeId(null);
          audioEngine.stopSpeech();
        } else if (teaOpen) {
          setTeaOpen(false);
        } else if (iotOpen) {
          setIotOpen(false);
        } else if (everydayActivity) {
          setEverydayActivity(null);
        } else if (miniGame) {
          setMiniGame(null);
        } else if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, phoneOpen, activeSceneId, miniGame, teaOpen, iotOpen, everydayActivity]);

  const handleLocaleChange = useCallback((loc: Locale) => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, loc);
    } catch {
      // ignore
    }
    setGameData((prev) => ({ ...prev, locale: loc }));
  }, []);

  const handleStart = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('door');
    setGameData((prev) => ({
      ...createInitialGameData(prev.locale),
      audio: prev.audio,
    }));
    setEnding(null);
    setActiveSceneId(null);
    setActiveNodeId(null);
    setPhoneOpen(false);
    setMiniGame(null);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  }, []);

  const handleContinue = useCallback(() => {
    audioEngine.unlock();
    const slot = listSaveSlots().find((s) => s.exists);
    if (slot) {
      const loaded = loadGameFromSlot(slot.slot);
      if (loaded) {
        setGameData(loaded);
        setScreen('playing');
        showToast(t('loaded_ok', loaded.locale));
        return;
      }
    }
    handleStart();
  }, [handleStart, showToast]);

  const openScene = useCallback((sceneId: string) => {
    const scene = DIALOGUE_SCENES[sceneId];
    if (!scene) return;
    audioEngine.playSfx('click');
    setActiveSceneId(sceneId);
    setActiveNodeId(scene.startNodeId);
    setPhoneOpen(false);
  }, []);

  const handleTravel = useCallback(
    (loc: LocationId) => {
      audioEngine.playSfx('door');
      setPhoneOpen(false);
      let bhajanTriggered = false;
      setGameData((prev) => {
        const adv = advanceClock(prev, 20);
        const startX =
          loc === 'home' ? 0.25 : loc === 'passage' ? 0.18 : loc === 'train' ? 0.36 : 0.22;
        const bhajan = loc === 'train' ? (!prev.flags.rode_train_once || Math.random() < 0.72) : false;
        bhajanTriggered = bhajan;
        if (loc === 'station') {
          audioEngine.playStationChime();
        }
        return {
          ...prev,
          location: loc,
          playerX: startX,
          day: adv.day,
          timeMinutes: adv.timeMinutes,
          weather: adv.weather,
          trainBhajanActive: bhajan,
          flags: loc === 'train' ? { ...prev.flags, rode_train_once: true } : prev.flags,
        };
      });
      if (loc === 'station') {
        showToast(t('announce_sion', gameData.locale));
      } else if (loc === 'train' && bhajanTriggered) {
        openScene('train_bhajan_scene');
      }
    },
    [gameData.locale, openScene, showToast],
  );

  const handleInteract = useCallback(
    (item: InteractableDef) => {
      audioEngine.unlock();
      if (item.kind === 'door' && item.targetLocation) {
        handleTravel(item.targetLocation);
        return;
      }
      if (item.kind === 'minigame' && item.miniGame) {
        audioEngine.playSfx('click');
        setMiniGame(item.miniGame);
        return;
      }
      if (item.kind === 'npc' && item.characterId) {
        const sceneId = getSceneForNpc(gameData, item.characterId);
        openScene(sceneId);
        return;
      }
      if (item.kind === 'object') {
        if (item.objectAction === 'tv') {
          audioEngine.playSfx('click');
          setGameData((prev) => {
            const adv = advanceClock(prev, 45);
            return {
              ...prev,
              ...adv,
              energy: Math.min(100, prev.energy + 12),
              shruMood: 'calm',
            };
          });
          showToast(t('toast_tv_watched', gameData.locale));
        } else if (item.objectAction === 'kitchen') {
          audioEngine.playSfx('pickup');
          setTeaOpen(true);
        } else if (item.objectAction === 'iot_bench') {
          audioEngine.playSfx('pickup');
          setIotOpen(true);
        } else if (
          item.objectAction === 'broom' ||
          item.objectAction === 'wardrobe' ||
          item.objectAction === 'eat' ||
          item.objectAction === 'study' ||
          item.objectAction === 'kirana' ||
          item.objectAction === 'ticket_counter'
        ) {
          audioEngine.playSfx('click');
          setEverydayActivity(item.objectAction);
        } else if (item.objectAction === 'bed') {
          audioEngine.playSfx('door');
          setGameData((prev) => {
            const next = restToNextDay(prev);
            if (next.day >= 7 && !next.endingShown) {
              setEnding(computeEnding(next));
              setScreen('gameover');
              return { ...next, endingShown: true };
            }
            return next;
          });
          showToast(t('toast_new_day', gameData.locale));
        } else if (item.objectAction === 'train_board') {
          if (!gameData.trainTicketDest && !gameData.inventory.some((i) => i.id === 'item_train_ticket')) {
            setEverydayActivity('ticket_counter');
            showToast('Buy a local train ticket at the counter first.');
          } else {
            handleTravel('train');
          }
        } else if (item.objectAction === 'talk_hemu') {
          const sceneId = getSceneForNpc(gameData, 'hemu');
          openScene(sceneId);
        } else if (item.objectAction === 'stall_customer') {
          audioEngine.playSfx('click');
          setGameData((prev) => ({
            ...prev,
            ...advanceClock(prev, 10),
            socialScore: Math.min(100, prev.socialScore + 3),
            shruMood: 'happy',
          }));
          showToast(t('toast_stall_customer', gameData.locale));
        } else if (item.objectAction === 'window' || item.objectAction === 'sea_breeze') {
          audioEngine.playSfx('click');
          setGameData((prev) => ({
            ...prev,
            ...advanceClock(prev, 25),
            energy: Math.min(100, prev.energy + 8),
            shruMood: 'calm',
          }));
        }
      }
    },
    [gameData, handleTravel, openScene, showToast],
  );

  const handleTeaComplete = useCallback(
    (result: TeaEvaluation, cupsServed: number) => {
      setTeaOpen(false);
      setGameData((prev) => {
        const adv = advanceClock(prev, 35);
        return applyDialogueEffect(
          {
            ...prev,
            ...adv,
            energy: Math.max(0, Math.min(100, prev.energy + result.energyDelta)),
          },
          {
            addItem: 'item_chai',
            familyHarmony: result.harmonyDelta,
            relations: {
              hemu: {
                affection: cupsServed > 0 ? Math.max(-2, Math.round(result.harmonyDelta * 0.8)) : 0,
                mood: result.score >= 70 ? 'happy' : 'teasing',
                addMemory: `tea_${result.verdict}`,
              },
              lata: {
                affection: cupsServed > 0 ? Math.round(result.harmonyDelta * 0.8) : 0,
                frustration: result.score >= 70 ? -6 : 2,
                mood: result.score >= 70 ? 'happy' : 'stressed',
              },
              riyu: {
                affection: result.score >= 50 ? 4 : 2,
                mood: 'teasing',
              },
            },
          },
        );
      });
      showToast(
        `${t('toast_chai_made', gameData.locale)} (${result.score}/100 · ${result.verdict.replace('_', ' ')})`,
      );
    },
    [gameData.locale, showToast],
  );

  const handleIoTComplete = useCallback(
    (projectId: IoTProjectId) => {
      setIotOpen(false);
      setGameData((prev) => {
        const adv = advanceClock(prev, 65);
        return applyDialogueEffect(
          {
            ...prev,
            ...adv,
            energy: Math.max(0, prev.energy - 8),
            money: prev.money + 120,
          },
          {
            iotProgress: 18,
            flag: `iot_${projectId}_done`,
            relations: {
              hemu: { respect: 8, mood: 'proud' },
              meera: { affection: 5, respect: 8 },
            },
          },
        );
      });
      showToast(`${t('toast_iot_tinker', gameData.locale)} (+₹120 local build bonus)`);
    },
    [gameData.locale, showToast],
  );

  const handleEverydayComplete = useCallback(
    (res: EverydayActivityResult) => {
      setEverydayActivity(null);
      setGameData((prev) => {
        const adv = advanceClock(prev, 25);
        const inv = prev.inventory.map((it) => ({ ...it }));
        if (res.addItems) {
          for (const add of res.addItems) {
            const existing = inv.find((x) => x.id === add.id);
            if (existing) existing.count += add.count;
            else inv.push({ id: add.id, count: add.count });
          }
        }
        return {
          ...prev,
          ...adv,
          inventory: inv,
          money: Math.max(0, prev.money + (res.moneyDelta ?? 0)),
          energy: Math.max(0, Math.min(100, prev.energy + (res.energyDelta ?? 0))),
          familyHarmony: Math.max(0, Math.min(100, prev.familyHarmony + (res.harmonyDelta ?? 0))),
          iotProgress: Math.max(0, Math.min(100, prev.iotProgress + (res.iotDelta ?? 0))),
          outfitId: res.outfitId ?? prev.outfitId,
          trainTicketDest: res.trainTicketDest ?? prev.trainTicketDest,
        };
      });
      showToast(res.toastText);
    },
    [showToast],
  );

  const finishScene = useCallback(
    (sceneId: string) => {
      const scene = DIALOGUE_SCENES[sceneId];
      setActiveSceneId(null);
      setActiveNodeId(null);
      audioEngine.stopSpeech();
      setGameData((prev) => {
        const completed = prev.completedScenes.includes(sceneId)
          ? prev.completedScenes
          : [...prev.completedScenes, sceneId];
        const history = [
          ...prev.history,
          {
            id: `${sceneId}_${Date.now()}`,
            day: prev.day,
            sceneId,
            labelKey: scene ? pickText(scene.title, prev.locale) : sceneId,
          },
        ];
        const adv = advanceClock(prev, 25);
        return { ...prev, ...adv, completedScenes: completed, history };
      });
    },
    [],
  );

  const handleChoose = useCallback(
    (choice: DialogueChoice) => {
      audioEngine.playSfx('click');
      if (choice.effect) {
        setGameData((prev) => applyDialogueEffect(prev, choice.effect));
        if (choice.effect.toastKey) {
          showToast(t(choice.effect.toastKey, gameData.locale));
        }
        if (choice.effect.startMiniGame) {
          setActiveSceneId(null);
          setActiveNodeId(null);
          setMiniGame(choice.effect.startMiniGame);
          return;
        }
      }
      if (choice.nextNodeId) {
        setActiveNodeId(choice.nextNodeId);
      } else if (activeSceneId) {
        finishScene(activeSceneId);
      }
    },
    [activeSceneId, finishScene, gameData.locale, showToast],
  );

  const handleAdvanceDialogue = useCallback(() => {
    if (!activeSceneId || !activeNodeId) return;
    const scene = DIALOGUE_SCENES[activeSceneId];
    const node = scene?.nodes[activeNodeId];
    if (!node) {
      finishScene(activeSceneId);
      return;
    }
    if (node.effect) {
      setGameData((prev) => applyDialogueEffect(prev, node.effect));
      if (node.effect.toastKey) {
        showToast(t(node.effect.toastKey, gameData.locale));
      }
    }
    if (node.nextNodeId) {
      setActiveNodeId(node.nextNodeId);
    } else {
      finishScene(activeSceneId);
    }
  }, [activeSceneId, activeNodeId, finishScene, gameData.locale, showToast]);

  const handleReplyMessage = useCallback(
    (msgId: string, replyKey: string, effect: DialogueEffect) => {
      audioEngine.playSfx('reward');
      setGameData((prev) => {
        const applied = applyDialogueEffect(prev, effect);
        return {
          ...applied,
          messages: applied.messages.map((m) =>
            m.id === msgId ? { ...m, read: true, replied: replyKey } : m,
          ),
        };
      });
    },
    [],
  );

  const handleMarkRead = useCallback((msgId: string) => {
    setGameData((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === msgId ? { ...m, read: true } : m)),
    }));
  }, []);

  const handleSaveSlot = useCallback(
    (slot: number) => {
      if (saveGameToSlot(slot, gameData)) {
        setHasSave(true);
        showToast(t('saved_ok', gameData.locale));
      }
    },
    [gameData, showToast],
  );

  const handleLoadSlot = useCallback(
    (slot: number) => {
      const loaded = loadGameFromSlot(slot);
      if (loaded) {
        setGameData(loaded);
        setScreen('playing');
        showToast(t('loaded_ok', loaded.locale));
      }
    },
    [showToast],
  );

  const handleAudioChange = useCallback((audio: AudioSettings) => {
    setGameData((prev) => ({ ...prev, audio }));
  }, []);

  const unreadCount = useMemo(
    () => gameData.messages.filter((m) => !m.read).length,
    [gameData.messages],
  );

  const activeScene = activeSceneId ? DIALOGUE_SCENES[activeSceneId] : null;
  const activeNode = activeScene && activeNodeId ? activeScene.nodes[activeNodeId] : null;
  const loc = gameData.locale;
  const period = getTimePeriod(gameData.timeMinutes);

  if (screen === 'title') {
    return (
      <TitleScreen
        locale={loc}
        hasSave={hasSave}
        onLocaleChange={handleLocaleChange}
        onStart={handleStart}
        onContinue={handleContinue}
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181310]">
      {/* Live 2.5D interactive canvas with unified human-scale camera */}
      <WorldCanvas
        gameData={gameData}
        paused={screen !== 'playing' || anyModalOpen}
        inDialogue={Boolean(activeScene && activeNode)}
        activeSpeaker={activeNode?.speaker ?? null}
        dialogueSpeakerNpc={
          activeScene
            ? (activeNode?.speaker !== 'shru'
                ? activeNode?.speaker ?? null
                : activeScene.nodes[activeScene.startNodeId]?.speaker ?? null)
            : null
        }
        isArgument={activeScene?.moodTheme === 'tense'}
        onMoveX={(x) => setGameData((prev) => ({ ...prev, playerX: x }))}
        onInteract={handleInteract}
        onNearestChange={setNearest}
      />

      {/* Minimal world-matched perimeter HUD (pointer-events-none wrapper) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-3 md:p-4">
        {/* Top-left compact time / location / money cluster */}
        <div className="pointer-events-auto rounded-xl border border-[#E7C27D]/35 bg-[#1B1410]/88 px-3.5 py-2 shadow-lg">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E8C57B]">
            <span className="font-semibold text-[#FAF0DD]">
              {t(`loc_${gameData.location}`, loc)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {t('day_label', loc)} {gameData.day}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatClock(gameData.timeMinutes)}</span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#D6C6AE] tabular-nums">
            <span className="inline-flex items-center gap-1">
              {gameData.weather === 'rain' ? (
                <CloudRain className="h-3.5 w-3.5 text-[#8ECAE6]" />
              ) : gameData.weather === 'breezy' ? (
                <Wind className="h-3.5 w-3.5 text-[#C8D5B9]" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#F2C14E]" />
              )}
              <span>{t(`weather_${gameData.weather}`, loc)}</span>
            </span>
            <span>{t(`period_${period}`, loc)}</span>
            <span className="font-mono-num font-semibold text-[#95D5B2]">₹{gameData.money}</span>
            <span className="font-mono-num">
              {t('energy_label', loc)} {Math.round(gameData.energy)}
            </span>
          </div>
        </div>

        {/* Top-right compact utility controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          {gameData.location === 'train' && gameData.trainBhajanActive && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#F2C14E]/40 bg-[#231912]/90 px-3 py-2 text-xs text-[#F6D37C]">
              <Music className="h-3.5 w-3.5" />
              <span>{t('bhajan_indicator', loc)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              setPhoneOpen(true);
            }}
            aria-label={t('btn_phone', loc)}
            className="flex items-center gap-1.5 rounded-lg border border-[#E7C27D]/35 bg-[#1B1410]/90 px-3 py-2 text-xs font-semibold text-[#FAF0DD] hover:bg-[#2C2119]"
          >
            <Smartphone className="h-4 w-4 text-[#F2C14E]" />
            <span>{t('btn_phone', loc)}</span>
            {unreadCount > 0 && (
              <span className="font-mono-num text-[#F2C14E]">({unreadCount})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              setGameData((prev) => ({
                ...prev,
                audio: { ...prev.audio, muted: !prev.audio.muted },
              }));
            }}
            aria-label={gameData.audio.muted ? t('audio_muted', loc) : 'Sound on'}
            title={gameData.audio.muted ? t('audio_muted', loc) : 'Sound on'}
            className="rounded-lg border border-[#E7C27D]/35 bg-[#1B1410]/90 p-2 text-[#FAF0DD] hover:bg-[#2C2119]"
          >
            {gameData.audio.muted ? (
              <VolumeX className="h-4 w-4 text-[#E07A5F]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#F2C14E]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setScreen('paused')}
            aria-label={t('btn_settings', loc)}
            className="rounded-lg border border-[#E7C27D]/35 bg-[#1B1410]/90 p-2 text-[#FAF0DD] hover:bg-[#2C2119]"
          >
            <Pause className="h-4 w-4 text-[#FAF0DD]" />
          </button>
        </div>
      </div>

      {/* Brief first-morning tutorial hint (dismissable) */}
      {!gameData.tutorialSeen && screen === 'playing' && !activeScene && !anyModalOpen && (
        <div className="fixed bottom-20 left-4 right-4 z-20 max-w-sm rounded-xl border border-[#F2C14E]/45 bg-[#1B1410]/94 p-4 shadow-xl md:bottom-4 md:right-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#F6D37C]">
                {t('tutorial_title', loc)}
              </div>
              <p className="text-xs leading-relaxed text-[#E3D5BE]">
                {t('tutorial_body', loc)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGameData((prev) => ({ ...prev, tutorialSeen: true }))}
              className="rounded-md bg-[#D97B29] px-2.5 py-1 text-xs font-bold text-[#1A110A]"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Compact bottom quick-action strip for hands-on activities & nearest object */}
      {screen === 'playing' && !activeScene && !anyModalOpen && (
        <div className="pointer-events-none fixed bottom-3 right-3 left-3 z-20 flex flex-wrap items-center justify-end gap-2">
          {gameData.location === 'home' && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E7C27D]/30 bg-[#1B1410]/88 p-1.5 shadow-lg">
              <button
                type="button"
                data-testid="quick-tea"
                onClick={() => setTeaOpen(true)}
                className="rounded-md bg-[#33261C] px-2.5 py-1.5 text-xs font-semibold text-[#F6D37C] hover:bg-[#463325]"
              >
                Chai
              </button>
              <button
                type="button"
                data-testid="quick-iot"
                onClick={() => setIotOpen(true)}
                className="rounded-md bg-[#1D303A] px-2.5 py-1.5 text-xs font-semibold text-[#8ECAE6] hover:bg-[#25404E]"
              >
                IoT Bench
              </button>
              <button
                type="button"
                data-testid="quick-wardrobe"
                onClick={() => setEverydayActivity('wardrobe')}
                className="rounded-md bg-[#2E241C] px-2.5 py-1.5 text-xs font-medium text-[#EADDC8] hover:bg-[#3F3025]"
              >
                Outfit
              </button>
              <button
                type="button"
                data-testid="quick-broom"
                onClick={() => setEverydayActivity('broom')}
                className="rounded-md bg-[#2E241C] px-2.5 py-1.5 text-xs font-medium text-[#EADDC8] hover:bg-[#3F3025]"
              >
                Sweep
              </button>
              <button
                type="button"
                data-testid="quick-eat"
                onClick={() => setEverydayActivity('eat')}
                className="rounded-md bg-[#2E241C] px-2.5 py-1.5 text-xs font-medium text-[#EADDC8] hover:bg-[#3F3025]"
              >
                Eat
              </button>
              <button
                type="button"
                data-testid="quick-study"
                onClick={() => setEverydayActivity('study')}
                className="rounded-md bg-[#2E241C] px-2.5 py-1.5 text-xs font-medium text-[#EADDC8] hover:bg-[#3F3025]"
              >
                Study
              </button>
            </div>
          )}
          {nearest && (
            <button
              type="button"
              data-testid="btn-interact-nearest"
              onClick={() => handleInteract(nearest)}
              className="pointer-events-auto rounded-lg bg-[#D97B29] px-4 py-2 text-xs md:text-sm font-bold text-[#1A110A] shadow-lg hover:bg-[#E88C3B]"
            >
              E · {t(nearest.labelKey, loc)}
            </button>
          )}
        </div>
      )}

      {/* Toast message */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-lg border border-[#F2C14E]/50 bg-[#1B1410]/95 px-4 py-2 text-xs md:text-sm font-medium text-[#FAF0DD] shadow-xl">
          {toast}
        </div>
      )}

      {/* Active Dialogue overlay */}
      {activeScene && activeNode && (
        <DialogueModal
          scene={activeScene}
          node={activeNode}
          locale={loc}
          ttsEnabled={gameData.audio.ttsEnabled}
          onChoose={handleChoose}
          onAdvance={handleAdvanceDialogue}
        />
      )}

      {/* Phone Drawer */}
      {phoneOpen && (
        <PhoneDrawer
          data={gameData}
          onClose={() => setPhoneOpen(false)}
          onReplyMessage={handleReplyMessage}
          onMarkRead={handleMarkRead}
          onTravel={handleTravel}
          onConcludeChapter={() => {
            setPhoneOpen(false);
            setEnding(computeEnding(gameData));
            setScreen('gameover');
          }}
        />
      )}

      {/* Mini-Games */}
      {miniGame === 'cricket' && (
        <CricketMiniGame
          locale={loc}
          onClose={() => setMiniGame(null)}
          onFinish={(runs) => {
            setMiniGame(null);
            setGameData((prev) => ({
              ...prev,
              ...advanceClock(prev, 60),
              energy: Math.max(0, prev.energy - 12),
              bestCricketScore: Math.max(prev.bestCricketScore, runs),
              socialScore: Math.min(100, prev.socialScore + Math.round(runs / 2)),
              shruMood: runs >= 10 ? 'happy' : prev.shruMood,
            }));
          }}
        />
      )}

      {miniGame === 'panipuri' && (
        <PaniPuriMiniGame
          locale={loc}
          onClose={() => setMiniGame(null)}
          onFinish={(plates, earned) => {
            setMiniGame(null);
            setGameData((prev) =>
              applyDialogueEffect(
                {
                  ...prev,
                  ...advanceClock(prev, 60),
                  money: prev.money + earned,
                  bestPaniPuriScore: Math.max(prev.bestPaniPuriScore, plates),
                  energy: Math.max(0, prev.energy - 10),
                },
                {
                  familyHarmony: 6,
                  relations: {
                    hemu: {
                      affection: 10,
                      respect: 10,
                      mood: 'proud',
                      addMemory: 'helped_evening_cart',
                    },
                  },
                },
              ),
            );
          }}
        />
      )}

      {/* Interactive Tea-Making Kitchen Workstation */}
      {teaOpen && (
        <TeaMakingActivity
          locale={loc}
          onComplete={handleTeaComplete}
          onClose={() => setTeaOpen(false)}
        />
      )}

      {/* Interactive IoT Electronics Workbench */}
      {iotOpen && (
        <IoTWorkbenchActivity
          locale={loc}
          onComplete={handleIoTComplete}
          onClose={() => setIotOpen(false)}
        />
      )}

      {/* Interactive Everyday Activities */}
      {everydayActivity && (
        <EverydayActivityModal
          kind={everydayActivity}
          data={gameData}
          onComplete={handleEverydayComplete}
          onClose={() => setEverydayActivity(null)}
        />
      )}

      {/* Pause & Settings Modal */}
      {screen === 'paused' && (
        <SettingsModal
          locale={loc}
          audio={gameData.audio}
          onLocaleChange={handleLocaleChange}
          onAudioChange={handleAudioChange}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onResume={() => setScreen('playing')}
          onRestart={handleStart}
          onTitle={() => setScreen('title')}
        />
      )}

      {/* Ending Summary Modal */}
      {screen === 'gameover' && ending && (
        <EndingModal
          ending={ending}
          locale={loc}
          onKeepLiving={() => {
            setEnding(null);
            setScreen('playing');
          }}
          onPlayAgain={handleStart}
        />
      )}
    </div>
  );
}
