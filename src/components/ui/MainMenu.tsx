import React from 'react';
import {
  Award,
  Compass,
  Globe,
  Info,
  Play,
  RotateCcw,
  Settings,
  Shirt,
  Trophy,
} from 'lucide-react';
import { PlayerProfile } from '../../game/types';
import { WORLDS } from '../../game/worlds/WorldDefinitions';
import { GameLogoLockup, PrismFragmentIcon, RiftShardIcon } from './GameIcons';

export type MenuModalTab =
  | null
  | 'worlds'
  | 'customize'
  | 'challenges'
  | 'leaderboard'
  | 'settings'
  | 'credits'
  | 'controls';

interface MainMenuProps {
  profile: PlayerProfile;
  currentWorldId: keyof typeof WORLDS;
  onPlay: () => void;
  onContinue: () => void;
  onOpenModal: (tab: MenuModalTab) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  currentWorldId,
  onPlay,
  onContinue,
  onOpenModal,
}) => {
  const hasProgress =
    profile.riftShards > 0 ||
    profile.level > 1 ||
    profile.collectedIds.length > 0 ||
    Object.keys(profile.lastCheckpointByWorld).length > 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
      {/* Top Row: Calm Negative-Space Brand Lockup on Left, Compact Runner Badge on Top-Right */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-md space-y-5">
          <GameLogoLockup />

          {/* Primary & Secondary Menu Actions */}
          <div className="flex flex-col gap-2.5 max-w-xs pt-2">
            <button
              type="button"
              data-start="true"
              onClick={onPlay}
              className="group flex items-center justify-between px-6 py-3.5 rounded-xl font-display font-bold text-lg tracking-wide text-[#17172D] bg-[#35E9FF] hover:bg-[#6DF0FF] active:scale-[0.98] transition-all shadow-[0_6px_24px_rgba(53,233,255,0.45)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-5 h-5 fill-[#17172D]" />
                {hasProgress ? 'Continue Adventure' : 'Play'}
              </span>
              <span className="text-xs font-mono-num uppercase opacity-80">Enter</span>
            </button>

            {hasProgress && (
              <button
                type="button"
                onClick={onContinue}
                className="flex items-center justify-between px-5 py-2.5 rounded-xl font-semibold text-sm text-[#F5F4FF] bg-[#17172D]/88 border border-[#35E9FF]/40 hover:border-[#35E9FF] hover:bg-[#222347] transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#74F5C1]" />
                  Restart {WORLDS[currentWorldId].name}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenModal('worlds')}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#F5F4FF] bg-[#17172D]/86 border border-[#F5F4FF]/18 hover:border-[#35E9FF]/70 hover:bg-[#222347] transition-all cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#35E9FF]" />
                Worlds
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('customize')}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#F5F4FF] bg-[#17172D]/86 border border-[#F5F4FF]/18 hover:border-[#FF73C8]/70 hover:bg-[#222347] transition-all cursor-pointer"
              >
                <Shirt className="w-4 h-4 text-[#FF73C8]" />
                Customize
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('challenges')}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#F5F4FF] bg-[#17172D]/86 border border-[#F5F4FF]/18 hover:border-[#74F5C1]/70 hover:bg-[#222347] transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#74F5C1]" />
                Missions
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('leaderboard')}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#F5F4FF] bg-[#17172D]/86 border border-[#F5F4FF]/18 hover:border-[#FFE36B]/70 hover:bg-[#222347] transition-all cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-[#FFE36B]" />
                Rankings
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#D6D4F5] bg-[#17172D]/84 border border-[#F5F4FF]/15 hover:border-[#35E9FF]/60 transition-all cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('challenges')}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#D6D4F5] bg-[#17172D]/84 border border-[#F5F4FF]/15 hover:border-[#FFAA45]/60 transition-all cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-[#FFAA45]" />
                Collection
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('credits')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#D6D4F5] bg-[#17172D]/84 border border-[#F5F4FF]/15 hover:border-[#9D78FF]/60 transition-all cursor-pointer"
                aria-label="Credits"
              >
                <Info className="w-3.5 h-3.5" />
                Credits
              </button>
            </div>
          </div>
        </div>

        {/* Top-Right Compact Profile Currency Pill */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-4 px-4 py-2.5 rounded-xl bg-[#17172D]/86 border border-[#F5F4FF]/15">
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-wider text-[#74F5C1]">
              Lvl {profile.level} · {profile.displayName}
            </div>
            <div className="text-[11px] text-[#A9B4DF]">{WORLDS[currentWorldId].name}</div>
          </div>
          <div className="h-6 w-px bg-[#F5F4FF]/15" />
          <div className="flex items-center gap-1.5 font-mono-num font-bold text-sm text-[#35E9FF]">
            <RiftShardIcon className="w-4 h-4" />
            <span>{profile.riftShards}</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono-num font-bold text-sm text-[#FF73C8]">
            <PrismFragmentIcon className="w-4 h-4" />
            <span>{profile.prismFragments}</span>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin: Single Flat Control Hint Line */}
      <div className="text-center sm:text-left text-xs font-semibold tracking-wide text-[#F5F4FF] hud-stroke hud-text-shadow">
        WASD Move · Space Jump · Shift Sprint · Ctrl Slide · B Hoverboard · Q/R/F/T/G Rift Core · Esc Pause
      </div>
    </div>
  );
};
