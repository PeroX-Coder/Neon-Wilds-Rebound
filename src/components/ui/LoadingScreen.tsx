import React from 'react';
import { GameLogoLockup } from './GameIcons';

interface LoadingScreenProps {
  progress: number;
  message: string;
  tip: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress, message, tip }) => {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
      style={{ backgroundColor: '#17172D' }}
    >
      {/* Animated Rift Core Emblem */}
      <div className="mb-6 flex flex-col items-center">
        <svg viewBox="0 0 120 120" className="w-24 h-24 mb-4" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="#35E9FF"
            strokeWidth="3"
            strokeDasharray="24 12"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 60 60"
              to="360 60 60"
              dur="4s"
              repeatCount="indefinite"
            />
          </circle>
          <circle
            cx="60"
            cy="60"
            r="36"
            fill="none"
            stroke="#FF73C8"
            strokeWidth="2.5"
            strokeDasharray="16 10"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="360 60 60"
              to="0 60 60"
              dur="3s"
              repeatCount="indefinite"
            />
          </circle>
          <polygon points="60,28 84,60 60,92 36,60" fill="#35E9FF" stroke="#111228" strokeWidth="2.5" />
          <polygon points="60,38 74,60 60,82 46,60" fill="#74F5C1" />
        </svg>
        <GameLogoLockup />
      </div>

      <div className="w-full max-w-md space-y-3">
        <div className="flex items-center justify-between text-xs uppercase tracking-widest text-[#A9B4DF]">
          <span>{message}</span>
          <span className="font-mono-num text-[#35E9FF] font-bold">{clamped}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#242548] overflow-hidden border border-[#35E9FF]/30">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${clamped}%`,
              backgroundColor: '#35E9FF',
            }}
          />
        </div>
        <p className="pt-3 text-center text-sm text-[#D6D4F5]">{tip}</p>
      </div>
    </div>
  );
};
