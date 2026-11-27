import React, { useEffect, useRef, useState } from 'react';
import { saveManager } from '../game/backend/SaveManager';
import { LOADING_TIPS } from '../game/GameConfig';
import { GameEngine } from '../game/GameEngine';
import { platformAdapter } from '../game/integration/EosenAdapter';
import { createDefaultProfile, unlockAndEquipCosmetic } from '../game/systems/ProgressionSystem';
import { GameSettings, HudSnapshot, PlayerProfile, WorldId } from '../game/types';
import { WORLDS } from '../game/worlds/WorldDefinitions';
import { HUD } from './ui/HUD';
import { LoadingScreen } from './ui/LoadingScreen';
import { MainMenu, MenuModalTab } from './ui/MainMenu';
import { MobileControls } from './ui/MobileControls';
import { MenuModalHost, PauseModal, VictoryModal } from './ui/Modals';

export const GameShell: React.FC = () => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [loadProgress, setLoadProgress] = useState(10);
  const [loadMessage, setLoadMessage] = useState('Initializing Rift Engine...');
  const [tipIndex] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length));

  const [profile, setProfile] = useState<PlayerProfile>(() => createDefaultProfile());
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [menuModal, setMenuModal] = useState<MenuModalTab>(null);
  const [showControlsFromPause, setShowControlsFromPause] = useState(false);
  const [showSettingsFromPause, setShowSettingsFromPause] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const touchCapable =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    setIsTouchDevice(touchCapable);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const boot = async () => {
      setLoadProgress(20);
      setLoadMessage('Connecting platform session...');
      const launchCtx = await platformAdapter.initialize();
      if (cancelled) return;

      setLoadProgress(45);
      setLoadMessage('Loading Runner profile & cosmetics...');
      const loadedProfile = saveManager.loadProfile(launchCtx.playerId, launchCtx.playerName);
      if (launchCtx.playerId) {
        loadedProfile.authMode = 'eosen';
      }
      setProfile({ ...loadedProfile });

      setLoadProgress(70);
      setLoadMessage('Generating 3D worlds & Rift Core shaders...');
      const engine = new GameEngine(
        mount,
        loadedProfile,
        (snapshot) => {
          setHud(snapshot);
        },
        () => {},
      );
      engineRef.current = engine;

      if (launchCtx.launchWorld && loadedProfile.unlockedWorlds.includes(launchCtx.launchWorld)) {
        engine.loadWorld(launchCtx.launchWorld, false);
      }

      setLoadProgress(100);
      setLoadMessage('Ready!');

      const params = new URLSearchParams(window.location.search);
      const autostart = params.get('autostart') === '1';

      engine.setScreen(autostart ? 'playing' : 'title');
      engine.startLoop();
    };

    boot();

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const syncProfile = (next: PlayerProfile) => {
    const copy = { ...next, updatedAt: Date.now() };
    saveManager.saveProfile(copy);
    setProfile(copy);
    engineRef.current?.updateProfile(copy);
  };

  const handleSelectWorld = (worldId: WorldId) => {
    setMenuModal(null);
    engineRef.current?.loadWorld(worldId, true);
  };

  const handleUnlockWorldWithShards = (worldId: WorldId) => {
    const cost = WORLDS[worldId].unlockCostShards;
    if (profile.riftShards < cost || profile.unlockedWorlds.includes(worldId)) return;
    const next: PlayerProfile = {
      ...profile,
      riftShards: profile.riftShards - cost,
      unlockedWorlds: [...profile.unlockedWorlds, worldId],
    };
    syncProfile(next);
  };

  const handleUnlockOrEquipCosmetic = (itemId: string) => {
    const copy: PlayerProfile = {
      ...profile,
      unlockedCosmetics: [...profile.unlockedCosmetics],
      equipped: { ...profile.equipped },
    };
    const res = unlockAndEquipCosmetic(copy, itemId);
    if (res.success) {
      syncProfile(copy);
    }
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    const next: PlayerProfile = {
      ...profile,
      settings: nextSettings,
    };
    syncProfile(next);
  };

  const handleUpdateDisplayName = (name: string) => {
    const next: PlayerProfile = {
      ...profile,
      displayName: name.slice(0, 24),
    };
    syncProfile(next);
  };

  const handleResetProfile = () => {
    const fresh = saveManager.resetProfile();
    setProfile(fresh);
    engineRef.current?.updateProfile(fresh);
    engineRef.current?.loadWorld('cloudbreak', false);
    setMenuModal(null);
  };

  const screen = hud?.screen ?? 'loading';
  const showMobile =
    screen === 'playing' &&
    (profile.settings.showMobileControls === 'always' ||
      (profile.settings.showMobileControls === 'auto' && isTouchDevice));

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#17172D]">
      {/* Isolated WebGL mount container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {screen === 'loading' && (
        <LoadingScreen
          progress={loadProgress}
          message={loadMessage}
          tip={LOADING_TIPS[tipIndex]}
        />
      )}

      {screen === 'title' && hud && (
        <MainMenu
          profile={profile}
          currentWorldId={hud.worldId}
          onPlay={() => engineRef.current?.startGame()}
          onContinue={() => engineRef.current?.restartRun()}
          onOpenModal={(tab) => setMenuModal(tab)}
        />
      )}

      {screen === 'playing' && hud && (
        <HUD
          hud={hud}
          profile={profile}
          onTriggerAbility={(id) => engineRef.current?.triggerAbility(id)}
          onToggleHoverboard={() => engineRef.current?.toggleHoverboard()}
          onToggleMute={() =>
            handleUpdateSettings({ ...profile.settings, muted: !profile.settings.muted })
          }
          onOpenControls={() => {
            engineRef.current?.setScreen('paused');
            setShowControlsFromPause(true);
          }}
          onPause={() => engineRef.current?.setScreen('paused')}
          onDismissTutorial={() => {
            setHud((prev) => (prev ? { ...prev, tutorialHint: null } : prev));
          }}
        />
      )}

      {showMobile && (
        <MobileControls
          onMoveInput={(inp) => engineRef.current?.setMobileInput(inp)}
          onCameraLook={(dx, dy) => engineRef.current?.rotateCameraBy(dx, dy)}
          onJumpDown={() => engineRef.current?.triggerJump()}
          onJumpUp={() => engineRef.current?.releaseJump()}
          onSlide={() => engineRef.current?.triggerSlide()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleHoverboard={() => engineRef.current?.toggleHoverboard()}
          onAbility={(id) => engineRef.current?.triggerAbility(id)}
        />
      )}

      {screen === 'paused' && hud && !showControlsFromPause && !showSettingsFromPause && (
        <PauseModal
          worldName={hud.worldName}
          onResume={() => engineRef.current?.setScreen('playing')}
          onRestartCheckpoint={() => {
            engineRef.current?.respawnAtCheckpoint();
            engineRef.current?.setScreen('playing');
          }}
          onOpenControls={() => setShowControlsFromPause(true)}
          onOpenSettings={() => setShowSettingsFromPause(true)}
          onReturnToMenu={() => {
            engineRef.current?.loadWorld(hud.worldId, false);
            engineRef.current?.setScreen('title');
          }}
        />
      )}

      {screen === 'gameover' && hud?.victoryStats && (
        <VictoryModal
          stats={hud.victoryStats}
          nextWorldId={engineRef.current?.getNextWorldId() ?? null}
          onPlayNextOrReplay={(wid) => {
            if (wid) engineRef.current?.loadWorld(wid, true);
            else engineRef.current?.restartRun();
          }}
          onReturnToMenu={() => {
            engineRef.current?.loadWorld(hud.worldId, false);
            engineRef.current?.setScreen('title');
          }}
        />
      )}

      {/* Main Menu or Pause Sub-Modals */}
      <MenuModalHost
        activeTab={
          showControlsFromPause
            ? 'controls'
            : showSettingsFromPause
              ? 'settings'
              : menuModal
        }
        profile={profile}
        currentWorldId={hud?.worldId ?? 'cloudbreak'}
        onClose={() => {
          setMenuModal(null);
          setShowControlsFromPause(false);
          setShowSettingsFromPause(false);
        }}
        onSelectWorld={handleSelectWorld}
        onUnlockWorldWithShards={handleUnlockWorldWithShards}
        onUnlockOrEquipCosmetic={handleUnlockOrEquipCosmetic}
        onUpdateSettings={handleUpdateSettings}
        onUpdateDisplayName={handleUpdateDisplayName}
        onResetProfile={handleResetProfile}
      />
    </div>
  );
};
