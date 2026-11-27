import React from 'react';
import { HelpCircle, Pause, Volume2, VolumeX } from 'lucide-react';
import { ABILITY_CONFIG, xpForNextLevel } from '../../game/GameConfig';
import { AbilityId, HudSnapshot, PlayerProfile } from '../../game/types';
import { PrismFragmentIcon, RiftShardIcon } from './GameIcons';

interface HUDProps {
  hud: HudSnapshot;
  profile: PlayerProfile;
  onTriggerAbility: (id: AbilityId) => void;
  onToggleHoverboard: () => void;
  onToggleMute: () => void;
  onOpenControls: () => void;
  onPause: () => void;
  onDismissTutorial: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  hud,
  profile,
  onTriggerAbility,
  onToggleHoverboard,
  onToggleMute,
  onOpenControls,
  onPause,
  onDismissTutorial,
}) => {
  const xpReq = xpForNextLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / xpReq) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Cluster */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Level, XP, Area, Checkpoint, Active Mission */}
        <div className="flex flex-col gap-2 max-w-[260px] sm:max-w-xs">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#17172D]/85 border border-[#35E9FF]/35 shadow-[0_4px_16px_rgba(10,10,26,0.5)]">
            <div className="flex items-center justify-between gap-3 mb-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#35E9FF] text-[#17172D] font-mono-num font-bold text-xs">
                  LVL {profile.level}
                </span>
                <span className="font-display font-bold text-xs sm:text-sm text-[#F5F4FF] truncate">
                  {hud.worldName}
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-[#A9B4DF]">
                {profile.xp}/{xpReq} XP
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#26274D] overflow-hidden mb-1.5">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${xpPct}%`, backgroundColor: '#74F5C1' }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#C8C7E8]">
              <span className="truncate">{hud.areaName}</span>
              <span className="text-[#74F5C1] truncate ml-2">Anchor: {hud.checkpointName}</span>
            </div>
          </div>

          {hud.activeMission && (
            <div className="px-3 py-2 rounded-xl bg-[#17172D]/82 border border-[#74F5C1]/30">
              <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[#74F5C1] font-bold">
                <span className="truncate">{hud.activeMission.name}</span>
                <span className="font-mono-num shrink-0">
                  {hud.activeMission.progress}/{hud.activeMission.target}
                </span>
              </div>
              <p className="text-[11px] text-[#D7D5F2] leading-snug mt-0.5 line-clamp-2">
                {hud.activeMission.description}
              </p>
            </div>
          )}

          {hud.raceState.active && (
            <div className="px-3 py-1.5 rounded-xl bg-[#17172D]/90 border border-[#FFE36B]/60 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#FFE36B]">
                RING {hud.raceState.ringIndex}/{hud.raceState.totalRings}
              </span>
              <span className="font-mono-num font-bold text-sm text-[#F5F4FF]">
                {hud.raceState.elapsedSec.toFixed(1)}s
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Shards, Prisms & Utility Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#17172D]/86 border border-[#F5F4FF]/18">
              <div className="flex items-center gap-1.5">
                <RiftShardIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span
                  data-testid="hud-shards"
                  className="font-mono-num font-bold text-base sm:text-lg text-[#35E9FF] hud-stroke"
                >
                  {profile.riftShards}
                </span>
              </div>
              <div className="h-4 w-px bg-[#F5F4FF]/20" />
              <div className="flex items-center gap-1.5">
                <PrismFragmentIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span
                  data-testid="hud-prisms"
                  className="font-mono-num font-bold text-base sm:text-lg text-[#FF73C8] hud-stroke"
                >
                  {profile.prismFragments}
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label={profile.settings.muted ? 'Unmute Audio' : 'Mute Audio'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#17172D]/86 border border-[#F5F4FF]/20 text-[#F5F4FF] hover:border-[#35E9FF] cursor-pointer"
              >
                {profile.settings.muted ? <VolumeX className="w-4 h-4 text-[#FF73C8]" /> : <Volume2 className="w-4 h-4 text-[#35E9FF]" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Controls Guide"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenControls();
                }}
                className="w-9 h-9 rounded-xl hidden sm:flex items-center justify-center bg-[#17172D]/86 border border-[#F5F4FF]/20 text-[#F5F4FF] hover:border-[#74F5C1] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#74F5C1]" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Pause Game"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#17172D]/86 border border-[#F5F4FF]/20 text-[#F5F4FF] hover:border-[#FFAA45] cursor-pointer"
              >
                <Pause className="w-4 h-4 text-[#FFAA45]" />
              </button>
            </div>
          </div>

          <div className="text-[11px] font-mono-num text-[#D6D4F5]/90 hud-text-shadow">
            {hud.runTimeSec.toFixed(0)}s · {hud.saveStatus === 'saved' ? 'Saved' : 'Saving...'}
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Cluster: Toasts, Contextual Prompts & Rift Core Ability Bar */}
      <div className="flex flex-col items-center gap-2">
        {hud.toastMessage && (
          <div className="px-4 py-1.5 rounded-xl bg-[#17172D]/92 border border-[#FFE36B]/60 text-xs sm:text-sm font-bold text-[#FFE36B] shadow-lg">
            {hud.toastMessage}
          </div>
        )}

        {hud.interactPrompt && (
          <div className="px-4 py-1.5 rounded-xl bg-[#17172D]/90 border border-[#35E9FF]/60 text-xs font-semibold text-[#35E9FF]">
            {hud.interactPrompt}
          </div>
        )}

        {hud.tutorialHint && (
          <div className="pointer-events-auto max-w-xl flex items-center gap-3 px-4 py-2 rounded-xl bg-[#17172D]/90 border border-[#74F5C1]/50 text-xs text-[#F5F4FF]">
            <span className="text-[#74F5C1] font-bold uppercase tracking-wider shrink-0">Tip</span>
            <span className="flex-1">{hud.tutorialHint}</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onDismissTutorial();
              }}
              className="text-[#A9B4DF] hover:text-white font-bold px-1.5 cursor-pointer"
              aria-label="Dismiss tip"
            >
              ×
            </button>
          </div>
        )}

        {/* Ability Dock & Status */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl bg-[#17172D]/88 border border-[#F5F4FF]/18 shadow-[0_6px_24px_rgba(10,10,28,0.65)]">
          {/* Speed & Movement Mode Readout */}
          <div className="hidden md:flex flex-col pr-2 mr-1 border-r border-[#F5F4FF]/15 min-w-[84px]">
            <div className="flex items-baseline gap-1">
              <span className="font-mono-num font-bold text-lg text-[#F5F4FF]">{hud.speed}</span>
              <span className="text-[10px] text-[#A9B4DF]">KM/H</span>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#35E9FF]">
              {hud.gravityDir === -1
                ? 'GRAV INVERT'
                : hud.isGrinding
                  ? 'RAIL GRIND'
                  : hud.isWallRunning
                    ? 'WALL RUN'
                    : hud.isHoverboarding
                      ? 'HOVERBOARD'
                      : hud.animState.toUpperCase()}
            </span>
          </div>

          {hud.abilities.map((ab) => {
            const cfg = ABILITY_CONFIG[ab.id];
            const ready = ab.remaining <= 0.05;
            const active = ab.activeRemaining > 0.05;
            const ratio = ab.maxCooldown > 0 ? ab.remaining / ab.maxCooldown : 0;
            return (
              <button
                key={ab.id}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerAbility(ab.id);
                }}
                title={`${cfg.name} [${cfg.keyLabel}] — ${cfg.description}`}
                aria-label={`${cfg.name} (${cfg.keyLabel})`}
                className="relative flex flex-col items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl border transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: active ? 'rgba(53, 233, 255, 0.2)' : 'rgba(28, 30, 62, 0.92)',
                  borderColor: active ? cfg.color : ready ? `${cfg.color}88` : 'rgba(255,255,255,0.12)',
                  opacity: ready || active ? 1 : 0.62,
                }}
              >
                <span className="font-mono-num text-xs font-bold" style={{ color: cfg.color }}>
                  {cfg.keyLabel}
                </span>
                <span className="text-[9px] font-semibold text-[#E8E7FA] truncate max-w-[44px]">
                  {cfg.name.split(' ')[1] || cfg.name}
                </span>
                {!ready && (
                  <span
                    className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#17172D]/94 font-mono-num text-[11px] font-bold text-[#F5F4FF]"
                    style={{
                      boxShadow: `inset 0 -${Math.round((1 - ratio) * 44)}px 0 rgba(53,233,255,0.18)`,
                    }}
                  >
                    {ab.remaining.toFixed(1)}
                  </span>
                )}
              </button>
            );
          })}

          {/* Hoverboard Toggle Slot */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHoverboard();
            }}
            aria-label="Toggle Hoverboard (B)"
            className="flex flex-col items-center justify-center w-12 h-11 sm:w-14 sm:h-12 rounded-xl border transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: hud.isHoverboarding ? 'rgba(255, 170, 69, 0.25)' : 'rgba(28, 30, 62, 0.92)',
              borderColor: hud.isHoverboarding ? '#FFAA45' : 'rgba(255,170,69,0.55)',
            }}
          >
            <span className="font-mono-num text-xs font-bold text-[#FFAA45]">B</span>
            <span className="text-[9px] font-semibold text-[#F5F4FF]">Board</span>
          </button>

          {hud.hoverTrickScore > 0 && (
            <div className="hidden sm:flex flex-col pl-2 ml-1 border-l border-[#F5F4FF]/15">
              <span className="text-[10px] uppercase tracking-wider text-[#FFE36B] font-bold">
                Tricks
              </span>
              <span className="font-mono-num font-bold text-sm text-[#F5F4FF]">
                {hud.hoverTrickScore}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
