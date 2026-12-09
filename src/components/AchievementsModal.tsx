'use client';

import React, { useState } from 'react';
import { Achievement, StudyLogEntry } from '@/types/database';

export const ACHIEVEMENTS_CATALOG: Achievement[] = [
  {
    code: 'FIRST_SIT',
    title: 'Kursi Pertama',
    description: 'Duduk di salah satu meja belajar di kanvas 2D menggunakan tombol [E].',
    icon: '🪑',
    exp_reward: 25,
  },
  {
    code: 'FIRST_SESSION',
    title: 'Langkah Pertama',
    description: 'Menyelesaikan sesi fokus belajar pertamamu dan klaim EXP.',
    icon: '⭐',
    exp_reward: 50,
  },
  {
    code: 'POMODORO_MASTER',
    title: 'Pejuang Pomodoro',
    description: 'Menyelesaikan sesi belajar menggunakan mode Pomodoro.',
    icon: '🍅',
    exp_reward: 60,
  },
  {
    code: 'ROOM_EXPLORER',
    title: 'Penjelajah Kampus',
    description: 'Mengunjungi minimal 2 ruang kampus virtual berbeda.',
    icon: '🗺️',
    exp_reward: 40,
  },
  {
    code: 'SOCIAL_SPARK',
    title: 'Sapa Tetangga',
    description: 'Mengirim emote/chat di ruang belajar atau ajakan mutualan.',
    icon: '👋',
    exp_reward: 35,
  },
  {
    code: 'DEEP_FOCUS_60',
    title: 'Fokus Tingkat Dewa',
    description: 'Mencapai akumulasi total 60 menit waktu fokus belajar.',
    icon: '🔥',
    exp_reward: 100,
  },
];

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedCodes: string[];
  studyLogs: StudyLogEntry[];
  level: number;
  currentExp: number;
  maxExp: number;
  totalFocusMinutes: number;
}

export default function AchievementsModal({
  isOpen,
  onClose,
  unlockedCodes,
  studyLogs,
  level,
  currentExp,
  maxExp,
  totalFocusMinutes,
}: AchievementsModalProps) {
  const [tab, setTab] = useState<'badges' | 'logs'>('badges');

  if (!isOpen) return null;

  const unlockedCount = unlockedCodes.length;
  const totalCount = ACHIEVEMENTS_CATALOG.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl pixel-box bg-[#1b1716] overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#251f1c] border-b-2 border-[#38302c] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span>🏆</span>
            <span className="font-pixel text-xs font-bold text-amber-400">
              PROGRES GAMIFIKASI & LENCANA
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-2 py-0.5 bg-[#181414] border border-[#4a3f3a] text-stone-300 hover:text-white font-pixel text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Summary Stats Strip */}
        <div className="grid grid-cols-3 gap-2 p-4 bg-[#141110] border-b-2 border-[#2b2421]">
          <div className="p-2.5 bg-[#1b1716] border border-[#302724] text-center">
            <p className="font-pixel text-[9px] text-stone-400">LEVEL SAAT INI</p>
            <p className="font-pixel text-lg text-amber-400 mt-0.5">LV.{String(level).padStart(2, '0')}</p>
            <p className="font-mono text-[10px] text-stone-500">{currentExp}/{maxExp} EXP</p>
          </div>
          <div className="p-2.5 bg-[#1b1716] border border-[#302724] text-center">
            <p className="font-pixel text-[9px] text-stone-400">LENCANA TERBUKA</p>
            <p className="font-pixel text-lg text-emerald-400 mt-0.5">
              {unlockedCount}/{totalCount}
            </p>
            <p className="font-mono text-[10px] text-stone-500">
              {Math.round((unlockedCount / totalCount) * 100)}% Selesai
            </p>
          </div>
          <div className="p-2.5 bg-[#1b1716] border border-[#302724] text-center">
            <p className="font-pixel text-[9px] text-stone-400">TOTAL FOKUS</p>
            <p className="font-pixel text-lg text-sky-400 mt-0.5">{totalFocusMinutes}M</p>
            <p className="font-mono text-[10px] text-stone-500">{studyLogs.length} Sesi Tercatat</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b-2 border-[#2b2421] bg-[#181414] px-4 pt-2 space-x-2">
          <button
            onClick={() => setTab('badges')}
            className={`px-3 py-1.5 font-pixel text-[10px] cursor-pointer border-t-2 border-x-2 ${
              tab === 'badges'
                ? 'bg-[#1b1716] border-[#38302c] text-amber-400 -mb-[2px]'
                : 'bg-[#120f0e] border-transparent text-stone-500 hover:text-stone-300'
            }`}
          >
            🏅 LENCANA ({unlockedCount}/{totalCount})
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`px-3 py-1.5 font-pixel text-[10px] cursor-pointer border-t-2 border-x-2 ${
              tab === 'logs'
                ? 'bg-[#1b1716] border-[#38302c] text-amber-400 -mb-[2px]'
                : 'bg-[#120f0e] border-transparent text-stone-500 hover:text-stone-300'
            }`}
          >
            📓 RIWAYAT SESI ({studyLogs.length})
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
          {tab === 'badges' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const isUnlocked = unlockedCodes.includes(ach.code);
                return (
                  <div
                    key={ach.code}
                    className={`p-3 border-2 transition ${
                      isUnlocked
                        ? 'bg-[#1f291e] border-emerald-700/60 shadow-[2px_2px_0px_#0a0808]'
                        : 'bg-[#141110] border-[#2b2421] opacity-65'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div
                        className={`w-10 h-10 flex items-center justify-center text-xl border ${
                          isUnlocked
                            ? 'bg-[#142014] border-emerald-600/50'
                            : 'bg-[#0e0c0c] border-[#302724] grayscale'
                        }`}
                      >
                        {ach.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="font-pixel text-[11px] text-[#f5efe6] truncate">
                            {ach.title}
                          </h4>
                          <span
                            className={`font-pixel text-[8px] px-1.5 py-0.5 border ${
                              isUnlocked
                                ? 'bg-emerald-900/60 text-emerald-300 border-emerald-600/50'
                                : 'bg-[#1c1817] text-amber-400/80 border-[#38302c]'
                            }`}
                          >
                            {isUnlocked ? '✓ OPEN' : `+${ach.exp_reward} EXP`}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 mt-1 leading-snug font-sans">
                          {ach.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : studyLogs.length === 0 ? (
            <div className="py-10 text-center text-stone-500">
              <p className="font-pixel text-xs">BELUM ADA RIWAYAT SESI BELAJAR</p>
              <p className="text-xs font-sans mt-1">
                Mulai Focus Timer lalu klik &ldquo;SELESAI&rdquo; untuk mencatat sesi belajarmu!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {studyLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-[#141110] border border-[#302724] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-pixel text-[10px] text-amber-400">
                        {log.mode === 'pomodoro' ? '🍅 POMODORO' : '⏱️ STOPWATCH'}
                      </span>
                      <span className="text-[10px] text-stone-500 font-mono">• {log.room_name}</span>
                    </div>
                    <p className="text-xs text-[#f5efe6] font-mono truncate mt-0.5">
                      &ldquo;{log.focus_goal}&rdquo;
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-pixel text-[10px] text-emerald-400">+{log.exp_earned} EXP</p>
                    <p className="font-mono text-[10px] text-stone-400">{log.duration_minutes} menit</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
