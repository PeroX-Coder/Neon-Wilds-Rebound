import React, { useRef, useState } from 'react';
import { AbilityId } from '../../game/types';
import { MobileInputState } from '../../game/GameEngine';

interface MobileControlsProps {
  onMoveInput: (input: Partial<MobileInputState>) => void;
  onCameraLook: (dx: number, dy: number) => void;
  onJumpDown: () => void;
  onJumpUp: () => void;
  onSlide: () => void;
  onInteract: () => void;
  onToggleHoverboard: () => void;
  onAbility: (id: AbilityId) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  onMoveInput,
  onCameraLook,
  onJumpDown,
  onJumpUp,
  onSlide,
  onInteract,
  onToggleHoverboard,
  onAbility,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyTouchId = useRef<number | null>(null);
  const lookTouchId = useRef<number | null>(null);
  const lookLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintOn, setSprintOn] = useState(false);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onMoveInput({ moveX: dx / maxR, moveY: dy / maxR });
  };

  const resetJoystick = () => {
    joyTouchId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveInput({ moveX: 0, moveY: 0 });
  };

  return (
    <div className="fixed inset-0 z-15 pointer-events-none">
      {/* Right-half invisible touch-look area */}
      <div
        className="pointer-events-auto absolute top-14 right-0 w-1/2 bottom-28 touch-none"
        onTouchStart={(e) => {
          if (lookTouchId.current !== null) return;
          const t = e.changedTouches[0];
          if (!t) return;
          lookTouchId.current = t.identifier;
          lookLastPos.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === lookTouchId.current) {
              const dx = t.clientX - lookLastPos.current.x;
              const dy = t.clientY - lookLastPos.current.y;
              lookLastPos.current = { x: t.clientX, y: t.clientY };
              onCameraLook(dx * 1.4, dy * 1.1);
            }
          }
        }}
        onTouchEnd={(e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === lookTouchId.current) {
              lookTouchId.current = null;
            }
          }
        }}
        onTouchCancel={() => {
          lookTouchId.current = null;
        }}
      />

      {/* Left Virtual Analog Joystick */}
      <div
        ref={joyRef}
        className="pointer-events-auto absolute bottom-20 left-5 w-28 h-28 rounded-full bg-[#17172D]/65 border-2 border-[#35E9FF]/50 flex items-center justify-center touch-none"
        onTouchStart={(e) => {
          e.preventDefault();
          const t = e.changedTouches[0];
          if (!t) return;
          joyTouchId.current = t.identifier;
          updateJoystick(t.clientX, t.clientY);
        }}
        onTouchMove={(e) => {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === joyTouchId.current) {
              updateJoystick(t.clientX, t.clientY);
            }
          }
        }}
        onTouchEnd={(e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === joyTouchId.current) {
              resetJoystick();
            }
          }
        }}
        onTouchCancel={resetJoystick}
      >
        <div
          className="w-12 h-12 rounded-full bg-[#35E9FF]/85 border-2 border-[#F5F4FF]"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Cluster */}
      <div className="pointer-events-auto absolute bottom-20 right-4 flex flex-col items-end gap-2 touch-none">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              onAbility('pulse');
            }}
            onClick={() => onAbility('pulse')}
            className="w-12 h-12 rounded-full bg-[#17172D]/80 border-2 border-[#35E9FF] text-xs font-bold text-[#35E9FF]"
          >
            Pulse
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              onInteract();
            }}
            onClick={onInteract}
            className="w-12 h-12 rounded-full bg-[#17172D]/80 border-2 border-[#74F5C1] text-xs font-bold text-[#74F5C1]"
          >
            Act
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              const next = !sprintOn;
              setSprintOn(next);
              onMoveInput({ sprint: next });
            }}
            onClick={() => {
              const next = !sprintOn;
              setSprintOn(next);
              onMoveInput({ sprint: next });
            }}
            className="w-12 h-12 rounded-full border-2 text-xs font-bold"
            style={{
              backgroundColor: sprintOn ? 'rgba(255, 227, 107, 0.35)' : 'rgba(23, 23, 45, 0.8)',
              borderColor: '#FFE36B',
              color: '#FFE36B',
            }}
          >
            Run
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              onToggleHoverboard();
            }}
            onClick={onToggleHoverboard}
            className="w-13 h-13 rounded-full bg-[#17172D]/82 border-2 border-[#FFAA45] text-xs font-bold text-[#FFAA45]"
          >
            Board
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              onSlide();
            }}
            onClick={onSlide}
            className="w-13 h-13 rounded-full bg-[#17172D]/82 border-2 border-[#FF73C8] text-xs font-bold text-[#FF73C8]"
          >
            Slide
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.preventDefault();
              onJumpDown();
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              onJumpUp();
            }}
            onTouchCancel={onJumpUp}
            onMouseDown={onJumpDown}
            onMouseUp={onJumpUp}
            className="w-16 h-16 rounded-full bg-[#35E9FF]/85 border-2 border-[#F5F4FF] text-sm font-display font-bold text-[#17172D] shadow-lg"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
};
