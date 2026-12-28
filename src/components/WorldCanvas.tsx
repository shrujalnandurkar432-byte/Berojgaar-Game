import { useEffect, useRef } from 'react';
import { audioEngine } from '../game/audio';
import { drawRealisticCharacter } from '../game/characterRenderer';
import {
  createInitialTrainState,
  createStallCustomers,
  createStationCrowd,
  createTrainPassengers,
  getHemuPhaseLabel,
  getHemuWorkPhase,
  getStallCustomerCount,
  getStationCrowdDensity,
  getTrainCrowdDensity,
  updateStationTrain,
  type CrowdDensity,
  type CrowdNpc,
  type StationTrainState,
} from '../game/crowdSystem';
import {
  drawBagGraphic,
  drawCommuterNpc,
  drawDetailedPaniPuriThela,
  drawFobRailingFront,
  drawStationArchitectureBack,
} from '../game/environmentRenderer';
import { getSignText, t } from '../game/i18n';
import {
  advanceWalkPhase,
  computeTargetCamera,
  dampValue,
  LOCATION_SCALE,
  resolveCameraRect,
  screenToWorldX,
  type CameraState,
  type CameraViewportRect,
} from '../game/scaleAndCamera';
import { formatClock, getTimePeriod } from '../game/simulation';
import type { CharacterId, GameData, InteractableDef, WorldSignDef } from '../game/types';
import { LOCATION_INTERACTABLES, LOCATION_SIGNS, WORLD_BACKDROPS } from '../game/worldData';

interface Props {
  gameData: GameData;
  paused: boolean;
  inDialogue: boolean;
  activeSpeaker: CharacterId | null;
  dialogueSpeakerNpc: CharacterId | null;
  isArgument: boolean;
  onMoveX: (x: number) => void;
  onInteract: (item: InteractableDef) => void;
  onNearestChange: (item: InteractableDef | null) => void;
}

