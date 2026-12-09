'use client';

import React from 'react';
import { ActivePresenceUser } from '@/types/database';

interface PeerCardProps {
  peer: ActivePresenceUser;
  isCurrentUser: boolean;
  onSelectPeer: (peer: ActivePresenceUser) => void;
}

export default function PeerCard({ peer, isCurrentUser, onSelectPeer }: PeerCardProps) {
  const isStudying = peer.status === 'studying';

  return (
    <div
      onClick={() => onSelectPeer(peer)}
      className={`pixel-box group p-4 transition-all duration-150 cursor-pointer flex flex-col justify-between ${
        isCurrentUser
          ? 'bg-[#251f1c] border-amber-600/60 shadow-[3px_3px_0px_#000]'
          : 'bg-[#1b1716] hover:bg-[#221d1b]'
      }`}
    >
      <div>
        {/* Status indicator & Desk marker */}
        <div className="flex items-center justify-between mb-3">
          <span
            className={`font-pixel text-[9px] px-2 py-0.5 border ${
              isStudying
                ? 'bg-[#162f20] text-emerald-300 border-emerald-600/40'
                : 'bg-[#3b2a1a] text-amber-300 border-amber-600/40'
            }`}
          >
            ● {isStudying ? `FOKUS ${peer.study_duration_minutes || 0}M` : 'ISTIRAHAT'}
          </span>

          {isCurrentUser && (
            <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-amber-500 text-black font-bold">
              MEJA KAMU
            </span>
          )}
        </div>

        {/* Avatar & Info */}
        <div className="flex items-center space-x-3 mb-3">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={peer.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=fallback'}
              alt={peer.full_name}
              className="w-12 h-12 bg-[#120f0e] border-2 border-[#38302c] p-0.5 object-cover"
            />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-pixel text-xs font-bold text-[#f5efe6] truncate group-hover:text-amber-300 transition-colors">
              {peer.full_name}
            </h3>
            <p className="text-[11px] text-stone-400 font-sans truncate">{peer.major || 'Mahasiswa'}</p>
          </div>
        </div>

        {/* Focus Goal Quote */}
        {peer.focus_goal && (
          <div className="mb-3 px-2.5 py-1.5 bg-[#120f0e] border border-[#2b2421] text-xs text-stone-300 font-mono italic line-clamp-2">
            &ldquo;{peer.focus_goal}&rdquo;
          </div>
        )}

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mb-2">
          {peer.tags?.slice(0, 3).map((tag, idx) => (
            <span
              key={idx}
              className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#100d0d] text-amber-300/90 border border-[#302724]"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      {/* Card Action */}
      {!isCurrentUser && (
        <div className="pt-2 border-t border-[#2b2421] flex items-center justify-between font-pixel text-[9px] text-stone-400 group-hover:text-amber-300">
          <span>KLIK UNTUK KENALAN</span>
          <span>▶</span>
        </div>
      )}
    </div>
  );
}
