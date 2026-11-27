import React, { useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Globe,
  HelpCircle,
  Lock,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { DEFAULT_KEYBINDINGS, WORLD_ORDER } from '../../game/GameConfig';
import { platformAdapter } from '../../game/integration/EosenAdapter';
import { saveManager } from '../../game/backend/SaveManager';
import {
  ACHIEVEMENTS,
  COSMETIC_CATALOG,
  getMissionProgress,
  MISSIONS,
} from '../../game/systems/ProgressionSystem';
import {
  CosmeticItem,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  KeyBindings,
  LeaderboardEntry,
  PlayerProfile,
  WorldId,
} from '../../game/types';
import { WORLDS } from '../../game/worlds/WorldDefinitions';
import { PrismFragmentIcon, RiftShardIcon } from './GameIcons';
import { MenuModalTab } from './MainMenu';

const ModalFrame: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, children }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0B0B1B]/78">
    <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#17172D] border border-[#35E9FF]/40 shadow-[0_16px_48px_rgba(6,6,20,0.85)] overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#F5F4FF]/12 bg-[#1D1E3B]">
        <div>
          <h2 className="font-display font-bold text-xl text-[#F5F4FF]">{title}</h2>
          {subtitle && <p className="text-xs text-[#A9B4DF] mt-0.5">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#26274D] text-[#F5F4FF] hover:bg-[#35E9FF] hover:text-[#17172D] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-6 overflow-y-auto custom-scroll space-y-4">{children}</div>
    </div>
  </div>
);