export function WorldCanvas({
  gameData,
  paused,
  inDialogue,
  activeSpeaker,
  dialogueSpeakerNpc,
  isArgument,
  onMoveX,
  onInteract,
  onNearestChange,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(gameData);
  const pausedRef = useRef(paused);
  const dialogueRef = useRef({ inDialogue, activeSpeaker, dialogueSpeakerNpc, isArgument });
  const onMoveXRef = useRef(onMoveX);
  const onInteractRef = useRef(onInteract);
  const onNearestRef = useRef(onNearestChange);

  const playerXRef = useRef(gameData.playerX);
  const playerSpeedRef = useRef(0);
  const facingRef = useRef<1 | -1>(1);
  const walkPhaseRef = useRef(0);
  const targetXRef = useRef<number | null>(null);
  const pendingInteractRef = useRef<InteractableDef | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const lastNearestIdRef = useRef<string | null>(null);
  const lastLocationRef = useRef(gameData.location);
  const reachTimerRef = useRef(0);

  // Third-person smooth camera state
  const initSpec = LOCATION_SCALE[gameData.location];
  const camRef = useRef<CameraState>({
    x: gameData.playerX,
    y: initSpec.exploreFocusY,
    zoom: initSpec.exploreZoom,
  });
  const camRectRef = useRef<CameraViewportRect>({ drawX: 0, drawY: 0, drawW: 1440, drawH: 900 });

  // Dynamic crowds & arriving station train state
  const stationCrowdRef = useRef<CrowdNpc[]>(createStationCrowd(gameData.timeMinutes));
  const stationDensityRef = useRef<CrowdDensity>(getStationCrowdDensity(gameData.timeMinutes));
  const trainKeyRef = useRef<string>(`${getTrainCrowdDensity(gameData.timeMinutes)}_${gameData.trainBhajanActive ? 1 : 0}`);
  const trainPassengersRef = useRef<CrowdNpc[]>(
    createTrainPassengers(getTrainCrowdDensity(gameData.timeMinutes), gameData.trainBhajanActive),
  );
  const stallCountRef = useRef<number>(getStallCustomerCount(gameData.timeMinutes));
  const stallCustomersRef = useRef<CrowdNpc[]>(createStallCustomers(gameData.timeMinutes));
  const streetPassersRef = useRef<CrowdNpc[]>(
    createStationCrowd(780)
      .filter((n) => !n.isFarPlatform && !n.isFob && n.activity === 'walk')
      .slice(0, 3)
      .map((n, i) => ({
        ...n,
        id: `lane_pass_${i}`,
        x: 0.14 + i * 0.34,
        yOffset: -0.055,
        depthScale: 0.84,
        minX: -0.08,
        maxX: 1.08,
        walkSpeed: 0.022 + i * 0.006,
      })),
  );
  const trainStateRef = useRef<StationTrainState>(createInitialTrainState());
  const trainUrlAppliedRef = useRef(false);

  // Pooled rain particles
  const rainPoolRef = useRef<{ x: number; y: number; s: number; len: number }[]>(
    Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.7 + Math.random() * 0.85,
      len: 14 + Math.random() * 14,
    })),
  );

  // Independent NPC subtle micro-pacing offsets
  const npcOffsetsRef = useRef<Record<string, { dx: number; targetDx: number; timer: number; phase: number; facing: 1 | -1 }>>({});

  useEffect(() => {
    const locChanged = gameData.location !== lastLocationRef.current;
    stateRef.current = gameData;
    if (locChanged) {
      lastLocationRef.current = gameData.location;
      playerXRef.current = gameData.playerX;
      targetXRef.current = null;
      pendingInteractRef.current = null;
      const spec = LOCATION_SCALE[gameData.location];
      camRef.current = { x: gameData.playerX, y: spec.exploreFocusY, zoom: spec.exploreZoom };
    } else if (Math.abs(playerXRef.current - gameData.playerX) > 0.16) {
      playerXRef.current = gameData.playerX;
    }
  }, [gameData]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      keysRef.current.clear();
      targetXRef.current = null;
    }
  }, [paused]);

  useEffect(() => {
    dialogueRef.current = { inDialogue, activeSpeaker, dialogueSpeakerNpc, isArgument };
  }, [inDialogue, activeSpeaker, dialogueSpeakerNpc, isArgument]);

  useEffect(() => {
    onMoveXRef.current = onMoveX;
    onInteractRef.current = onInteract;
    onNearestRef.current = onNearestChange;
  }, [onMoveX, onInteract, onNearestChange]);

  // Preload all unique backdrops once
  useEffect(() => {
    const urls = new Set(Object.values(WORLD_BACKDROPS));
    urls.forEach((url) => {
      if (!imagesRef.current[url]) {
        const img = new Image();
        img.src = url;
        imagesRef.current[url] = img;
      }
    });
  }, []);

  // Keyboard handlers (WASD, Arrows, Shift Run, E Interact)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd' || k === 'shift') {
        keysRef.current.add(k);
        if (k !== 'shift') {
          targetXRef.current = null;
          pendingInteractRef.current = null;
        }
      }
      if (k === 'e' || k === 'enter') {
        const list = LOCATION_INTERACTABLES[stateRef.current.location] || [];
        const nearest = findNearest(playerXRef.current, list, 0.11);
        if (nearest) {
          e.preventDefault();
          reachTimerRef.current = 0.55;
          facingRef.current = nearest.x >= playerXRef.current ? 1 : -1;
          onInteractRef.current(nearest);
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const handleBlur = () => {
      keysRef.current.clear();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Main render & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let syncTimer = 0;
    let lastDrawTs = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const tick = (now: number) => {
      const minGap = pausedRef.current && !dialogueRef.current.inDialogue ? 160 : 38;
      if (lastDrawTs !== 0 && now - lastDrawTs < minGap) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      lastDrawTs = now;
      elapsed += dt;

      const dState = dialogueRef.current;

      const cur = stateRef.current;
      const spec = LOCATION_SCALE[cur.location];
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      // 1. Distance-synced player movement (Zero sliding feet!)
      let speedNorm = 0;
      if (!pausedRef.current && !dState.inDialogue) {
        let dir = 0;
        if (keysRef.current.has('arrowleft') || keysRef.current.has('a')) dir -= 1;
        if (keysRef.current.has('arrowright') || keysRef.current.has('d')) dir += 1;

        const running = keysRef.current.has('shift');
        const speed = running ? 0.25 : 0.145; // believable ~1.1m/s walk, ~1.8m/s jog
        const prevX = playerXRef.current;

        if (dir !== 0) {
          playerXRef.current = Math.max(spec.walkMinX, Math.min(spec.walkMaxX, playerXRef.current + dir * speed * dt));
          facingRef.current = dir > 0 ? 1 : -1;
          speedNorm = running ? 1 : 0.52;
        } else if (targetXRef.current !== null) {
          const diff = targetXRef.current - playerXRef.current;
          if (Math.abs(diff) > 0.012) {
            const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
            playerXRef.current = Math.max(spec.walkMinX, Math.min(spec.walkMaxX, playerXRef.current + step));
            facingRef.current = diff > 0 ? 1 : -1;
            speedNorm = 0.52;
          } else {
            targetXRef.current = null;
            if (pendingInteractRef.current) {
              const item = pendingInteractRef.current;
              pendingInteractRef.current = null;
              reachTimerRef.current = 0.55;
              facingRef.current = item.x >= playerXRef.current ? 1 : -1;
              onInteractRef.current(item);
            }
          }
        }

        const deltaX = playerXRef.current - prevX;
        if (Math.abs(deltaX) > 0.0001) {
          walkPhaseRef.current = advanceWalkPhase(walkPhaseRef.current, deltaX, running ? 1.65 : 1.38);
        }

        syncTimer += dt;
        if (syncTimer > 0.25 && speedNorm > 0) {
          syncTimer = 0;
          onMoveXRef.current(playerXRef.current);
        }
      }
      playerSpeedRef.current = dampValue(playerSpeedRef.current, speedNorm, 12, dt);
      if (reachTimerRef.current > 0) {
        reachTimerRef.current = Math.max(0, reachTimerRef.current - dt);
      }

      // 2. Smooth NPC autonomous micro-pacing & facing
      const interactables = LOCATION_INTERACTABLES[cur.location] || [];
      let dialogueNpcX: number | null = null;
      for (const it of interactables) {
        if (it.kind !== 'npc' || !it.characterId) continue;
        if (!npcOffsetsRef.current[it.id]) {
          npcOffsetsRef.current[it.id] = { dx: 0, targetDx: 0, timer: 2 + Math.random() * 4, phase: 0, facing: -1 };
        }
        const st = npcOffsetsRef.current[it.id];
        if (dState.inDialogue && dState.dialogueSpeakerNpc === it.characterId) {
          dialogueNpcX = it.x + st.dx;
          st.facing = playerXRef.current < dialogueNpcX ? -1 : 1;
          facingRef.current = playerXRef.current < dialogueNpcX ? 1 : -1;
        } else if (!pausedRef.current) {
          st.timer -= dt;
          if (st.timer <= 0) {
            st.timer = 4 + Math.random() * 5;
            st.targetDx = (Math.random() - 0.5) * 0.04; // subtle natural shifting (~20-35cm)
          }
          const diff = st.targetDx - st.dx;
          if (Math.abs(diff) > 0.002) {
            const step = Math.sign(diff) * Math.min(Math.abs(diff), 0.018 * dt);
            st.dx += step;
            st.phase = advanceWalkPhase(st.phase, step, 1.3);
            st.facing = diff > 0 ? 1 : -1;
          } else {
            // Turn head/body gently toward Shru when he stands close
            if (Math.abs(playerXRef.current - (it.x + st.dx)) < 0.16) {
              st.facing = playerXRef.current < it.x + st.dx ? -1 : 1;
            }
          }
        }
      }

      // 3. Dynamic time-of-day crowds & live Mumbai local station train cycle
      if (cur.location === 'station') {
        if (!trainUrlAppliedRef.current && typeof window !== 'undefined') {
          trainUrlAppliedRef.current = true;
          const tp = new URLSearchParams(window.location.search).get('train');
          if (tp === 'away') {
            trainStateRef.current.phase = 'away';
            trainStateRef.current.progress = 0;
            trainStateRef.current.timer = 0;
          } else if (tp === 'arrive' || tp === 'close') {
            trainStateRef.current.phase = 'approaching';
            trainStateRef.current.progress = 0.72;
            trainStateRef.current.hornPlayed = true;
            trainStateRef.current.announcedThisStop = true;
          } else if (tp === 'dwell') {
            trainStateRef.current.phase = 'dwelling';
            trainStateRef.current.progress = 1;
            trainStateRef.current.doorOpen = 1;
          }
        }
        const stDensity = getStationCrowdDensity(cur.timeMinutes);
        if (stDensity !== stationDensityRef.current) {
          stationDensityRef.current = stDensity;
          stationCrowdRef.current = createStationCrowd(cur.timeMinutes);
        }
        if (!pausedRef.current) {
          const { event } = updateStationTrain(trainStateRef.current, dt);
          if (!dState.inDialogue) {
            if (event === 'announce_arrive') {
              audioEngine.playStationAnnouncement(getSignText('announce_sion', cur.locale), cur.locale);
            } else if (event === 'horn') {
              audioEngine.playTrainHorn();
            } else if (event === 'doors_open' || event === 'depart') {
              audioEngine.playDoorChime();
            }
          }
          for (const npc of stationCrowdRef.current) {
            if (npc.activity === 'walk' && npc.walkSpeed > 0.001) {
              const step = npc.facing * npc.walkSpeed * dt;
              npc.x += step;
              npc.walkPhase = advanceWalkPhase(npc.walkPhase, step, 1.45, npc.isFob ? 14 : 9);
              if (npc.x > npc.maxX) {
                npc.x = npc.maxX;
                npc.facing = -1;
              } else if (npc.x < npc.minX) {
                npc.x = npc.minX;
                npc.facing = 1;
              }
            }
          }
        }
      } else if (cur.location === 'street') {
        const sc = getStallCustomerCount(cur.timeMinutes);
        if (sc !== stallCountRef.current) {
          stallCountRef.current = sc;
          stallCustomersRef.current = createStallCustomers(cur.timeMinutes);
        }
        if (!pausedRef.current) {
          for (const wk of streetPassersRef.current) {
            const step = wk.facing * wk.walkSpeed * dt;
            wk.x += step;
            wk.walkPhase = advanceWalkPhase(wk.walkPhase, step, 1.45, 9.0);
            if (wk.x > wk.maxX) wk.x = wk.minX;
            else if (wk.x < wk.minX) wk.x = wk.maxX;
          }
        }
      } else if (cur.location === 'train') {
        const tDensity = getTrainCrowdDensity(cur.timeMinutes);
        const key = `${tDensity}_${cur.trainBhajanActive ? 1 : 0}`;
        if (key !== trainKeyRef.current) {
          trainKeyRef.current = key;
          trainPassengersRef.current = createTrainPassengers(tDensity, cur.trainBhajanActive);
        }
      }

      // 4. Third-person camera & cinematic conversation close-up damping
      const targetCam = computeTargetCamera({
        location: cur.location,
        playerX: playerXRef.current,
        inDialogue: dState.inDialogue,
        dialogueSpeakerX: dialogueNpcX,
        isArgument: dState.isArgument,
      });
      camRef.current.x = dampValue(camRef.current.x, targetCam.x, 4.8, dt);
      camRef.current.y = dampValue(camRef.current.y, targetCam.y, 4.4, dt);
      camRef.current.zoom = dampValue(camRef.current.zoom, targetCam.zoom, 4.2, dt);

      const bgUrl = WORLD_BACKDROPS[cur.location];
      const bgImg = imagesRef.current[bgUrl];
      const bgAspect = bgImg && bgImg.naturalWidth > 0 ? bgImg.naturalWidth / bgImg.naturalHeight : 16 / 9;
      const camRect = resolveCameraRect(w, h, bgAspect, camRef.current);
      camRectRef.current = camRect;

      // Nearest interactable
      const nearest = dState.inDialogue ? null : findNearest(playerXRef.current, interactables, 0.11);
      if ((nearest?.id ?? null) !== lastNearestIdRef.current) {
        lastNearestIdRef.current = nearest?.id ?? null;
        onNearestRef.current(nearest);
      }

      // Draw entire world inside unified camera space
      drawWorldScene(
        ctx,
        w,
        h,
        camRect,
        cur,
        elapsed,
        playerXRef.current,
        facingRef.current,
        walkPhaseRef.current,
        playerSpeedRef.current,
        nearest,
        npcOffsetsRef.current,
        stationCrowdRef.current,
        trainPassengersRef.current,
        stallCustomersRef.current,
        streetPassersRef.current,
        trainStateRef.current,
        dState,
        bgImg,
        rainPoolRef.current,
        dt,
        reachTimerRef.current > 0 ? Math.sin((reachTimerRef.current / 0.55) * Math.PI) : 0,
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current || dialogueRef.current.inDialogue) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = screenToWorldX(e.clientX, rect.left, camRectRef.current);
    const list = LOCATION_INTERACTABLES[stateRef.current.location] || [];
    const clickedItem = findNearest(nx, list, 0.065);
    const spec = LOCATION_SCALE[stateRef.current.location];

    if (clickedItem) {
      if (Math.abs(playerXRef.current - clickedItem.x) < 0.11) {
        reachTimerRef.current = 0.55;
        facingRef.current = clickedItem.x >= playerXRef.current ? 1 : -1;
        onInteractRef.current(clickedItem);
      } else {
        targetXRef.current = Math.max(spec.walkMinX, Math.min(spec.walkMaxX, clickedItem.x));
        pendingInteractRef.current = clickedItem;
      }
    } else {
      pendingInteractRef.current = null;
      targetXRef.current = Math.max(spec.walkMinX, Math.min(spec.walkMaxX, nx));
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="world-canvas"
      onPointerDown={handlePointerDown}
      className="h-full w-full block cursor-pointer touch-none"
      aria-label="Abhi Baaqi Hai interactive world"
    />
  );
}

function findNearest(x: number, items: InteractableDef[], maxDist: number): InteractableDef | null {
  let best: InteractableDef | null = null;
  let bestD = maxDist;
  for (const it of items) {
    const d = Math.abs(x - it.x);
    if (d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return best;
}

function drawWorldScene(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camRect: CameraViewportRect,
  data: GameData,
  elapsed: number,
  playerX: number,
  facing: 1 | -1,
  walkPhase: number,
  playerSpeedNorm: number,
  nearest: InteractableDef | null,
  npcOffsets: Record<string, { dx: number; targetDx: number; timer: number; phase: number; facing: 1 | -1 }>,
  stationCrowd: CrowdNpc[],
  trainPassengers: CrowdNpc[],
  stallCustomers: CrowdNpc[],
  streetPassers: CrowdNpc[],
  stationTrain: StationTrainState,
  dState: { inDialogue: boolean; activeSpeaker: CharacterId | null; dialogueSpeakerNpc: CharacterId | null; isArgument: boolean },
  bgImg: HTMLImageElement | undefined,
  rain: { x: number; y: number; s: number; len: number }[],
  dt: number,
  reachAmt: number,
) {
  ctx.clearRect(0, 0, viewW, viewH);
  const spec = LOCATION_SCALE[data.location];
  const period = getTimePeriod(data.timeMinutes);
  const pxPerMeter = camRect.drawH * spec.pxPerMeterRatio;

  // Subtle realistic train sway inside Mumbai local compartment
  const shakeX = data.location === 'train' ? Math.sin(elapsed * 20) * 1.35 : 0;
  const shakeY = data.location === 'train' ? Math.cos(elapsed * 16) * 1.7 : 0;

  ctx.save();
  ctx.translate(camRect.drawX + shakeX, camRect.drawY + shakeY);

  const dw = camRect.drawW;
  const dh = camRect.drawH;
  const floorY = dh * spec.floorY;

  // 1. Backdrop inside camera viewport rect
  if (data.location === 'marine') {
    drawMarineBackdrop(ctx, dw, dh, period, elapsed);
  } else if (data.location === 'maidan') {
    drawMaidanBackdrop(ctx, dw, dh, period, elapsed, bgImg);
  } else if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.drawImage(bgImg, 0, 0, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, dh);
    grad.addColorStop(0, '#3C2F27');
    grad.addColorStop(1, '#1E1713');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, dw, dh);
  }

  // 2. Ambient live environment details (CRT TV flicker, cooking pot steam, train ceiling fans)
  if (data.location === 'home') {
    const tvX = dw * 0.36;
    const tvY = dh * 0.67;
    const pulse = 0.16 + Math.sin(elapsed * 6.5) * 0.04;
    const g = ctx.createRadialGradient(tvX, tvY, 4, tvX, tvY, dw * 0.09);
    g.addColorStop(0, `rgba(135, 200, 245, ${pulse})`);
    g.addColorStop(1, 'rgba(135, 200, 245, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(tvX - dw * 0.1, tvY - dh * 0.12, dw * 0.2, dh * 0.24);

    ctx.fillStyle = 'rgba(245, 238, 224, 0.2)';
    for (let i = 0; i < 4; i++) {
      const sy = dh * 0.63 - ((elapsed * 18 + i * 16) % 52);
      const sx = dw * 0.87 + Math.sin(elapsed * 2 + i * 1.4) * 6;
      const alpha = Math.max(0, 1 - ((elapsed * 18 + i * 16) % 52) / 52) * 0.24;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, 5 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (data.location === 'train') {
    // Subtle spinning ceiling fan blades inside Mumbai local
    ctx.save();
    for (const fx of [0.25, 0.5, 0.74]) {
      const cx = dw * fx;
      const cy = dh * 0.145;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.34);
      ctx.rotate(elapsed * 9.5 + fx * 4);
      ctx.strokeStyle = 'rgba(24, 22, 20, 0.35)';
      ctx.lineWidth = 5;
      for (let b = 0; b < 3; b++) {
        const a = (b * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * dw * 0.048, Math.sin(a) * dw * 0.048);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 3. Localized architectural signage
  const signs = LOCATION_SIGNS[data.location] || [];
  for (const sign of signs) {
    if (data.location === 'station' && sign.id === 'st_ind') continue;
    drawIntegratedSign(ctx, sign, data.locale, dw, dh);
  }

  // 4. Station far-layer architecture & crowds (behind arriving train!)
  if (data.location === 'station') {
    // Far opposite platform commuters first
    for (const npc of stationCrowd) {
      if (!npc.isFarPlatform) continue;
      drawCommuterNpc(ctx, npc, npc.x * dw, floorY + npc.yOffset * dh, pxPerMeter, elapsed, period, dw, dh);
    }
    // FOB, ticket booth, chai stall, announcement speaker & arriving local EMU train
    drawStationArchitectureBack(ctx, dw, dh, stationTrain, elapsed, data.locale, period);
    // Walkers traversing across the distant foot overbridge girder (behind front truss railing!)
    for (const npc of stationCrowd) {
      if (!npc.isFob) continue;
      drawCommuterNpc(ctx, npc, npc.x * dw, dh * 0.495, pxPerMeter, elapsed, period, dw, dh);
    }
    drawFobRailingFront(ctx, dw, dh);
    // Live LED next-train indicator & station clock suspended from canopy truss
    drawStationLiveIndicator(ctx, dw, dh, stationTrain, data.timeMinutes);
  }

  // 5. Ambient lane passersby on Dharavi street (behind Hemu's thela)
  if (data.location === 'street') {
    for (const npc of streetPassers) {
      drawCommuterNpc(ctx, npc, npc.x * dw, floorY + npc.yOffset * dh, pxPerMeter, elapsed, period, dw, dh);
    }
  }

  // 6. Time-of-day atmospheric light grading behind foreground actors
  if (period === 'evening') {
    const eg = ctx.createLinearGradient(0, 0, 0, dh);
    eg.addColorStop(0, 'rgba(185, 86, 42, 0.2)');
    eg.addColorStop(1, 'rgba(32, 20, 28, 0.22)');
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, dw, dh);
  } else if (period === 'night') {
    const ng = ctx.createLinearGradient(0, 0, 0, dh);
    ng.addColorStop(0, 'rgba(10, 14, 34, 0.44)');
    ng.addColorStop(1, 'rgba(14, 12, 22, 0.3)');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, dw, dh);
  }

  // 7. Real-world scaled detailed Hemu's Pani Puri Thela + live animated Hemu behind counter
  const hemuPhase = getHemuWorkPhase(elapsed);
  if (data.location === 'street') {
    drawDetailedPaniPuriThela(
      ctx,
      dw * 0.675,
      floorY - dh * 0.004,
      pxPerMeter,
      elapsed,
      data.locale,
      hemuPhase,
      dState.inDialogue && dState.activeSpeaker === 'hemu',
      period,
    );
  }

  // 8. Interactive ground markers (restrained & subtle)
  const items = LOCATION_INTERACTABLES[data.location] || [];
  for (const it of items) {
    if (it.kind === 'door' || it.kind === 'minigame') {
      const glow = 0.32 + Math.sin(elapsed * 2.8 + it.x * 5) * 0.14;
      ctx.fillStyle = it.kind === 'minigame' ? `rgba(244, 185, 66, ${glow})` : `rgba(245, 232, 200, ${glow * 0.48})`;
      ctx.beginPath();
      ctx.ellipse(it.x * dw, floorY + 2, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 9. Depth-sorted foreground actors (interactable NPCs, dynamic crowd NPCs, and Shru!)
  type DrawTask = { sortY: number; draw: () => void };
  const tasks: DrawTask[] = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind !== 'npc' || !it.characterId) continue;
    // On train, bhajan_singer is rendered inside the crowd with brass manjira; keep label tag below
    if (data.location === 'train' && it.characterId === 'bhajan_singer') continue;
    const st = npcOffsets[it.id] || { dx: 0, targetDx: 0, timer: 3, phase: 0, facing: -1 };
    const nx = (it.x + st.dx) * dw;
    const rel = data.relationships[it.characterId];
    const isMoving = Math.abs(st.targetDx - st.dx) > 0.002 && !dState.inDialogue;
    tasks.push({
      sortY: floorY,
      draw: () => {
        drawRealisticCharacter(
          ctx,
          {
            id: it.characterId!,
            x: nx,
            footY: floorY,
            location: data.location,
            worldH: dh,
            facing: st.facing,
            walkPhase: st.phase,
            speedNorm: isMoving ? 0.32 : 0,
            timeSec: elapsed,
            seed: i * 1.9 + 0.7,
            mood: rel?.mood ?? 'calm',
            speaking: dState.inDialogue && dState.activeSpeaker === it.characterId,
            lookOffsetX: dState.inDialogue ? 0.35 : 0,
          },
          period,
        );
        if (!dState.inDialogue) {
          drawCleanNameTag(ctx, t(it.labelKey, data.locale), nx, floorY + 18, nearest?.id === it.id);
        }
      },
    });
  }

  if (data.location === 'station') {
    for (const npc of stationCrowd) {
      if (npc.isFarPlatform || npc.isFob) continue;
      const ny = floorY + npc.yOffset * dh;
      tasks.push({
        sortY: ny,
        draw: () => {
          drawCommuterNpc(ctx, npc, npc.x * dw, ny, pxPerMeter, elapsed, period, dw, dh);
        },
      });
    }
  } else if (data.location === 'street') {
    for (const npc of stallCustomers) {
      const ny = floorY + npc.yOffset * dh;
      tasks.push({
        sortY: ny,
        draw: () => {
          drawCommuterNpc(ctx, npc, npc.x * dw, ny, pxPerMeter, elapsed, period, dw, dh);
        },
      });
    }
  } else if (data.location === 'train') {
    for (const npc of trainPassengers) {
      const ny = floorY + npc.yOffset * dh;
      tasks.push({
        sortY: ny,
        draw: () => {
          drawCommuterNpc(ctx, npc, npc.x * dw, ny, pxPerMeter, elapsed, period, dw, dh);
        },
      });
    }
  }

  // Player character (Shru) — inside the train crowd carries his own commuter bag (front-stomach when crowded!)
  const px = playerX * dw;
  const playerFootY = floorY + 2;
  const lookAtObj =
    nearest && !dState.inDialogue
      ? Math.max(-0.5, Math.min(0.5, (nearest.x - playerX) * 6))
      : 0;
  const trainDensity = getTrainCrowdDensity(data.timeMinutes);
  tasks.push({
    sortY: playerFootY,
    draw: () => {
      const shruHeadH = (pxPerMeter * 1.73) / 7.15;
      const shruHeadW = shruHeadH * 0.78;
      // Draw Shru's backpack behind him in light train crowd
      if (data.location === 'train' && trainDensity === 'light') {
        drawBagGraphic(
          ctx,
          'backpack',
          'back',
          '#2E3D4F',
          px - facing * shruHeadW * 0.85,
          playerFootY - shruHeadH * 4.5,
          shruHeadW,
          shruHeadH,
          1.2,
        );
      }
      drawRealisticCharacter(
        ctx,
        {
          id: 'shru',
          x: px,
          footY: playerFootY,
          location: data.location,
          worldH: dh,
          facing,
          walkPhase,
          speedNorm: playerSpeedNorm,
          timeSec: elapsed,
          seed: 0.3,
          mood: data.shruMood,
          speaking: dState.inDialogue && dState.activeSpeaker === 'shru',
          lookOffsetX: lookAtObj,
          isPlayer: true,
          outfitId: data.outfitId,
          reaching: reachAmt,
        },
        period,
      );
      // Draw Shru's commuter backpack strapped in FRONT of his stomach during moderate/heavy Mumbai local rush!
      if (data.location === 'train' && trainDensity !== 'light') {
        drawBagGraphic(
          ctx,
          'backpack',
          'front_stomach',
          '#2E3D4F',
          px + facing * shruHeadW * 0.34,
          playerFootY - shruHeadH * 4.15,
          shruHeadW,
          shruHeadH,
          1.35,
        );
      }
    },
  });

  tasks.sort((a, b) => a.sortY - b.sortY);
  for (const task of tasks) {
    task.draw();
  }

  // Subtle work action readout right above Hemu's pani puri stall when player is nearby
  if (data.location === 'street' && !dState.inDialogue && Math.abs(playerX - 0.675) < 0.22) {
    drawCleanNameTag(
      ctx,
      `Hemu: ${getHemuPhaseLabel(hemuPhase)}`,
      dw * 0.675,
      floorY - pxPerMeter * 2.38,
      true,
    );
  }

  // 10. Proximity prompt anchored cleanly above the nearest target without colliding with Hemu's action tag
  if (nearest && !dState.inDialogue) {
    const nx = nearest.x * dw;
    const ny =
      nearest.kind === 'npc'
        ? floorY - pxPerMeter * 1.82
        : nearest.objectAction === 'talk_hemu' || nearest.miniGame === 'panipuri'
          ? floorY - pxPerMeter * 2.66
          : floorY - dh * 0.14;
    drawInteractPrompt(ctx, t(nearest.labelKey, data.locale), nx, ny);
  }

  // 11. Warm tungsten indoor / street lamp glow at night
  if (period === 'night') {
    const lampX = data.location === 'home' ? dw * 0.52 : dw * 0.62;
    const lg = ctx.createRadialGradient(lampX, dh * 0.34, 12, lampX, dh * 0.55, dw * 0.34);
    lg.addColorStop(0, 'rgba(255, 212, 130, 0.24)');
    lg.addColorStop(1, 'rgba(255, 212, 130, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, dw, dh);
  }

  // 12. Bhajan musical shimmer inside train
  if (data.location === 'train' && data.trainBhajanActive) {
    for (let i = 0; i < 5; i++) {
      const mx = dw * 0.55 + Math.sin(elapsed * 1.5 + i * 1.7) * 32 + i * 8;
      const my = dh * 0.44 - ((elapsed * 22 + i * 24) % 88);
      const alpha = Math.max(0, 1 - ((elapsed * 22 + i * 24) % 88) / 88) * 0.85;
      ctx.fillStyle = `rgba(255, 218, 120, ${alpha})`;
      ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(i % 2 === 0 ? '♪' : '♫', mx, my);
    }
  }

  ctx.restore();

  // Screen-space Mumbai Rain weather layer
  if (data.weather === 'rain' && data.location !== 'home' && data.location !== 'train') {
    ctx.save();
    ctx.strokeStyle = 'rgba(215, 232, 248, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const r of rain) {
      r.y += dt * r.s * 1.35;
      r.x -= dt * 0.14;
      if (r.y > 1.02) {
        r.y = -0.05;
        r.x = Math.random() * 1.15;
      }
      if (r.x < -0.1) r.x += 1.2;
      const rx = r.x * viewW;
      const ry = r.y * viewH;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + r.len);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawMaidanBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  period: string,
  elapsed: number,
  streetImg?: HTMLImageElement,
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  if (period === 'night') {
    sky.addColorStop(0, '#141B31');
    sky.addColorStop(1, '#2D3448');
  } else {
    sky.addColorStop(0, '#78A8C9');
    sky.addColorStop(1, '#F3D299');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  if (streetImg && streetImg.complete && streetImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.drawImage(streetImg, 0, h * 0.14, w, h * 0.54);
    ctx.restore();
  }

  const turf = ctx.createLinearGradient(0, h * 0.6, 0, h);
  turf.addColorStop(0, '#5F7F4D');
  turf.addColorStop(0.55, '#8B7957');
  turf.addColorStop(1, '#66543A');
  ctx.fillStyle = turf;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);

  // Scaled cricket pitch & wooden stumps (~0.71m real stump height!)
  const pxPerMeter = h * LOCATION_SCALE.maidan.pxPerMeterRatio;
  const stumpH = pxPerMeter * 0.72;
  ctx.fillStyle = '#B89E72';
  ctx.fillRect(w * 0.46, h * 0.72, w * 0.28, h * 0.16);
  ctx.fillStyle = '#4B321C';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(w * 0.63 + i * 10, h * 0.85 - stumpH, 6, stumpH);
  }
  ctx.fillRect(w * 0.628, h * 0.85 - stumpH, 28, 5);

  ctx.strokeStyle = 'rgba(246, 224, 150, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.63 + Math.sin(elapsed * 2) * 2);
  ctx.lineTo(w, h * 0.63 - Math.sin(elapsed * 2) * 2);
  ctx.stroke();
}

function drawMarineBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  period: string,
  elapsed: number,
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  if (period === 'night') {
    sky.addColorStop(0, '#0D1526');
    sky.addColorStop(1, '#26334D');
  } else {
    sky.addColorStop(0, '#3C5F87');
    sky.addColorStop(0.6, '#D98552');
    sky.addColorStop(1, '#F6C87E');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = period === 'night' ? '#F3EFE4' : '#FFE29F';
  ctx.beginPath();
  ctx.arc(w * 0.52, h * 0.36, 42, 0, Math.PI * 2);
  ctx.fill();

  const sea = ctx.createLinearGradient(0, h * 0.54, 0, h * 0.76);
  sea.addColorStop(0, period === 'night' ? '#13243B' : '#2C5C78');
  sea.addColorStop(1, period === 'night' ? '#0C1726' : '#1E3C54');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.54, w, h * 0.22);

  ctx.fillStyle = 'rgba(255, 224, 155, 0.3)';
  for (let i = 0; i < 12; i++) {
    const sx = w * 0.42 + Math.sin(elapsed * 1.3 + i) * 65;
    const sy = h * 0.56 + i * 11;
    ctx.fillRect(sx, sy, 28 + (i % 3) * 14, 2.5);
  }

  // Promenade walkway & waist-high seawall (~1.0m)
  ctx.fillStyle = '#332C28';
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
  ctx.fillStyle = '#B8A890';
  ctx.fillRect(0, h * 0.71, w, h * 0.045);

  for (let x = w * 0.14; x < w; x += w * 0.24) {
    ctx.fillStyle = '#26211E';
    ctx.fillRect(x, h * 0.32, 7, h * 0.4);
    const g = ctx.createRadialGradient(x + 3.5, h * 0.32, 2, x + 3.5, h * 0.32, 42);
    g.addColorStop(0, 'rgba(255, 218, 130, 0.85)');
    g.addColorStop(1, 'rgba(255, 218, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + 3.5, h * 0.32, 42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStationLiveIndicator(
  ctx: CanvasRenderingContext2D,
  dw: number,
  dh: number,
  train: StationTrainState,
  timeMinutes: number,
): void {
  const sw = Math.max(122, dw * 0.158);
  const sh = Math.max(38, dh * 0.066);
  const cx = dw * 0.545;
  const sx = cx - sw / 2;
  const sy = dh * 0.285 - sh / 2;
  ctx.save();
  // Iron hanger rods physically connecting indicator housing up to roof truss
  ctx.strokeStyle = 'rgba(42, 34, 28, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.18, dh * 0.085);
  ctx.lineTo(sx + sw * 0.18, sy);
  ctx.moveTo(sx + sw * 0.82, dh * 0.085);
  ctx.lineTo(sx + sw * 0.82, sy);
  ctx.stroke();

  ctx.fillStyle = '#141210';
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 3);
  ctx.fill();
  ctx.strokeStyle = '#6D5B47';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const status =
    train.phase === 'approaching'
      ? 'ARRIVING'
      : train.phase === 'doors_opening' || train.phase === 'dwelling'
        ? 'BOARDING'
        : train.phase === 'doors_closing'
          ? 'CLOSING'
          : train.phase === 'departing'
            ? 'DEPARTING'
            : 'IN 4 MIN';

  const fs = Math.max(8, Math.min(12, sh * 0.25));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFB347';
  ctx.font = `700 ${fs}px "JetBrains Mono", monospace`;
  ctx.fillText(`${train.routeLabel.split('·')[0].trim()} · ${status}`, cx, sy + sh * 0.34, sw - 10);

  ctx.fillStyle = '#95D5B2';
  ctx.font = `600 ${Math.max(8, fs * 0.88)}px "JetBrains Mono", monospace`;
  ctx.fillText(`PF ${train.platformNum} · ${formatClock(timeMinutes)}`, cx, sy + sh * 0.7, sw - 10);
  ctx.restore();
}

function drawIntegratedSign(
  ctx: CanvasRenderingContext2D,
  sign: WorldSignDef,
  locale: GameData['locale'],
  w: number,
  h: number,
) {
  const isPoster = sign.style === 'poster';
  const isShop = sign.style === 'shop';
  const sw = Math.max(isPoster ? 40 : isShop ? 64 : 76, sign.w * w);
  const sh = Math.max(isPoster ? 26 : 24, sign.h * h);
  const sx = sign.x * w - sw / 2;
  const sy = sign.y * h - sh / 2;

  ctx.save();
  // Soft wall contact shadow (restrained for posters inside home frames)
  if (!isPoster) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.roundRect(sx + 1.5, sy + 2, sw, sh, 2.5);
    ctx.fill();
  }

  ctx.fillStyle = sign.bg;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, isPoster ? 1.5 : 2.5);
  ctx.fill();
  ctx.strokeStyle = sign.border;
  ctx.lineWidth = sign.style === 'station' ? 2.5 : isPoster ? 1 : 1.5;
  ctx.stroke();

  const mainText = getSignText(sign.key, locale);
  const subText = sign.subKey ? getSignText(sign.subKey, locale) : null;

  ctx.fillStyle = sign.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const padX = isPoster ? 4 : 8;
  const maxW = sw - padX * 2;
  const mainAreaH = subText ? (isPoster ? sh * 0.48 : sh * 0.62) : sh * 0.86;
  const fitted = fitLinesCached(
    ctx,
    `${sign.id}|${locale}|${Math.round(maxW)}|${Math.round(mainAreaH)}`,
    mainText,
    maxW,
    mainAreaH,
    Math.min(isPoster ? 11.5 : 15, sh * 0.34),
    7,
  );
  ctx.font = `700 ${fitted.size}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
  const lineH = fitted.size * 1.22;
  const startY = (subText ? sy + (isPoster ? sh * 0.28 : sh * 0.37) : sy + sh * 0.5) - (fitted.lines.length * lineH) / 2 + lineH / 2;
  fitted.lines.forEach((line, i) => ctx.fillText(line, sign.x * w, startY + i * lineH, maxW));

  if (subText) {
    ctx.globalAlpha = 0.84;
    const subFs = Math.max(7, Math.min(10.5, fitted.size * 0.8));
    ctx.font = `600 ${subFs}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(subText, sign.x * w, sy + (isPoster ? sh * 0.56 : sh * 0.8), maxW);
  }
  ctx.restore();
}

const signLineCache = new Map<string, { size: number; lines: string[] }>();

function fitLinesCached(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  text: string,
  maxW: number,
  maxH: number,
  startSize: number,
  minSize: number,
): { size: number; lines: string[] } {
  const hit = signLineCache.get(cacheKey);
  if (hit) return hit;
  const computed = fitLines(ctx, text, maxW, maxH, startSize, minSize);
  if (signLineCache.size > 120) signLineCache.clear();
  signLineCache.set(cacheKey, computed);
  return computed;
}

function fitLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxH: number,
  startSize: number,
  minSize: number,
): { size: number; lines: string[] } {
  for (let size = startSize; size >= minSize; size -= 1) {
    ctx.font = `700 ${size}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width <= maxW) current = next;
      else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxW && lines.length * size * 1.24 <= maxH) return { size, lines };
  }
  return { size: minSize, lines: [text] };
}

function drawCleanNameTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  active: boolean,
) {
  ctx.save();
  ctx.font = '600 11.5px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(18, 13, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - 9, tw, 18, 4);
  ctx.fill();
  ctx.fillStyle = active ? '#F6D37C' : '#EFE3D1';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

function drawInteractPrompt(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
) {
  ctx.save();
  ctx.font = '600 12px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  const text = `E · ${label}`;
  const tw = ctx.measureText(text).width + 20;
  ctx.fillStyle = 'rgba(26, 19, 14, 0.94)';
  ctx.beginPath();
  ctx.roundRect(x - tw / 2, y - 14, tw, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#F2C14E';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#FFF2CF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}
