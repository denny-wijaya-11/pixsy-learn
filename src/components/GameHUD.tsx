'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { AmbientTrack } from '@/lib/ambientAudio';
import { Profile } from '@/types/database';
import { ArrowLeft, Volume2, VolumeX, ChevronDown, ChevronUp } from 'lucide-react';

type TimerMode = 'stopwatch' | 'pomo25' | 'pomo50' | 'demo1';

const MODE_CONFIG: Record<TimerMode, { label: string; targetSec: number | null; isPomodoro: boolean }> = {
  stopwatch: { label: 'STOPWATCH', targetSec: null, isPomodoro: false },
  pomo25: { label: 'POMO 25M', targetSec: 25 * 60, isPomodoro: true },
  pomo50: { label: 'DEEP 50M', targetSec: 50 * 60, isPomodoro: true },
  demo1: { label: 'DEMO 1M', targetSec: 60, isPomodoro: true },
};

interface GameHUDProps {
  currentProfile: Profile;
  activeRoomName: string;
  seatedDeskLabel: string | null;
  level: number;
  currentExp: number;
  maxExp: number;
  totalFocusMinutes: number;
  unlockedBadgeCount: number;
  totalBadgeCount: number;
  onlineCount: number;
  ambientTrack: AmbientTrack;
  audioVolume: number;
  currentGoal: string;
  onUpdateGoal: (goal: string) => void;
  onStatusChange: (status: 'studying' | 'break' | 'idle', durationMinutes: number) => void;
  onFinishSession: (durationMinutes: number, goal: string, mode: 'stopwatch' | 'pomodoro') => void;
  onChangeAmbientTrack: (track: AmbientTrack) => void;
  onChangeAudioVolume: (vol: number) => void;
  onSendChatBubble: (text: string) => void;
  onTriggerEmote: (emote: string) => void;
  onOpenAutoMatch: () => void;
  onOpenAchievements: () => void;
  onOpenPeersDrawer: () => void;
  onOpenProfileModal: () => void;
  onLeaveRoom: () => void;
}

const EMOTES = [
  { key: '1', label: '👋', text: '👋 Halo semua!' },
  { key: '2', label: '☕', text: '☕ Ngopi dulu!' },
  { key: '3', label: '🔥', text: '🔥 Gas fokus!' },
  { key: '4', label: '💡', text: '💡 Aha! Ketemu!' },
];

const TRACKS: { id: AmbientTrack; label: string }[] = [
  { id: 'off', label: '🔇 OFF' },
  { id: 'rain', label: '🌧️ HUJAN' },
  { id: 'lofi', label: '🎵 LOFI' },
  { id: 'cafe', label: '☕ KAFE' },
];

