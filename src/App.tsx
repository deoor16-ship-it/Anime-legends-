import Phaser from 'phaser';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSheetModal, SheetTab } from './components/CharacterSheetModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHud } from './components/GameHud';
import {
  CreditsModal,
  OutcomeModal,
  PauseModal,
  SettingsModal,
} from './components/PauseAndOutcomeModals';
import { LoadingScreen } from './components/LoadingScreen';
import { StandCutInOverlay } from './components/StandCutInOverlay';
import { TitleScreen } from './components/TitleScreen';
import {
  clampMouseSensitivity,
  doesCodeMatchBinding,
  resolveKeybinds,
} from './data/controlsConfig';
import { ARMOR_CATALOG, WEAPON_CATALOG } from './data/items';
import {
  abandonQuestInProgress,
  acceptQuestInProgress,
  calculateDerivedStats,
  canEquipArmorInProgress,
  canEquipWeaponInProgress,
  completeQuestInProgress,
  createInitialPlayerProgress,
  equipWeaponInProgress,
  grantXpToProgress,
  selectClassInProgress,
  unequipArmorSlotInProgress,
  upgradeWeaponInProgress,
} from './data/progression';
import { unlockOrUpgradeSkillInProgress } from './data/skills';
import { getNpcDialogue, getSecondaryDialogueNode } from './data/quests';
import { DEFAULT_SETTINGS, clearSaveGame, loadGame, saveGame } from './data/saveSystem';
import { soundEngine } from './game/audio/SoundEngine';
import { EldoriaScene } from './game/scenes/EldoriaScene';
import { preloadCoreModelAssets } from './game/three/AnimeCharacter';
import { World3DOverlayController } from './game/three/World3DOverlay';
import {
  cycleCameraMode,
  normalizeCameraMode,
  resolveEffectiveDeviceMode,
  resolveShowTouchControls,
  shouldUseFreeMouseLook,
} from './game/world/CameraPerspective';
import { resolveNpcRoutine } from './game/world/NpcScheduleSystem';
import { buildEldoriaWorld } from './game/world/EldoriaMap';
import { buildCinematicGradeBackground } from './game/world/VisualAtmosphereTuning';
import { resolveQuestMapDestination } from './game/world/WorldMapProjection';
import {
  Attributes,
  CameraPerspectiveMode,
  CombatClassId,
  DialogueChoice,
  DialogueNode,
  GameScreenState,
  GameSettings,
  HudSnapshot,
  NpcId,
  PlayerProgressState,
  SaveGameData,
  WeaponCategory,
} from './types/game';