export const PauseModal: React.FC<{
  worldName: string;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onOpenControls: () => void;
  onOpenSettings: () => void;
  onReturnToMenu: () => void;
}> = ({
  worldName,
  onResume,
  onRestartCheckpoint,
  onOpenControls,
  onOpenSettings,
  onReturnToMenu,
}) => {
  const [confirmExit, setConfirmExit] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0B1B]/72">
      <div className="w-full max-w-sm rounded-2xl bg-[#17172D] border border-[#35E9FF]/45 p-6 shadow-2xl space-y-4">
        <div className="text-center">
          <p className="text-xs uppercase tracking-widest text-[#35E9FF] font-bold">Paused</p>
          <h2 className="font-display font-bold text-2xl text-[#F5F4FF] mt-1">{worldName}</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold bg-[#35E9FF] text-[#17172D] hover:bg-[#6DF0FF] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-[#17172D]" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestartCheckpoint}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-[#23254A] text-[#F5F4FF] border border-[#74F5C1]/35 hover:border-[#74F5C1] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#74F5C1]" />
            Restart from Checkpoint
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-[#23254A] text-[#F5F4FF] border border-[#F5F4FF]/15 hover:border-[#35E9FF] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#35E9FF]" />
            Controls
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm bg-[#23254A] text-[#F5F4FF] border border-[#F5F4FF]/15 hover:border-[#FFAA45] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#FFAA45]" />
            Settings
          </button>

          {!confirmExit ? (
            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              className="py-2.5 rounded-xl font-semibold text-sm bg-[#2A1D3D] text-[#FF73C8] border border-[#FF73C8]/35 hover:border-[#FF73C8] cursor-pointer"
            >
              Return to Main Menu
            </button>
          ) : (
            <div className="p-3 rounded-xl bg-[#2A1D3D] border border-[#FF73C8]/60 space-y-2 text-center">
              <p className="text-xs text-[#F5F4FF]">Leave current run and return to Main Menu?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-[#23254A] text-[#D6D4F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-[#FF73C8] text-[#17172D] cursor-pointer"
                >
                  Confirm Leave
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const VictoryModal: React.FC<{
  stats: NonNullable<HudSnapshot['victoryStats']>;
  nextWorldId: WorldId | null;
  onPlayNextOrReplay: (worldId?: WorldId) => void;
  onReturnToMenu: () => void;
}> = ({ stats, nextWorldId, onPlayNextOrReplay, onReturnToMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0B1B]/78">
    <div className="w-full max-w-md rounded-2xl bg-[#17172D] border border-[#74F5C1]/55 p-6 shadow-2xl space-y-5">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#74F5C1]/20 text-[#74F5C1] text-xs font-bold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" />
          Rift Portal Cleared
        </span>
        <h2 className="font-display font-bold text-3xl text-[#F5F4FF] mt-2">{stats.worldName}</h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-[#202246] border border-[#35E9FF]/25">
          <div className="text-[11px] uppercase text-[#A9B4DF]">Clear Time</div>
          <div className="font-mono-num font-bold text-xl text-[#35E9FF]">
            {stats.clearTimeSec.toFixed(1)}s
          </div>
        </div>
        <div className="p-3 rounded-xl bg-[#202246] border border-[#FFE36B]/25">
          <div className="text-[11px] uppercase text-[#A9B4DF]">Shards Earned</div>
          <div className="font-mono-num font-bold text-xl text-[#FFE36B]">+{stats.shardsEarned}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#202246] border border-[#FF73C8]/25">
          <div className="text-[11px] uppercase text-[#A9B4DF]">Best Trick Score</div>
          <div className="font-mono-num font-bold text-xl text-[#FF73C8]">{stats.trickBest}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#202246] border border-[#74F5C1]/25">
          <div className="text-[11px] uppercase text-[#A9B4DF]">XP Gained</div>
          <div className="font-mono-num font-bold text-xl text-[#74F5C1]">+{stats.xpEarned}</div>
        </div>
      </div>

      {stats.nextWorldUnlocked && (
        <div className="p-3 rounded-xl bg-[#24214D] border border-[#9D78FF] text-center text-sm font-semibold text-[#F5F4FF]">
          New World Unlocked: <span className="text-[#35E9FF]">{WORLDS[stats.nextWorldUnlocked].name}</span>!
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {nextWorldId ? (
          <button
            type="button"
            data-start="true"
            onClick={() => onPlayNextOrReplay(nextWorldId)}
            className="py-3 rounded-xl font-display font-bold bg-[#35E9FF] text-[#17172D] hover:bg-[#6DF0FF] cursor-pointer"
          >
            Enter {WORLDS[nextWorldId].name}
          </button>
        ) : (
          <button
            type="button"
            data-start="true"
            onClick={() => onPlayNextOrReplay()}
            className="py-3 rounded-xl font-display font-bold bg-[#35E9FF] text-[#17172D] hover:bg-[#6DF0FF] cursor-pointer"
          >
            Play Again
          </button>
        )}
        <button
          type="button"
          onClick={onReturnToMenu}
          className="py-2.5 rounded-xl font-semibold text-sm bg-[#23254A] text-[#F5F4FF] border border-[#F5F4FF]/15 hover:border-[#35E9FF] cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </div>
  </div>
);

export const MenuModalHost: React.FC<{
  activeTab: MenuModalTab;
  profile: PlayerProfile;
  currentWorldId: WorldId;
  onClose: () => void;
  onSelectWorld: (worldId: WorldId) => void;
  onUnlockWorldWithShards: (worldId: WorldId) => void;
  onUnlockOrEquipCosmetic: (itemId: string) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onUpdateDisplayName: (name: string) => void;
  onResetProfile: () => void;
}> = ({
  activeTab,
  profile,
  currentWorldId,
  onClose,
  onSelectWorld,
  onUnlockWorldWithShards,
  onUnlockOrEquipCosmetic,
  onUpdateSettings,
  onUpdateDisplayName,
  onResetProfile,
}) => {
  const [cosmeticFilter, setCosmeticFilter] = useState<'all' | CosmeticItem['slot']>('all');
  const [challengeTab, setChallengeTab] = useState<'missions' | 'achievements' | 'memories'>('missions');
  const [lbCategory, setLbCategory] = useState<LeaderboardEntry['category']>('race');
  const [lbWorldFilter, setLbWorldFilter] = useState<WorldId | 'all'>('all');
  const [rebindingKey, setRebindingKey] = useState<keyof KeyBindings | null>(null);

  if (!activeTab) return null;

  if (activeTab === 'worlds') {
    return (
      <ModalFrame
        title="World Selection"
        subtitle="Clear a world's Rift Portal or spend Rift Shards to unlock new dimensions early."
        onClose={onClose}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          {WORLD_ORDER.map((id) => {
            const w = WORLDS[id];
            const unlocked = profile.unlockedWorlds.includes(id);
            const completed = profile.completedWorlds.includes(id);
            const isCurrent = currentWorldId === id;
            const canBuy = !unlocked && profile.riftShards >= w.unlockCostShards;

            return (
              <div
                key={id}
                className="p-4 rounded-xl border flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: '#202246',
                  borderColor: isCurrent ? '#35E9FF' : unlocked ? 'rgba(245,244,255,0.2)' : 'rgba(245,244,255,0.1)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-lg text-[#F5F4FF] flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#35E9FF]" />
                      {w.name}
                    </span>
                    {completed ? (
                      <span className="px-2 py-0.5 rounded bg-[#74F5C1]/20 text-[#74F5C1] text-[11px] font-bold">
                        Cleared
                      </span>
                    ) : !unlocked ? (
                      <Lock className="w-4 h-4 text-[#FFAA45]" />
                    ) : null}
                  </div>
                  <div className="text-xs font-semibold text-[#FF73C8] mt-0.5">{w.subtitle}</div>
                  <p className="text-xs text-[#C8C7E8] mt-2 leading-relaxed">{w.description}</p>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectWorld(id)}
                    className="w-full py-2.5 rounded-xl font-display font-bold text-sm bg-[#35E9FF] text-[#17172D] hover:bg-[#6DF0FF] cursor-pointer"
                  >
                    Launch {w.name}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onUnlockWorldWithShards(id)}
                    className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: canBuy ? '#FFAA45' : '#26274D',
                      borderColor: '#FFAA45',
                      color: canBuy ? '#17172D' : '#F5F4FF',
                    }}
                  >
                    <RiftShardIcon className="w-3.5 h-3.5" />
                    Unlock Early ({w.unlockCostShards} Shards)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </ModalFrame>
    );
  }

  if (activeTab === 'customize') {
    const filtered =
      cosmeticFilter === 'all'
        ? COSMETIC_CATALOG
        : COSMETIC_CATALOG.filter((c) => c.slot === cosmeticFilter);

    return (
      <ModalFrame
        title="Customize Nova"
        subtitle="Purely visual styles, helmets, Rift Cores, hoverboards, and trails."
        onClose={onClose}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'skin', 'helmet', 'backpack', 'hoverboard', 'trail'] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setCosmeticFilter(slot)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                style={{
                  backgroundColor: cosmeticFilter === slot ? '#35E9FF' : '#23254A',
                  color: cosmeticFilter === slot ? '#17172D' : '#D6D4F5',
                }}
              >
                {slot}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm font-mono-num font-bold">
            <span className="flex items-center gap-1 text-[#35E9FF]">
              <RiftShardIcon className="w-4 h-4" />
              {profile.riftShards}
            </span>
            <span className="flex items-center gap-1 text-[#FF73C8]">
              <PrismFragmentIcon className="w-4 h-4" />
              {profile.prismFragments}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const owned = profile.unlockedCosmetics.includes(item.id);
            const equipped = profile.equipped[item.slot] === item.id;
            const affordable =
              profile.riftShards >= item.costShards && profile.prismFragments >= item.costPrisms;

            return (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: '#202246',
                  borderColor: equipped ? '#74F5C1' : 'rgba(245,244,255,0.14)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-[#A9B4DF]">
                      {item.slot}
                    </div>
                    <div className="font-display font-bold text-base text-[#F5F4FF]">{item.name}</div>
                    <p className="text-xs text-[#C8C7E8] mt-1">{item.description}</p>
                  </div>
                  <div className="flex gap-1 shrink-0 pt-1">
                    <span
                      className="w-4 h-4 rounded-full border border-white/30"
                      style={{ backgroundColor: item.primaryColor }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/30"
                      style={{ backgroundColor: item.accentColor }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!owned && !affordable}
                  onClick={() => onUnlockOrEquipCosmetic(item.id)}
                  className="w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: equipped ? '#74F5C1' : owned ? '#35E9FF' : '#2C2E5A',
                    color: equipped || owned ? '#17172D' : '#F5F4FF',
                  }}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Equipped
                    </>
                  ) : owned ? (
                    'Equip'
                  ) : (
                    <>
                      Unlock: {item.costShards} Shards
                      {item.costPrisms > 0 ? ` · ${item.costPrisms} Prisms` : ''}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </ModalFrame>
    );
  }

  if (activeTab === 'challenges') {
    const allMemories = WORLD_ORDER.flatMap((wid) =>
      WORLDS[wid].collectibles
        .filter((c) => c.type === 'memory')
        .map((c) => ({ ...c, worldName: WORLDS[wid].name })),
    );

    return (
      <ModalFrame
        title="Missions, Achievements & Collections"
        subtitle={`Level ${profile.level} · ${profile.completedMissions.length}/${MISSIONS.length} Missions · ${profile.unlockedAchievements.length}/${ACHIEVEMENTS.length} Achievements`}
        onClose={onClose}
      >
        <div className="flex gap-2">
          {(['missions', 'achievements', 'memories'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setChallengeTab(t)}
              className="px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
              style={{
                backgroundColor: challengeTab === t ? '#35E9FF' : '#23254A',
                color: challengeTab === t ? '#17172D' : '#D6D4F5',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {challengeTab === 'missions' && (
          <div className="space-y-2.5">
            {MISSIONS.map((m) => {
              const done = profile.completedMissions.includes(m.id);
              const prog = getMissionProgress(profile, m);
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-[#202246] border flex items-center justify-between gap-4"
                  style={{ borderColor: done ? '#74F5C1' : 'rgba(245,244,255,0.12)' }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-[#35E9FF]" />
                      <span className="font-display font-bold text-sm text-[#F5F4FF]">{m.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#2A2C56] text-[#FFAA45] font-bold">
                        {m.category} · {m.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-[#C8C7E8] mt-1">{m.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num font-bold text-sm text-[#74F5C1]">
                      {done ? 'Complete' : `${prog}/${m.target}`}
                    </div>
                    <div className="text-[11px] text-[#35E9FF]">
                      +{m.rewardShards} Shards · +{m.rewardXp} XP
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {challengeTab === 'achievements' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((a) => {
              const unlocked = profile.unlockedAchievements.includes(a.id);
              return (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-[#202246] border flex items-start gap-3"
                  style={{ borderColor: unlocked ? '#FFE36B' : 'rgba(245,244,255,0.12)', opacity: unlocked ? 1 : 0.72 }}
                >
                  <Award className={`w-5 h-5 shrink-0 mt-0.5 ${unlocked ? 'text-[#FFE36B]' : 'text-[#777BA8]'}`} />
                  <div>
                    <div className="font-display font-bold text-sm text-[#F5F4FF]">{a.name}</div>
                    <p className="text-xs text-[#C8C7E8] mt-0.5">{a.description}</p>
                    <div className="text-[11px] font-bold text-[#35E9FF] mt-1">
                      {unlocked ? 'Unlocked!' : `Reward: +${a.rewardShards} Shards`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {challengeTab === 'memories' && (
          <div className="space-y-3">
            {allMemories.map((mem) => {
              const found = profile.collectedIds.includes(mem.id);
              return (
                <div
                  key={mem.id}
                  className="p-4 rounded-xl bg-[#202246] border border-[#FFE36B]/25"
                >
                  <div className="flex items-center justify-between text-xs text-[#FFE36B] font-bold uppercase">
                    <span>{mem.worldName}</span>
                    <span>{found ? 'Discovered' : 'Hidden Relic'}</span>
                  </div>
                  <div className="font-display font-bold text-base text-[#F5F4FF] mt-1">
                    {found ? mem.title : '??? (Explore hidden caves & summits)'}
                  </div>
                  {found && <p className="text-xs text-[#D6D4F5] mt-1 leading-relaxed">{mem.lore}</p>}
                </div>
              );
            })}
          </div>
        )}
      </ModalFrame>
    );
  }

  if (activeTab === 'leaderboard') {
    const entries = saveManager.getLeaderboard(lbCategory, lbWorldFilter);
    return (
      <ModalFrame
        title="Leaderboard"
        subtitle="Your recorded personal bests across Hoverboard Races, Parkour Clears, and Trick Combos."
        onClose={onClose}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                ['race', 'Hoverboard Race'],
                ['parkour', 'Parkour Clear'],
                ['tricks', 'Trick Score'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setLbCategory(cat)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: lbCategory === cat ? '#35E9FF' : '#23254A',
                  color: lbCategory === cat ? '#17172D' : '#D6D4F5',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLbWorldFilter('all')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: lbWorldFilter === 'all' ? '#FF73C8' : '#23254A',
                color: lbWorldFilter === 'all' ? '#17172D' : '#D6D4F5',
              }}
            >
              All Worlds
            </button>
            {WORLD_ORDER.map((wid) => (
              <button
                key={wid}
                type="button"
                onClick={() => setLbWorldFilter(wid)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: lbWorldFilter === wid ? '#FF73C8' : '#23254A',
                  color: lbWorldFilter === wid ? '#17172D' : '#D6D4F5',
                }}
              >
                {WORLDS[wid].name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#202246] border border-[#74F5C1]/30 text-xs text-[#C8C7E8]">
          <ShieldCheck className="w-4 h-4 text-[#74F5C1] shrink-0" />
          <span>{platformAdapter.adapterName} · Personal scores stored locally.</span>
        </div>

        <div className="space-y-2">
          {entries.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#A9B4DF] bg-[#202246] rounded-xl">
              No runs recorded yet. Complete a world, time trial, or hoverboard trick combo to post your score!
            </div>
          ) : (
            entries.map((e, i) => (
              <div
                key={e.id}
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#202246] border border-[#F5F4FF]/10"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-bold text-sm text-[#FFE36B] w-6">#{i + 1}</span>
                  <Trophy className="w-4 h-4 text-[#35E9FF]" />
                  <div>
                    <div className="font-bold text-sm text-[#F5F4FF]">
                      {e.playerName || profile.displayName || 'Player'}
                    </div>
                    <div className="text-[11px] text-[#A9B4DF]">{WORLDS[e.worldId].name}</div>
                  </div>
                </div>
                <div className="font-mono-num font-bold text-sm text-[#74F5C1]">
                  {e.timeSec !== undefined ? `${e.timeSec.toFixed(1)}s` : `${e.score} pts`}
                </div>
              </div>
            ))
          )}
        </div>
      </ModalFrame>
    );
  }

  if (activeTab === 'settings') {
    const s = profile.settings;
    const update = (patch: Partial<GameSettings>) => onUpdateSettings({ ...s, ...patch });

    return (
      <ModalFrame title="Settings" subtitle="Player name, graphics quality, audio mix, camera, mobile layout & keybindings." onClose={onClose}>
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#35E9FF] mb-2">
              Player Name
            </label>
            <input
              type="text"
              maxLength={24}
              value={profile.displayName}
              onChange={(e) => onUpdateDisplayName(e.target.value)}
              placeholder="Player"
              className="w-full sm:w-64 px-3 py-2 rounded-xl bg-[#202246] border border-[#F5F4FF]/18 text-sm font-semibold text-[#F5F4FF] focus:outline-none focus:border-[#35E9FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#35E9FF] mb-2">
              Graphics Quality
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => update({ graphicsQuality: q })}
                  className="py-2 rounded-xl text-xs font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: s.graphicsQuality === q ? '#35E9FF' : '#23254A',
                    color: s.graphicsQuality === q ? '#17172D' : '#F5F4FF',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#D6D4F5]">
                Master Volume ({Math.round(s.masterVolume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.masterVolume}
                onChange={(e) => update({ masterVolume: parseFloat(e.target.value) })}
                className="w-full accent-[#35E9FF]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#D6D4F5]">
                Music Volume ({Math.round(s.musicVolume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.musicVolume}
                onChange={(e) => update({ musicVolume: parseFloat(e.target.value) })}
                className="w-full accent-[#FF73C8]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#D6D4F5]">
                SFX Volume ({Math.round(s.sfxVolume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.sfxVolume}
                onChange={(e) => update({ sfxVolume: parseFloat(e.target.value) })}
                className="w-full accent-[#74F5C1]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#D6D4F5]">
                Camera Sensitivity ({s.cameraSensitivity.toFixed(1)}x)
              </span>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={s.cameraSensitivity}
                onChange={(e) => update({ cameraSensitivity: parseFloat(e.target.value) })}
                className="w-full accent-[#FFAA45]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#D6D4F5]">Touch Controls:</span>
              {(['auto', 'always', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => update({ showMobileControls: mode })}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer"
                  style={{
                    backgroundColor: s.showMobileControls === mode ? '#74F5C1' : '#23254A',
                    color: s.showMobileControls === mode ? '#17172D' : '#F5F4FF',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => update({ muted: !s.muted })}
              className="px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: s.muted ? '#FF73C8' : '#23254A',
                color: s.muted ? '#17172D' : '#F5F4FF',
              }}
            >
              {s.muted ? 'Audio Muted' : 'Audio Enabled'}
            </button>
          </div>

          {/* Key Remapping */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#35E9FF]">
                Key Bindings (Click to Remap)
              </span>
              <button
                type="button"
                onClick={() => update({ keyBindings: { ...DEFAULT_KEYBINDINGS } })}
                className="text-xs text-[#FFAA45] hover:underline cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(s.keyBindings) as Array<keyof KeyBindings>).map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => setRebindingKey(action)}
                  onKeyDown={(e) => {
                    if (rebindingKey === action) {
                      e.preventDefault();
                      update({ keyBindings: { ...s.keyBindings, [action]: e.code } });
                      setRebindingKey(null);
                    }
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#202246] border text-xs cursor-pointer"
                  style={{
                    borderColor: rebindingKey === action ? '#FFE36B' : 'rgba(245,244,255,0.14)',
                  }}
                >
                  <span className="capitalize text-[#C8C7E8]">{action}</span>
                  <span className="font-mono-num font-bold text-[#35E9FF]">
                    {rebindingKey === action ? 'Press Key...' : s.keyBindings[action]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#F5F4FF]/10 flex justify-end">
            <button
              type="button"
              onClick={onResetProfile}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2E1E3E] text-[#FF73C8] border border-[#FF73C8]/40 hover:border-[#FF73C8] cursor-pointer"
            >
              Reset Local Save Data
            </button>
          </div>
        </div>
      </ModalFrame>
    );
  }

  if (activeTab === 'controls') {
    const rows: Array<[string, string, string]> = [
      ['Move / Air Steer', 'W A S D / Arrows', 'Left Analog Stick'],
      ['Camera Look', 'Click + Drag Mouse', 'Right Screen Touch Drag'],
      ['Jump / Double Jump', 'Space', 'JUMP Button'],
      ['Sprint / Hover Boost', 'Shift', 'Run Toggle'],
      ['Slide / Roll', 'Ctrl', 'Slide Button'],
      ['Hoverboard Mount', 'B', 'Board Button'],
      ['Hoverboard Air Tricks', 'W/S Flips · A/D Roll/Spin', 'Left Stick in Air'],
      ['Rift Pulse (Switches/Cubes)', 'Q', 'Pulse Button'],
      ['Gravity Shift (Walk Ceilings)', 'R', 'HUD Slot'],
      ['Phase Dash (Pink Barriers)', 'F', 'HUD Slot'],
      ['Time Bubble (Slow Platforms)', 'T', 'HUD Slot'],
      ['Rift Bridge (Spawn Platform)', 'G', 'HUD Slot'],
      ['Interact / Grab Vine', 'E', 'Act Button'],
    ];

    return (
      <ModalFrame title="Controls Guide" subtitle="Master movement, hoverboard tricks, and the 5 Rift Core powers." onClose={onClose}>
        <div className="divide-y divide-[#F5F4FF]/10">
          {rows.map(([act, key, touch]) => (
            <div key={act} className="py-2 flex items-center justify-between gap-4 text-xs sm:text-sm">
              <span className="font-semibold text-[#F5F4FF]">{act}</span>
              <div className="flex items-center gap-3 text-right">
                <span className="font-mono-num px-2 py-0.5 rounded bg-[#23254A] text-[#35E9FF]">{key}</span>
                <span className="hidden sm:inline text-[#74F5C1] w-36">{touch}</span>
              </div>
            </div>
          ))}
        </div>
      </ModalFrame>
    );
  }

  // Credits
  return (
    <ModalFrame title="Credits" subtitle="NEON WILDS: RIFTBOUND" onClose={onClose}>
      <div className="space-y-3 text-sm text-[#D6D4F5] leading-relaxed">
        <p>
          <strong className="text-[#35E9FF]">NEON WILDS: RIFTBOUND</strong> is a 3D physics parkour,
          hoverboard racing, and Rift Core exploration adventure built with Three.js, TypeScript,
          React, Tailwind CSS, and procedural Web Audio synthesis.
        </p>
        <div className="p-4 rounded-xl bg-[#202246] border border-[#F5F4FF]/12 space-y-1.5 text-xs">
          <div><strong className="text-[#74F5C1]">Worlds:</strong> Cloudbreak Isles, Prism Jungle, Chromatic City, Crystal Abyss</div>
          <div><strong className="text-[#FF73C8]">Protagonist:</strong> Nova — Rift Runner & Sky Explorer</div>
          <div><strong className="text-[#FFE36B]">Platform Layer:</strong> {platformAdapter.adapterName}</div>
        </div>
      </div>
    </ModalFrame>
  );
};