export default function GameHUD({
  currentProfile,
  activeRoomName,
  seatedDeskLabel,
  level,
  currentExp,
  maxExp,
  totalFocusMinutes,
  unlockedBadgeCount,
  totalBadgeCount,
  onlineCount,
  ambientTrack,
  audioVolume,
  currentGoal,
  onUpdateGoal,
  onStatusChange,
  onFinishSession,
  onChangeAmbientTrack,
  onChangeAudioVolume,
  onSendChatBubble,
  onTriggerEmote,
  onOpenAutoMatch,
  onOpenAchievements,
  onOpenPeersDrawer,
  onOpenProfileModal,
  onLeaveRoom,
}: GameHUDProps) {
  const [chatText, setChatText] = useState('');
  const [isTimerExpanded, setIsTimerExpanded] = useState(false);

  // Embedded Focus Timer state for sleek fullscreen HUD
  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [goalInput, setGoalInput] = useState(currentGoal || 'Fokus Belajar Mandiri');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const modeInfo = MODE_CONFIG[mode];
  const expPercentage = Math.min(100, Math.round((currentExp / maxExp) * 100));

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
      timerRef.current = setInterval(() => setElapsedSeconds((prev) => prev + 1), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  useEffect(() => {
    if (isActive && !isBreak && modeInfo.targetSec !== null && elapsedSeconds >= modeInfo.targetSec) {
      const minutes = Math.max(1, Math.round(modeInfo.targetSec / 60));
      setIsActive(false);
      triggerConfetti();
      onFinishSession(minutes, goalInput, 'pomodoro');
      setElapsedSeconds(0);
    }
  }, [elapsedSeconds, isActive, isBreak, modeInfo.targetSec, goalInput, onFinishSession]);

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

  const handleFinish = () => {
    const minutes = Math.max(1, Math.floor(elapsedSeconds / 60));
    setIsActive(false);
    triggerConfetti();
    onFinishSession(minutes, goalInput, modeInfo.isPomodoro ? 'pomodoro' : 'stopwatch');
    setElapsedSeconds(0);
    setIsBreak(false);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChatBubble(trimmed);
    setChatText('');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 p-3 sm:p-4 flex flex-col justify-between">
      {/* ==================== TOP FLOATING BAR ==================== */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        {/* TOP-LEFT: Lobby Back + Room Badge + Level/EXP + Trophy */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            onClick={onLeaveRoom}
            className="pixel-btn px-3 py-2 bg-[#1c1817]/95 hover:bg-[#2a221f] text-stone-200 font-pixel text-[11px] flex items-center space-x-1.5 cursor-pointer"
            title="Kembali ke Lobby"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
            <span>LOBBY</span>
          </button>

          <div className="pixel-box-sm px-3 py-1.5 bg-[#181414]/92 backdrop-blur-xs flex items-center space-x-2.5">
            <div className="px-2 py-0.5 bg-amber-500 text-black font-pixel text-xs font-bold border border-amber-600 shadow-[1px_1px_0px_#000]">
              LV.{String(level).padStart(2, '0')}
            </div>
            <div className="space-y-1 min-w-[110px]">
              <div className="flex items-center justify-between font-pixel text-[9px] text-stone-300">
                <span className="text-amber-400 truncate max-w-[110px]">{activeRoomName}</span>
                <span className="font-mono text-stone-400 ml-2">
                  {currentExp}/{maxExp}
                </span>
              </div>
              <div className="w-full h-2 bg-[#0e0c0c] border border-[#3b322e] p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 transition-all duration-300"
                  style={{ width: `${expPercentage}%` }}
                />
              </div>
            </div>
          </div>

          <button
            onClick={onOpenAchievements}
            className="pixel-btn px-3 py-2 bg-[#1c1817]/95 hover:bg-[#2a221f] text-amber-300 font-pixel text-[11px] flex items-center space-x-1.5 cursor-pointer"
            title="Lencana & Riwayat Belajar"
          >
            <span>🏆</span>
            <span>
              {unlockedBadgeCount}/{totalBadgeCount}
            </span>
          </button>
        </div>

        {/* TOP-CENTER: Compact Floating Focus Timer & Pomodoro Pill */}
        <div className="pointer-events-auto flex flex-col items-center">
          <div className="pixel-box-sm bg-[#181414]/95 px-3 py-1.5 flex items-center space-x-2.5">
            <span className="font-pixel text-xs text-amber-400">
              {isActive ? '▶' : '⏱'}
            </span>
            <span className="font-pixel text-lg font-bold tracking-widest text-[#f5efe6]">
              {formatTime(displayedSeconds)}
            </span>

            {!isActive ? (
              <button
                onClick={() => {
                  setIsActive(true);
                  setIsBreak(false);
                }}
                className="pixel-btn px-2.5 py-1 bg-[#203a27] hover:bg-[#284931] text-emerald-300 font-pixel text-[10px] cursor-pointer"
              >
                MULAI
              </button>
            ) : (
              <button
                onClick={() => setIsActive(false)}
                className="pixel-btn px-2.5 py-1 bg-[#3a2c1a] hover:bg-[#493720] text-amber-300 font-pixel text-[10px] cursor-pointer"
              >
                PAUSE
              </button>
            )}

            {isActive && (
              <button
                onClick={() => setIsBreak(!isBreak)}
                className={`pixel-btn px-2 py-1 font-pixel text-[10px] cursor-pointer ${
                  isBreak ? 'bg-amber-500 text-black' : 'bg-[#251f1c] text-stone-300'
                }`}
                title={isBreak ? 'Kembali Fokus' : 'Istirahat'}
              >
                ☕
              </button>
            )}

            {elapsedSeconds > 0 && (
              <button
                onClick={handleFinish}
                className="pixel-btn px-2.5 py-1 bg-[#1e2e42] hover:bg-[#273c57] text-sky-300 font-pixel text-[10px] cursor-pointer"
              >
                ★ SELESAI
              </button>
            )}

            <button
              onClick={() => setIsTimerExpanded(!isTimerExpanded)}
              className="p-1 text-stone-400 hover:text-amber-300 cursor-pointer"
              title="Atur Target Fokus & Mode Pomodoro"
            >
              {isTimerExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {/* Expandable Goal & Pomodoro Preset Drawer */}
          {isTimerExpanded && (
            <div className="mt-1.5 pixel-box bg-[#181414]/98 p-3 w-[320px] sm:w-[370px] space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(MODE_CONFIG) as TimerMode[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => handleSwitchMode(key)}
                    className={`font-pixel text-[9px] px-2 py-1 border cursor-pointer ${
                      mode === key
                        ? 'bg-amber-500 text-black border-amber-400 font-bold'
                        : 'bg-[#120f0e] text-stone-400 border-[#302724] hover:text-white'
                    }`}
                  >
                    {MODE_CONFIG[key].label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value);
                  onUpdateGoal(e.target.value);
                }}
                placeholder="Target fokus belajarmu..."
                className="w-full bg-[#100d0d] border border-[#38302c] px-2.5 py-1.5 text-xs font-mono text-[#f5efe6] focus:outline-none focus:border-amber-500"
              />
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Ambient Audio + Volume + Peers Drawer + Auto-Match + Profile */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Audio Widget */}
          <div className="pixel-box-sm bg-[#181414]/95 px-2 py-1 flex items-center space-x-1.5">
            {ambientTrack === 'off' ? (
              <VolumeX className="w-3.5 h-3.5 text-stone-500" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            )}
            <div className="flex items-center space-x-0.5">
              {TRACKS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onChangeAmbientTrack(t.id)}
                  className={`font-pixel text-[9px] px-2 py-1 cursor-pointer transition ${
                    ambientTrack === t.id
                      ? 'bg-amber-500 text-black font-bold'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {ambientTrack !== 'off' && (
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(e) => onChangeAudioVolume(parseFloat(e.target.value))}
                className="w-14 accent-amber-500 cursor-pointer"
                title="Volume Ambient"
              />
            )}
          </div>

          <button
            onClick={onOpenPeersDrawer}
            className="pixel-btn px-3 py-2 bg-[#1c1817]/95 hover:bg-[#2a221f] text-stone-200 font-pixel text-[10px] flex items-center space-x-1.5 cursor-pointer"
            title="Daftar Mahasiswa & Filter Minat"
          >
            <span>👥</span>
            <span>{onlineCount} MEJA</span>
          </button>

          <button
            onClick={onOpenAutoMatch}
            className="pixel-btn px-3 py-2 bg-[#2d221e]/95 hover:bg-[#382b26] text-amber-300 font-pixel text-[10px] flex items-center space-x-1 cursor-pointer"
          >
            <span>⚡</span>
            <span className="hidden xl:inline">AUTO-MATCH</span>
          </button>

          <button
            onClick={onOpenProfileModal}
            className="pixel-box-sm p-1 bg-[#231d1b]/95 hover:bg-[#302724] cursor-pointer"
            title={`Profil: ${currentProfile.full_name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentProfile.avatar_url}
              alt={currentProfile.full_name}
              className="w-7 h-7 bg-[#141110] border border-[#4a3f3a]"
            />
          </button>
        </div>
      </div>

      {/* ==================== BOTTOM FLOATING BAR ==================== */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* BOTTOM-LEFT: Larger Emotes + Super Readable Chat Bubble Bar */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1.5 pixel-box-sm bg-[#181414]/95 p-1.5">
            {EMOTES.map((em) => (
              <button
                key={em.key}
                onClick={() => onTriggerEmote(em.text)}
                className="px-2.5 py-1.5 bg-[#251f1c] hover:bg-[#362c27] border border-[#423732] text-sm cursor-pointer transition active:translate-y-0.5"
                title={`Tekan [${em.key}] untuk ${em.text}`}
              >
                {em.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleChatSubmit} className="flex items-center pixel-box-sm bg-[#181414]/95">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              maxLength={45}
              placeholder="Ketik chat bubble di atas kepalamu..."
              className="w-56 sm:w-72 bg-transparent px-3.5 py-2 text-sm font-mono text-stone-100 placeholder-stone-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#2d221e] hover:bg-[#3d2e28] text-amber-300 font-pixel text-[11px] border-l-2 border-[#38302c] cursor-pointer"
            >
              KIRIM
            </button>
          </form>
        </div>

        {/* BOTTOM-RIGHT: Seated Indicator + Controls Legend + Total Focus */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {seatedDeskLabel && (
            <div className="pixel-box-sm px-3 py-2 bg-[#162f20]/95 border-emerald-600/60 font-pixel text-[10px] text-emerald-300">
              🪑 {seatedDeskLabel.toUpperCase()}
            </div>
          )}
          <div className="hidden md:block pixel-box-sm px-3 py-2 bg-[#181414]/95 text-[10px] font-pixel text-stone-300">
            <strong className="text-white">WASD</strong> JALAN •{' '}
            <strong className="text-amber-400">E</strong> DUDUK •{' '}
            <strong className="text-emerald-400">1-4</strong> EMOTE
          </div>
          <div className="pixel-box-sm px-3 py-2 bg-[#181414]/95 font-pixel text-[10px] text-stone-300">
            FOKUS: <strong className="text-amber-400">{totalFocusMinutes}M</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
