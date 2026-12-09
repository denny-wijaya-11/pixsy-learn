'use client';

import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { ActivePresenceUser } from '@/types/database';

interface PeerDetailModalProps {
  peer: ActivePresenceUser | null;
  isOpen: boolean;
  onClose: () => void;
  onSendConnection: (targetUserId: string) => void;
}

export default function PeerDetailModal({
  peer,
  isOpen,
  onClose,
  onSendConnection,
}: PeerDetailModalProps) {
  const [hasSent, setHasSent] = useState(false);

  if (!isOpen || !peer) return null;

  const handleConnect = () => {
    onSendConnection(peer.user_id);
    setHasSent(true);
  };

  const openInstantMeet = () => {
    window.open('https://meet.google.com/new', '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-md pixel-box bg-[#1b1716] p-0 overflow-hidden">
        {/* Retro Header bar */}
        <div className="px-4 py-2.5 bg-[#251f1c] border-b-2 border-[#38302c] flex items-center justify-between">
          <span className="font-pixel text-[11px] font-bold text-amber-400">
            KARTU REKAN BELAJAR
          </span>
          <button
            onClick={onClose}
            className="px-2 py-0.5 bg-[#181414] border border-[#4a3f3a] text-stone-300 hover:text-white font-pixel text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-center space-x-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={peer.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=fallback'}
              alt={peer.full_name}
              className="w-16 h-16 bg-[#100d0d] border-2 border-[#423732] p-1 object-cover"
            />
            <div>
              <h3 className="font-pixel text-sm font-bold text-[#f5efe6]">{peer.full_name}</h3>
              <p className="text-xs text-amber-400/90 font-mono mt-0.5">{peer.major}</p>
              <span className={`inline-block font-pixel text-[8px] px-2 py-0.5 border mt-1.5 ${
                peer.status === 'studying'
                  ? 'bg-[#162f20] text-emerald-300 border-emerald-600/50'
                  : 'bg-[#3b2a1a] text-amber-300 border-amber-600/50'
              }`}>
                ● {peer.status === 'studying' ? `FOKUS ${peer.study_duration_minutes}M` : 'ISTIRAHAT'}
              </span>
            </div>
          </div>

          {/* Goal */}
          {peer.focus_goal && (
            <div className="p-3 bg-[#120f0e] border border-[#302724]">
              <p className="font-pixel text-[9px] text-stone-400 uppercase tracking-wider mb-1">
                TARGET BELAJAR:
              </p>
              <p className="text-xs text-[#e8e4df] font-mono italic">&ldquo;{peer.focus_goal}&rdquo;</p>
            </div>
          )}

          {/* Tags */}
          <div>
            <p className="font-pixel text-[9px] text-stone-400 mb-1.5">
              BIDANG MINAT:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {peer.tags?.map((tag, idx) => (
                <span
                  key={idx}
                  className="font-pixel text-[9px] px-2 py-0.5 bg-[#120f0e] text-amber-300 border border-[#38302c]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 grid grid-cols-2 gap-3">
            <button
              onClick={handleConnect}
              disabled={hasSent}
              className={`pixel-btn py-2 px-3 font-pixel text-[10px] flex items-center justify-center space-x-1.5 cursor-pointer ${
                hasSent
                  ? 'bg-[#183120] text-emerald-300 border-emerald-700/50 cursor-default'
                  : 'bg-[#2b3a24] hover:bg-[#34462c] text-emerald-300'
              }`}
            >
              {hasSent ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>TERKIRIM!</span>
                </>
              ) : (
                <>
                  <span>🤝</span>
                  <span>AJAK MUTUALAN</span>
                </>
              )}
            </button>

            <button
              onClick={openInstantMeet}
              className="pixel-btn py-2 px-3 bg-[#33221e] hover:bg-[#402b26] text-amber-300 font-pixel text-[10px] flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <span>📹</span>
              <span>BUKA GMEET</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
