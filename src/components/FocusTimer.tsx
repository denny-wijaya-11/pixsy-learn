'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

type TimerMode = 'stopwatch' | 'pomo25' | 'pomo50' | 'demo1';

interface FocusTimerProps {
  currentGoal: string;
  seatedDeskLabel?: string | null;
  onUpdateGoal: (goal: string) => void;
  onStatusChange: (status: 'studying' | 'break' | 'idle', durationMinutes: number) => void;
  onFinishSession: (durationMinutes: number, goal: string, mode: 'stopwatch' | 'pomodoro') => void;
}

const MODE_CONFIG: Record<TimerMode, { label: string; targetSec: number | null; isPomodoro: boolean }> = {
  stopwatch: { label: 'STOPWATCH', targetSec: null, isPomodoro: false },
  pomo25: { label: 'POMO 25M', targetSec: 25 * 60, isPomodoro: true },
  pomo50: { label: 'DEEP 50M', targetSec: 50 * 60, isPomodoro: true },
  demo1: { label: 'DEMO 1M', targetSec: 60, isPomodoro: true },
};

export default function FocusTimer({
  currentGoal,
  seatedDeskLabel,
  onUpdateGoal,
  onStatusChange,
  onFinishSession,
}: FocusTimerProps) {
  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [goalInput, setGoalInput] = useState(currentGoal || 'Belajar Mandiri');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const modeInfo = MODE_CONFIG[mode];

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#10b981', '#38bdf8', '#ef4444', '#fbbf24'],
      });
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  // Auto-complete countdown when Pomodoro reaches 0
  useEffect(() => {
    if (isActive && !isBreak && modeInfo.targetSec !== null && elapsedSeconds >= modeInfo.targetSec) {
      const minutes = Math.max(1, Math.round(modeInfo.targetSec / 60));
      setIsActive(false);
      triggerConfetti();
      onFinishSession(minutes, goalInput, 'pomodoro');
      setElapsedSeconds(0);
    }
  }, [elapsedSeconds, isActive, isBreak, modeInfo.targetSec, goalInput, onFinishSession]);

  // Sync status to room presence
  useEffect(() => {
    const minutes = Math.floor(elapsedSeconds / 60);
    if (!isActive && elapsedSeconds === 0) {
      onStatusChange('idle', 0);
    } else if (isBreak) {
      onStatusChange('break', minutes);
    } else if (isActive) {
      onStatusChange('studying', minutes);
    }
  }, [isActive, isBreak, elapsedSeconds, onStatusChange]);

  const displayedSeconds =
    modeInfo.targetSec !== null ? Math.max(0, modeInfo.targetSec - elapsedSeconds) : elapsedSeconds;

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSwitchMode = (newMode: TimerMode) => {
    setIsActive(false);
    setIsBreak(false);
    setElapsedSeconds(0);
    setMode(newMode);
  };

  const handleStart = () => {
    setIsActive(true);
    setIsBreak(false);
  };

  const handlePause = () => {
    setIsActive(false);
  };

  const handleToggleBreak = () => {
    setIsBreak(!isBreak);
  };

  const handleFinish = () => {
    const minutes = Math.max(1, Math.floor(elapsedSeconds / 60));
    setIsActive(false);
    triggerConfetti();
    onFinishSession(minutes, goalInput, modeInfo.isPomodoro ? 'pomodoro' : 'stopwatch');
    setElapsedSeconds(0);
    setIsBreak(false);
  };

  return (
    <div className="pixel-box p-4 bg-[#1c1817] space-y-3">
      {/* Top Row: Preset Modes + Seated Desk Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2b2421]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-pixel text-[9px] text-stone-500 mr-1">MODE:</span>
          {(Object.keys(MODE_CONFIG) as TimerMode[]).map((key) => (
            <button
              key={key}
              onClick={() => handleSwitchMode(key)}
              className={`font-pixel text-[9px] px-2 py-1 border cursor-pointer transition ${
                mode === key
                  ? 'bg-amber-500 text-black border-amber-400 font-bold'
                  : 'bg-[#120f0e] text-stone-400 border-[#302724] hover:text-white'
              }`}
            >
              {MODE_CONFIG[key].label}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          {seatedDeskLabel ? (
            <span className="font-pixel text-[9px] px-2 py-1 bg-[#162f20] text-emerald-300 border border-emerald-600/50">
              🪑 DUDUK DI {seatedDeskLabel.toUpperCase()}
            </span>
          ) : (
            <span className="font-pixel text-[9px] px-2 py-1 bg-[#120f0e] text-stone-500 border border-[#2b2421]">
              🚶 BERJALAN (DEKATI KURSI & TEKAN E)
            </span>
          )}
        </div>
      </div>

      {/* Main Row: Goal Input + Clock + Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 space-y-1">
          <div className="flex items-center space-x-2 text-amber-400 font-pixel text-[10px] uppercase tracking-wider">
            <span>🎯</span>
            <span>TARGET BELAJAR SESI INI:</span>
          </div>
          <input
            type="text"
            value={goalInput}
            onChange={(e) => {
              setGoalInput(e.target.value);
              onUpdateGoal(e.target.value);
            }}
            placeholder="Ketik target fokus (mis. Koding Algoritma Bab 4)..."
            className="w-full bg-[#120f0e] border-2 border-[#38302c] px-3 py-1.5 text-sm text-[#f5efe6] font-mono focus:outline-none focus:border-amber-500 placeholder-stone-600"
          />
        </div>

        {/* Retro Clock Display & Tactile Controls */}
        <div className="flex items-center justify-between sm:justify-end space-x-3">
          <div className="flex items-center space-x-2.5 px-3 py-1.5 bg-[#100d0d] border-2 border-[#332b27] shadow-inner">
            <span className="font-pixel text-[10px] text-amber-500 animate-pulse">
              {isActive ? '▶' : '⏸'}
            </span>
            <span className="font-pixel text-xl sm:text-2xl font-bold tracking-widest text-[#f5efe6]">
              {formatTime(displayedSeconds)}
            </span>
            <span
              className={`font-pixel text-[9px] px-1.5 py-0.5 border ${
                isBreak
                  ? 'bg-[#3b2a1a] text-amber-300 border-amber-600/50'
                  : isActive
                  ? 'bg-[#153123] text-emerald-300 border-emerald-600/50'
                  : 'bg-[#221c1a] text-stone-400 border-[#38302c]'
              }`}
            >
              {isBreak ? 'ISTIRAHAT' : isActive ? 'FOKUS' : 'STANDBY'}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {!isActive ? (
              <button
                onClick={handleStart}
                className="pixel-btn px-3.5 py-1.5 bg-[#203a27] hover:bg-[#284931] text-emerald-300 font-pixel text-[10px] flex items-center space-x-1 cursor-pointer"
              >
                <span>▶</span>
                <span>MULAI</span>
              </button>
            ) : (
              <button
                onClick={handlePause}
                className="pixel-btn px-3 py-1.5 bg-[#3a2c1a] hover:bg-[#493720] text-amber-300 font-pixel text-[10px] flex items-center space-x-1 cursor-pointer"
              >
                <span>⏸</span>
                <span>PAUSE</span>
              </button>
            )}

            {isActive && (
              <button
                onClick={handleToggleBreak}
                className={`pixel-btn px-2.5 py-1.5 font-pixel text-[10px] cursor-pointer ${
                  isBreak
                    ? 'bg-amber-600 text-black'
                    : 'bg-[#221c1a] text-stone-300 hover:text-white'
                }`}
                title={isBreak ? 'Kembali Fokus' : 'Istirahat Sejenak'}
              >
                ☕
              </button>
            )}

            {elapsedSeconds > 0 && (
              <button
                onClick={handleFinish}
                className="pixel-btn px-3 py-1.5 bg-[#1e2e42] hover:bg-[#273c57] text-sky-300 font-pixel text-[10px] flex items-center space-x-1 cursor-pointer"
                title="Klaim EXP & Simpan Sesi"
              >
                <span>★</span>
                <span>SELESAI</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