export default function App() {
  const [cutscene, setCutscene] = useState<{ name: string; place: string; line: string } | null>(null);
  const [screen, setScreen] = useState<GameScreenState>('title');
  const [existingSave, setExistingSave] = useState<SaveGameData | null>(() => loadGame());
  const [settings, setSettings] = useState<GameSettings>(() => loadGame()?.settings ?? DEFAULT_SETTINGS);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showCreditsModal, setShowCreditsModal] = useState(false);
  const [loadingState, setLoadingState] = useState<{
    visible: boolean;
    fading: boolean;
    progress: number;
    stage: string;
  }>({ visible: false, fading: false, progress: 0, stage: 'Preparando Eldoria...' });
  const bootTokenRef = useRef(0);
  const firstFrameResolveRef = useRef<(() => void) | null>(null);

  const [progress, setProgress] = useState<PlayerProgressState>(() => createInitialPlayerProgress());
  const progressRef = useRef<PlayerProgressState>(progress);
  progressRef.current = progress;

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<DialogueNode | null>(null);
  const [sheetTab, setSheetTab] = useState<SheetTab | null>(null);
  const [outcome, setOutcome] = useState<{
    victory: boolean;
    summary: { level: number; kills: number; coins: number; bossHpPct: number };
  } | null>(null);
  const [standCutIn, setStandCutIn] = useState<{
    standName: string;
    ultimateName: string;
    color: number;
  } | null>(null);
  const standCutInTimerRef = useRef<number | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 820 || 'ontouchstart' in window : false
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const world3DRef = useRef<World3DOverlayController | null>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<EldoriaScene | null>(null);
  const fpTouchLookRef = useRef<{ active: boolean; pointerId: number | null; lastX: number; lastY: number }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  });
  const fpMouseLastRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null });
  const fpEdgePanDirRef = useRef<number>(0);

  const cameraMode: CameraPerspectiveMode = normalizeCameraMode(settings.cameraMode);
  const cameraModeRef = useRef<CameraPerspectiveMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const mouseSensRef = useRef<number>(clampMouseSensitivity(settings.mouseSensitivity));
  mouseSensRef.current = clampMouseSensitivity(settings.mouseSensitivity);

  const effectiveDeviceMode = resolveEffectiveDeviceMode(
    settings.deviceMode,
    settings.showTouchControls,
    isMobileViewport
  );
  const showTouchControls = resolveShowTouchControls(
    settings.deviceMode,
    settings.showTouchControls,
    isMobileViewport
  );

  const isAnyModalOpen =
    activeDialogue !== null ||
    sheetTab !== null ||
    showSettingsModal ||
    showCreditsModal ||
    screen !== 'playing';

  const useFreeMouseLook = shouldUseFreeMouseLook(cameraMode, isAnyModalOpen, effectiveDeviceMode);

  // Música do menu: o navegador só libera áudio depois do primeiro toque
  useEffect(() => {
    if (screen !== 'title') return;
    const start = () => soundEngine.startBgm('menu');
    start();
    window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, [screen]);

  // Sync body state attribute
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Sync audio mute (SFX + Ocarina BGM) & channel mix
  useEffect(() => {
    soundEngine.syncMute(settings.muted);
  }, [settings.muted]);

  useEffect(() => {
    soundEngine.syncAudioMix(settings.audioMix);
  }, [settings.audioMix]);

  // Sync live keybinds to active Phaser scene
  useEffect(() => {
    sceneRef.current?.setKeybinds(settings.keybinds);
  }, [settings.keybinds]);

  const applySettingsUpdate = useCallback(
    (updater: GameSettings | ((prev: GameSettings) => GameSettings)) => {
      setSettings((prev) => {
        const updated = typeof updater === 'function' ? updater(prev) : updater;
        if (existingSave) {
          const nextSave = { ...existingSave, settings: updated };
          saveGame(nextSave);
          setExistingSave(nextSave);
        }
        return updated;
      });
    },
    [existingSave]
  );

  const syncStageSizes = useCallback(() => {
    const el = mountRef.current;
    if (!el) return;
    const w = Math.max(320, el.clientWidth || window.innerWidth);
    const h = Math.max(240, el.clientHeight || window.innerHeight);
    if (phaserGameRef.current) {
      phaserGameRef.current.scale.resize(w, h);
      const canvas = phaserGameRef.current.canvas;
      if (canvas) {
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.marginLeft = '0px';
        canvas.style.marginTop = '0px';
      }
    }
    if (world3DRef.current) {
      world3DRef.current.resize(w, h);
    }
  }, []);

  // Track viewport resize for auto touch controls & 3D stage
  useEffect(() => {
    const onResize = () => {
      setIsMobileViewport(window.innerWidth < 820 || 'ontouchstart' in window);
      syncStageSizes();
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [syncStageSizes]);

  // Sync camera perspective mode cleanly with EldoriaScene & Three.js renderer visibility
  useEffect(() => {
    sceneRef.current?.setCameraMode(cameraMode);
    const raf = requestAnimationFrame(() => syncStageSizes());
    return () => cancelAnimationFrame(raf);
  }, [cameraMode, syncStageSizes]);

  // Sync 3D graphics quality preset cleanly with World3DOverlayController
  useEffect(() => {
    world3DRef.current?.setGraphicsQuality(settings.graphicsQuality ?? 'auto');
  }, [settings.graphicsQuality]);

  // First-Person Free Mouse-Look (PC mode: no click or drag required — mouse movement directly steers camera)
  useEffect(() => {
    fpMouseLastRef.current = { x: null, y: null };
    fpEdgePanDirRef.current = 0;

    if (!useFreeMouseLook) {
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore
        }
      }
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        fpEdgePanDirRef.current = 0;
        const mx = e.movementX || 0;
        const my = e.movementY || 0;
        if (mx !== 0 || my !== 0) {
          const sens = mouseSensRef.current;
          sceneRef.current?.adjustFirstPersonLook(-mx * 0.0048 * sens, -my * 0.0044 * sens);
        }
        return;
      }

      // em 3ª pessoa o mouse solto não gira a câmera (senão não dá para clicar na interface)
      if (cameraModeRef.current === 'third_person' && !e.buttons) {
        fpEdgePanDirRef.current = 0;
        fpMouseLastRef.current = { x: null, y: null };
        return;
      }

      const vw = window.innerWidth || 1280;
      const edgeZone = 26;
      fpEdgePanDirRef.current = e.clientX <= edgeZone ? 1 : e.clientX >= vw - edgeZone ? -1 : 0;

      const prev = fpMouseLastRef.current;
      if (prev.x === null || prev.y === null) {
        fpMouseLastRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      fpMouseLastRef.current = { x: e.clientX, y: e.clientY };
      if (Math.abs(dx) < 220 && Math.abs(dy) < 220 && (dx !== 0 || dy !== 0)) {
        const sens = mouseSensRef.current;
        sceneRef.current?.adjustFirstPersonLook(-dx * 0.0056 * sens, -dy * 0.0048 * sens);
      }
    };

    const onMouseLeave = () => {
      fpMouseLastRef.current = { x: null, y: null };
      fpEdgePanDirRef.current = 0;
    };

    let rafId = 0;
    let lastTs = performance.now();
    const stepEdgePan = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) * 0.001));
      lastTs = now;
      if (fpEdgePanDirRef.current !== 0 && !document.pointerLockElement) {
        sceneRef.current?.adjustFirstPersonLook(
          fpEdgePanDirRef.current * 1.85 * mouseSensRef.current * dt,
          0
        );
      }
      rafId = requestAnimationFrame(stepEdgePan);
    };
    rafId = requestAnimationFrame(stepEdgePan);

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
      fpEdgePanDirRef.current = 0;
    };
  }, [useFreeMouseLook]);

  const destroyPhaser = useCallback(() => {
    if (world3DRef.current) {
      world3DRef.current.dispose();
      world3DRef.current = null;
    }
    if (phaserGameRef.current) {
      phaserGameRef.current.destroy(true);
      phaserGameRef.current = null;
      sceneRef.current = null;
    }
  }, []);

  const bootGameSession = useCallback(
    (initialProgress: PlayerProgressState, spawnPos?: { x: number; y: number }) => {
      const token = ++bootTokenRef.current;
      destroyPhaser();
      setProgress(initialProgress);
      progressRef.current = initialProgress;
      setOutcome(null);
      setActiveDialogue(null);
      setSheetTab(null);
      setScreen('loading');
      document.body.dataset.state = 'loading';
      setLoadingState({
        visible: true,
        fading: false,
        progress: 4,
        stage: 'Conectando aos registros de Eldoria...',
      });

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      const startSession = async () => {
        // 1. Real preload of Deoor, boss, animations & main NPCs into AnimeCharacter memory cache
        await preloadCoreModelAssets((fraction, label) => {
          if (bootTokenRef.current !== token) return;
          setLoadingState({
            visible: true,
            fading: false,
            progress: 4 + fraction * 68,
            stage: label,
          });
        });

        if (bootTokenRef.current !== token) return;
        setLoadingState({
          visible: true,
          fading: false,
          progress: 78,
          stage: 'Construindo o mundo 3D de Eldoria...',
        });

        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (bootTokenRef.current !== token || !mountRef.current) return;

        let resolvedFirstFrame = false;
        const firstFramePromise = new Promise<void>((resolve) => {
          firstFrameResolveRef.current = () => {
            if (resolvedFirstFrame) return;
            resolvedFirstFrame = true;
            firstFrameResolveRef.current = null;
            resolve();
          };
        });

        const scene = new EldoriaScene();
        scene.configure(
          initialProgress,
          {
            onHudUpdate: (snapshot) => setHud(snapshot),
            onOpenDialogue: (npcId: NpcId) => {
              scene.setPaused(true);
              const baseNode = getNpcDialogue(npcId, progressRef.current.quests, progressRef.current.flags);
              const atmo = scene.getAtmosphereState();
              const routine = resolveNpcRoutine(npcId, atmo.phase, atmo.weather);
              soundEngine.speakNpcDialogue(baseNode.speaker, `${routine.greetingLine} ${baseNode.text}`);
              setActiveDialogue({
                ...baseNode,
                text: `[${routine.statusLabel}] ${routine.greetingLine}\n\n${baseNode.text}`,
              });
            },
            onProgressMutated: (mutated, x, y) => {
              const copy = { ...mutated };
              setProgress(copy);
              progressRef.current = copy;
              const saveObj: SaveGameData = {
                version: 1,
                savedAt: new Date().toISOString(),
                playerX: x,
                playerY: y,
                progress: copy,
                settings,
              };
              saveGame(saveObj);
              setExistingSave(saveObj);
            },
            onGameOver: (victory, summary) => {
              setScreen('gameover');
              document.body.dataset.state = 'gameover';
              setOutcome({ victory, summary });
            },
            onCutscene: (info) => setCutscene(info),
            onStandSummon: (standName, ultimateName, color) => {
              if (standCutInTimerRef.current) {
                window.clearTimeout(standCutInTimerRef.current);
              }
              setStandCutIn({ standName, ultimateName, color });
              standCutInTimerRef.current = window.setTimeout(() => {
                setStandCutIn(null);
              }, 1750);
            },
            onWorld3DSync: (state) => {
              world3DRef.current?.updateSync(state);
              if (firstFrameResolveRef.current) {
                firstFrameResolveRef.current();
              }
            },
            onWorld3DSlash: (x, y, angle, color, scale) => {
              world3DRef.current?.spawnSlashPulse(x, y, angle, color, scale);
            },
            onScreenToWorldPx: (clientX, clientY) =>
              world3DRef.current?.screenToWorldPx(clientX, clientY) ?? null,
          },
          spawnPos,
          cameraModeRef.current
        );

        const initW = Math.max(320, mountRef.current.clientWidth || window.innerWidth);
        const initH = Math.max(240, mountRef.current.clientHeight || window.innerHeight);

        const game = new Phaser.Game({
          type: Phaser.CANVAS, // um contexto WebGL a menos: quem desenha é o Three.js
          parent: mountRef.current,
          width: initW,
          height: initH,
          backgroundColor: '#0b1220',
          pixelArt: false,
          antialias: true,
          scale: {
            mode: Phaser.Scale.NONE,
            autoCenter: Phaser.Scale.NO_CENTER,
          },
          scene: [scene],
        });
        if (game.canvas) {
          game.canvas.style.width = '100%';
          game.canvas.style.height = '100%';
          game.canvas.style.margin = '0';
          game.canvas.style.display = 'block';
        }

        phaserGameRef.current = game;
        sceneRef.current = scene;
        scene.setKeybinds(settings.keybinds);

        if (threeMountRef.current) {
          world3DRef.current = new World3DOverlayController(threeMountRef.current);
          world3DRef.current.setGraphicsQuality(settings.graphicsQuality ?? 'auto');
        }
        requestAnimationFrame(() => syncStageSizes());

        // 2. Wait for first real 3D frame (with bounded fallback so loading never hangs)
        setLoadingState({
          visible: true,
          fading: false,
          progress: 90,
          stage: 'Iluminando a Vila de Valdora...',
        });
        await Promise.race([
          firstFramePromise,
          new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
        ]);

        if (bootTokenRef.current !== token) return;
        setLoadingState({
          visible: true,
          fading: false,
          progress: 100,
          stage: 'Bem-vindo a Eldoria!',
        });

        await new Promise<void>((resolve) => window.setTimeout(resolve, 220));
        if (bootTokenRef.current !== token) return;
        setScreen('playing');
        document.body.dataset.state = 'playing';
        setLoadingState((prev) => ({ ...prev, fading: true }));

        window.setTimeout(() => {
          if (bootTokenRef.current === token) {
            setLoadingState((prev) => ({ ...prev, visible: false, fading: false }));
          }
        }, 520);
      };

      void startSession();
    },
    [destroyPhaser, settings, syncStageSizes]
  );

  const handleRestartGraphics = useCallback(() => {
    const prevSync = world3DRef.current?.getLastSyncState() ?? null;
    if (world3DRef.current) {
      world3DRef.current.dispose();
      world3DRef.current = null;
    }
    if (threeMountRef.current) {
      const next3D = new World3DOverlayController(threeMountRef.current);
      next3D.setGraphicsQuality(settings.graphicsQuality ?? 'auto');
      if (prevSync) {
        next3D.updateSync(prevSync);
      }
      world3DRef.current = next3D;
    }
    requestAnimationFrame(() => syncStageSizes());
  }, [cameraMode, settings.graphicsQuality, syncStageSizes]);

  const handleStartNew = useCallback(() => {
    soundEngine.startBgm('village');
    clearSaveGame();
    const fresh = createInitialPlayerProgress();
    bootGameSession(fresh);
  }, [bootGameSession]);

  const handleContinue = useCallback(() => {
    soundEngine.startBgm('village');
    const saved = loadGame();
    if (!saved) {
      handleStartNew();
      return;
    }
    bootGameSession(saved.progress, { x: saved.playerX, y: saved.playerY });
  }, [bootGameSession, handleStartNew]);

  // Support ?autostart=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const fresh = createInitialPlayerProgress();
      bootGameSession(fresh);
    }
    return () => destroyPhaser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause / Overlay simulation freeze sync
  useEffect(() => {
    const shouldFreeze =
      screen !== 'playing' || activeDialogue !== null || sheetTab !== null || showSettingsModal;
    sceneRef.current?.setPaused(shouldFreeze);
  }, [screen, activeDialogue, sheetTab, showSettingsModal]);

  // Global keyboard shortcuts during play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title' || screen === 'loading' || screen === 'gameover') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (showSettingsModal) {
          setShowSettingsModal(false);
        } else if (activeDialogue) {
          soundEngine.stopVoiceSpeech();
          setActiveDialogue(null);
        } else if (sheetTab) {
          setSheetTab(null);
        } else if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (screen !== 'playing' || activeDialogue || showSettingsModal) return;

      const kb = resolveKeybinds(settings);
      if (doesCodeMatchBinding(e.code, kb.inventoryMenu) || e.code === 'Tab') {
        e.preventDefault();
        setSheetTab((prev) => (prev === 'inventory' ? null : 'inventory'));
      } else if (doesCodeMatchBinding(e.code, kb.skillsMenu)) {
        setSheetTab((prev) => (prev === 'skills' ? null : 'skills'));
      } else if (doesCodeMatchBinding(e.code, kb.statusMenu)) {
        setSheetTab((prev) => (prev === 'attributes' ? null : 'attributes'));
      } else if (doesCodeMatchBinding(e.code, kb.questsMenu)) {
        setSheetTab((prev) => (prev === 'quests' ? null : 'quests'));
      } else if (doesCodeMatchBinding(e.code, kb.mapMenu)) {
        setSheetTab((prev) => (prev === 'map' ? null : 'map'));
      } else if (doesCodeMatchBinding(e.code, kb.powersMenu)) {
        setSheetTab((prev) => (prev === 'powers' ? null : 'powers'));
      } else if (doesCodeMatchBinding(e.code, kb.cameraToggle) && !sheetTab) {
        const nextMode = cycleCameraMode(cameraModeRef.current);
        applySettingsUpdate((prev) => ({ ...prev, cameraMode: nextMode }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeDialogue, sheetTab, showSettingsModal, settings, applySettingsUpdate]);

  const commitProgressUpdate = useCallback((updater: (draft: PlayerProgressState) => void) => {
    const cloned: PlayerProgressState = JSON.parse(JSON.stringify(progressRef.current));
    updater(cloned);
    progressRef.current = cloned;
    setProgress(cloned);
    sceneRef.current?.syncExternalProgress(cloned);
    sceneRef.current?.saveCheckpoint();
  }, []);

  // Dialogue Choices Handler
  const handleDialogueChoice = (choice: DialogueChoice) => {
    if (choice.nextNodeId) {
      const next = getSecondaryDialogueNode(choice.nextNodeId);
      if (next) {
        soundEngine.speakNpcDialogue(next.speaker, next.text);
        setActiveDialogue(next);
        return;
      }
    }

    if (choice.action === 'accept_quest' && choice.questId) {
      commitProgressUpdate((p) => {
        const q = p.quests.find((item) => item.id === choice.questId);
        if (q && q.status === 'available') {
          q.status = 'active';
          if (q.id === 'q1_despertar') q.objectives[0].current = 1;
          if (q.id === 'q3_ferreiro') {
            q.objectives[0].current = 1;
            // Borin lends a Katana so player learns a second style; Staff & Shadow Armor come as completion rewards
            const katana = WEAPON_CATALOG.find((w) => w.id === 'wpn_katana_prata');
            if (katana && !p.weaponsOwned.some((w) => w.id === katana.id)) {
              p.weaponsOwned.push({ ...katana });
            }
          }
          if (q.id === 'q4_ruinas') q.objectives[0].current = 1;
          if (q.id === 'q6_segredo') q.objectives[0].current = 1;
        }
      });
      soundEngine.playPickup();
      soundEngine.stopVoiceSpeech();
      setActiveDialogue(null);
      return;
    }

    if (choice.action === 'complete_quest' && choice.questId) {
      commitProgressUpdate((p) => {
        const q = p.quests.find((item) => item.id === choice.questId);
        if (!q || q.status === 'completed') return;
        q.objectives.forEach((o) => (o.current = o.required));
        q.status = 'completed';
        p.coins += q.rewards.coins;
        grantXpToProgress(p, q.rewards.xp);
        if (q.rewards.unlockSkillPoint) {
          p.skillPoints += q.rewards.unlockSkillPoint;
        }
        if (q.rewards.items) {
          for (const itemId of q.rewards.items) {
            const armor = ARMOR_CATALOG.find((a) => a.id === itemId);
            if (armor && !p.armorsOwned.some((a) => a.id === armor.id)) {
              p.armorsOwned.push({ ...armor });
            }
            const weapon = WEAPON_CATALOG.find((w) => w.id === itemId);
            if (weapon && !p.weaponsOwned.some((w) => w.id === weapon.id)) {
              p.weaponsOwned.push({ ...weapon });
            }
            const cons = p.consumables.find((c) => c.id === itemId);
            if (cons) cons.quantity += 1;
          }
        }
        // Automatically offer/activate next natural quest for smooth flow
        if (q.id === 'q1_despertar') {
          const q2 = p.quests.find((item) => item.id === 'q2_lobos');
          if (q2 && q2.status === 'available') q2.status = 'active';
        }
      });
      soundEngine.playFanfare();
      soundEngine.stopVoiceSpeech();
      setActiveDialogue(null);
      return;
    }

    if (choice.action === 'open_blacksmith') {
      soundEngine.stopVoiceSpeech();
      setActiveDialogue(null);
      setSheetTab('blacksmith');
      return;
    }

    if (choice.action === 'open_equipment') {
      soundEngine.stopVoiceSpeech();
      setActiveDialogue(null);
      setSheetTab('inventory');
      return;
    }

    if (choice.action === 'activate_altar') {
      commitProgressUpdate((p) => {
        const q6 = p.quests.find((item) => item.id === 'q6_segredo');
        if (q6 && q6.status !== 'completed') {
          q6.objectives.forEach((o) => (o.current = o.required));
          q6.status = 'completed';
          grantXpToProgress(p, q6.rewards.xp);
          p.coins += q6.rewards.coins;
          p.skillPoints += q6.rewards.unlockSkillPoint ?? 0;
        }
        const primaryStand = p.stands.find((s) => s.id === 'stand_caos');
        const secondaryStand = p.stands.find((s) => s.id === 'stand_ordem');
        if (primaryStand && !primaryStand.unlocked) {
          primaryStand.unlocked = true;
          p.activeStandId = primaryStand.id;
        } else if (secondaryStand) {
          secondaryStand.unlocked = true;
          p.activeStandId = secondaryStand.id;
        }
        p.chapter1Completed = true;
        p.flags.chapter1Completed = true;
      });
      soundEngine.playFanfare();
      soundEngine.stopVoiceSpeech();
      setActiveDialogue(null);
      setScreen('gameover');
      setOutcome({
        victory: true,
        summary: {
          level: progressRef.current.level,
          kills: progressRef.current.killsTotal,
          coins: progressRef.current.coins,
          bossHpPct: 0,
        },
      });
      return;
    }

    soundEngine.stopVoiceSpeech();
    setActiveDialogue(null);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b0f17]">
      {/* Clean 100% Viewport World Stage: Three.js */}
      <div
        data-testid="camera-3d-stage"
        data-camera-mode={cameraMode}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (isAnyModalOpen) return;
          if (effectiveDeviceMode === 'mobile' || e.pointerType === 'touch') {
            // um dedo por vez gira a câmera (o joystick fica fora deste elemento)
            fpTouchLookRef.current = { active: true, pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
          } else if (document.pointerLockElement) {
            // com o mouse capturado o Phaser não recebe o clique
            if (e.button === 0) sceneRef.current?.triggerTouchAction('attack');
            else if (e.button === 2) sceneRef.current?.triggerTouchAction('heavy');
          } else if (cameraModeRef.current === 'first_person') {
            try {
              const targetCanvas = threeMountRef.current?.querySelector('canvas') as
                | (HTMLCanvasElement & { requestPointerLock?: () => Promise<void> | void })
                | null;
              const lockRes = targetCanvas?.requestPointerLock?.();
              if (lockRes && typeof (lockRes as Promise<void>).catch === 'function') {
                (lockRes as Promise<void>).catch(() => {});
              }
            } catch {
              // o olhar livre continua mesmo se o navegador negar a captura
            }
          }
        }}
        onPointerMove={(e) => {
          const look = fpTouchLookRef.current;
          if (look.active && look.pointerId === e.pointerId) {
            const dx = e.clientX - look.lastX;
            const dy = e.clientY - look.lastY;
            look.lastX = e.clientX;
            look.lastY = e.clientY;
            sceneRef.current?.adjustFirstPersonLook(-dx * 0.0075, -dy * 0.005);
          }
        }}
        onPointerUp={() => {
          fpTouchLookRef.current.active = false;
          fpTouchLookRef.current.pointerId = null;
        }}
        onPointerCancel={() => {
          fpTouchLookRef.current.active = false;
          fpTouchLookRef.current.pointerId = null;
        }}
        onPointerLeave={() => {
          fpTouchLookRef.current.active = false;
          fpTouchLookRef.current.pointerId = null;
        }}
        className="absolute inset-0 h-full w-full touch-none"
      >
        {/* Phaser: só simulação e entradas */}
        <div
          ref={mountRef}
          data-testid="game-canvas-container"
          className="absolute inset-0 h-full w-full"
        />

        {/* True HD-2D Three.js 3D Renderer */}
        <div
          ref={threeMountRef}
          data-testid="world-3d-overlay"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        />

        {/* Stage 6: Subtle Cinematic Per-Region Color Grade & Vignette */}
        {screen !== 'title' &&
          hud &&
          !hud.inDungeon &&
          !hud.inInterior &&
          (() => {
            const grade = buildCinematicGradeBackground(
              hud.regionName,
              hud.atmosphere.phase,
              Boolean(hud.atmosphere.isBloodMoon)
            );
            return (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[15] h-full w-full transition-colors duration-700"
                style={{
                  backgroundColor: grade.tint,
                  backgroundImage: grade.vignette,
                }}
              />
            );
          })()}
      </div>

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          existingSave={existingSave}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenCredits={() => setShowCreditsModal(true)}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen !== 'title' && screen !== 'loading' && hud && !cutscene && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          cameraMode={cameraMode}
          keybinds={resolveKeybinds(settings)}
          bottomCollapsed={Boolean(settings.hudBottomCollapsed)}
          onToggleBottomCollapsed={(collapsed) => {
            applySettingsUpdate((prev) => ({ ...prev, hudBottomCollapsed: collapsed }));
          }}
          modalOpen={activeDialogue !== null || sheetTab !== null || screen === 'paused' || screen === 'gameover'}
          showTouchControls={showTouchControls}
          onToggleMute={() => {
            applySettingsUpdate((prev) => ({ ...prev, muted: !prev.muted }));
          }}
          onCycleCameraMode={() => {
            const nextMode = cycleCameraMode(cameraMode);
            applySettingsUpdate((prev) => ({ ...prev, cameraMode: nextMode }));
          }}
          onPause={() => setScreen('paused')}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenTab={(t) => setSheetTab(t)}
          onVirtualMove={(vx, vy) => sceneRef.current?.setVirtualMove(vx, vy)}
          onTouchAction={(action) => sceneRef.current?.triggerTouchAction(action)}
        />
      )}

      {/* Apresentação do chefe: faixas de cinema, nome e fala */}
      {screen === 'playing' && cutscene && (
        <div className="absolute inset-0 z-50 flex flex-col justify-between" data-testid="boss-cutscene">
          <div className="h-[11%] bg-black flex items-center justify-end px-4">
            <button
              type="button"
              onClick={() => sceneRef.current?.endCutscene()}
              className="rounded border border-white/40 px-4 py-1.5 text-xs text-white cursor-pointer"
            >
              Pular
            </button>
          </div>
          <div>
            <div className="px-6 pb-3 text-center [text-shadow:0_2px_8px_#000]">
              <p className="text-xs tracking-[0.3em] uppercase text-amber-200">{cutscene.place}</p>
              <h2 className="text-3xl md:text-5xl font-bold text-white">{cutscene.name}</h2>
              <p className="mt-2 min-h-6 text-base italic text-white">{cutscene.line}</p>
            </div>
            <div className="h-[11vh] bg-black" />
          </div>
        </div>
      )}

      {/* JoJo-style Stand Summon Cut-In */}
      {screen === 'playing' && standCutIn && (
        <StandCutInOverlay
          standName={standCutIn.standName}
          ultimateName={standCutIn.ultimateName}
          color={standCutIn.color}
        />
      )}

      {/* Dialogue Modal */}
      {activeDialogue && (
        <DialogueModal
          node={activeDialogue}
          onChoice={handleDialogueChoice}
          onClose={() => {
            soundEngine.stopVoiceSpeech();
            setActiveDialogue(null);
          }}
        />
      )}

      {/* Character Sheet / Skills / Inventory / Forge / Mastery / Quests / Map */}
      {sheetTab && (
        <CharacterSheetModal
          tab={sheetTab}
          progress={progress}
          hud={hud}
          onChangeTab={(t) => setSheetTab(t)}
          onClose={() => setSheetTab(null)}
          onEquipWeapon={(weaponId) => {
            commitProgressUpdate((p) => {
              const target = p.weaponsOwned.find((w) => w.id === weaponId);
              if (target && canEquipWeaponInProgress(p, target).allowed) {
                equipWeaponInProgress(p, weaponId);
              }
            });
            soundEngine.playPickup();
          }}
          onSetTransmog={(cat: WeaponCategory | null) => {
            commitProgressUpdate((p) => {
              p.transmogCategory = cat;
            });
          }}
          onEquipArmor={(armorId) => {
            commitProgressUpdate((p) => {
              const arm = p.armorsOwned.find((a) => a.id === armorId);
              if (arm && canEquipArmorInProgress(p, arm).allowed) {
                p.equippedArmor[arm.slot] = arm.id;
              }
            });
            soundEngine.playPickup();
          }}
          onUnequipArmor={(slot) => {
            commitProgressUpdate((p) => {
              unequipArmorSlotInProgress(p, slot);
            });
            soundEngine.playPickup();
          }}
          onUseConsumable={(consumableId) => {
            commitProgressUpdate((p) => {
              const item = p.consumables.find((c) => c.id === consumableId);
              if (!item || item.quantity <= 0 || item.kind !== 'heal_hp') return;
              item.quantity -= 1;
              const w = p.weaponsOwned.find((x) => x.id === p.equippedWeaponId) ?? p.weaponsOwned[0];
              const st = calculateDerivedStats(
                p.level,
                p.attributes,
                w,
                p.equippedArmor,
                p.armorsOwned,
                p.classSkills,
                p.masteries[w.category],
                p.skillRanks,
                p.activeClass
              );
              p.hp = Math.min(st.maxHp, p.hp + item.amount);
            });
            soundEngine.playPickup();
          }}
          onUpgradeWeapon={(weaponId) => {
            commitProgressUpdate((p) => {
              upgradeWeaponInProgress(p, weaponId);
            });
            soundEngine.playFanfare();
          }}
          onForgeWeapon={(weaponId, costCoins) => {
            commitProgressUpdate((p) => {
              const w = WEAPON_CATALOG.find((x) => x.id === weaponId);
              if (!w || p.coins < costCoins || p.weaponsOwned.some((o) => o.id === weaponId)) return;
              p.coins -= costCoins;
              p.weaponsOwned.push({ ...w });
              equipWeaponInProgress(p, w.id);
            });
            soundEngine.playFanfare();
          }}
          onForgeArmor={(armorId, costCoins) => {
            commitProgressUpdate((p) => {
              const arm = ARMOR_CATALOG.find((x) => x.id === armorId);
              if (!arm || p.coins < costCoins || p.armorsOwned.some((o) => o.id === armorId)) return;
              p.coins -= costCoins;
              p.armorsOwned.push({ ...arm });
              p.equippedArmor[arm.slot] = arm.id;
            });
            soundEngine.playFanfare();
          }}
          onConfirmAttributes={(nextAttrs: Attributes, spentPoints: number) => {
            commitProgressUpdate((p) => {
              if (spentPoints <= 0 || spentPoints > p.attributePoints) return;
              p.attributes = { ...nextAttrs };
              p.attributePoints -= spentPoints;
            });
            soundEngine.playPickup();
          }}
          onUnlockSkill={(skillId) => {
            commitProgressUpdate((p) => {
              const sk = p.classSkills.find((s) => s.id === skillId);
              if (sk && !sk.unlocked && p.skillPoints >= sk.cost) {
                p.skillPoints -= sk.cost;
                sk.unlocked = true;
              }
            });
            soundEngine.playPickup();
          }}
          onUnlockSkillTreeNode={(skillId) => {
            commitProgressUpdate((p) => {
              unlockOrUpgradeSkillInProgress(p, skillId);
            });
            soundEngine.playPickup();
          }}
          onSelectClass={(cls: CombatClassId) => {
            commitProgressUpdate((p) => {
              selectClassInProgress(p, cls);
            });
            soundEngine.playPickup();
          }}
          onSelectStand={(standId) => {
            commitProgressUpdate((p) => {
              p.activeStandId = standId;
            });
          }}
          onSelectFruit={(fruitId) => {
            commitProgressUpdate((p) => {
              p.activeFruitId = fruitId;
            });
          }}
          onAcceptQuest={(questId) => {
            commitProgressUpdate((p) => {
              acceptQuestInProgress(p, questId);
            });
            soundEngine.playPickup();
          }}
          onAbandonQuest={(questId) => {
            commitProgressUpdate((p) => {
              abandonQuestInProgress(p, questId);
            });
          }}
          onTrackQuest={(questId) => {
            commitProgressUpdate((p) => {
              p.trackedQuestId = questId;
            });
          }}
          onCompleteQuest={(questId) => {
            commitProgressUpdate((p) => {
              completeQuestInProgress(p, questId);
            });
            soundEngine.playFanfare();
          }}
          onPinMapTarget={(pin) => {
            commitProgressUpdate((p) => {
              p.pinnedMapTarget = pin;
            });
          }}
          onMarkQuestOnMap={(questId) => {
            const q = progressRef.current.quests.find((item) => item.id === questId);
            const dest = q ? resolveQuestMapDestination(q, buildEldoriaWorld()) : null;
            if (q && dest) {
              commitProgressUpdate((p) => {
                p.trackedQuestId = q.id;
                p.pinnedMapTarget = dest;
              });
              setSheetTab('map');
            }
          }}
          onFastTravel={(region) => {
            sceneRef.current?.teleportToRegion(region);
          }}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && !showSettingsModal && (
        <PauseModal
          onResume={() => setScreen('playing')}
          onSave={() => {
            sceneRef.current?.saveCheckpoint();
            setScreen('playing');
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
          onReturnTitle={() => {
            sceneRef.current?.saveCheckpoint();
            destroyPhaser();
            setHud(null);
            setScreen('title');
          }}
        />
      )}

      {/* Victory / Defeat Modal */}
      {screen === 'gameover' && outcome && (
        <OutcomeModal
          victory={outcome.victory}
          summary={outcome.summary}
          onAction={() => {
            if (outcome.victory) {
              setOutcome(null);
              setScreen('playing');
            } else {
              // Revive at Valdora / Eldoria with full HP keeping progress!
              commitProgressUpdate((p) => {
                const w = p.weaponsOwned.find((x) => x.id === p.equippedWeaponId) ?? p.weaponsOwned[0];
                const st = calculateDerivedStats(
                  p.level,
                  p.attributes,
                  w,
                  p.equippedArmor,
                  p.armorsOwned,
                  p.classSkills,
                  p.masteries[w.category],
                  p.skillRanks,
                  p.activeClass
                );
                p.hp = st.maxHp;
                p.energy = st.maxEnergy;
              });
              bootGameSession(progressRef.current);
            }
          }}
          onReturnTitle={() => {
            destroyPhaser();
            setHud(null);
            setOutcome(null);
            setScreen('title');
          }}
        />
      )}

      {/* Settings & Credits Modals */}
      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdate={(next) => {
            applySettingsUpdate(next);
          }}
          onRestartGraphics={handleRestartGraphics}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showCreditsModal && <CreditsModal onClose={() => setShowCreditsModal(false)} />}

      {/* Game Loading Screen */}
      {loadingState.visible && (
        <LoadingScreen
          progress={loadingState.progress}
          stage={loadingState.stage}
          fading={loadingState.fading}
        />
      )}
    </div>
  );
}
