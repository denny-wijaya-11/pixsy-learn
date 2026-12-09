'use client';

import React from 'react';
import { Sparkles, User, Users, Coffee, ArrowLeft } from 'lucide-react';
import { Profile } from '@/types/database';

interface NavbarProps {
  currentProfile: Profile | null;
  onOpenProfileModal: () => void;
  onOpenAIMatchModal?: () => void;
  activeRoomName?: string;
  onLeaveRoom?: () => void;
}

export default function Navbar({
  currentProfile,
  onOpenProfileModal,
  onOpenAIMatchModal,
  activeRoomName,
  onLeaveRoom,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#38302c] bg-[#181414]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div 
          className="flex items-center space-x-3 cursor-pointer select-none" 
          onClick={onLeaveRoom}
        >
          {/* Retro Pixel Logo Icon */}
          <div className="w-10 h-10 bg-[#3b2d28] border-2 border-[#5a4840] shadow-[2px_2px_0px_#0c0a09] flex items-center justify-center text-amber-400 font-pixel text-lg font-bold">
            PX
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-pixel text-base font-bold tracking-wider text-[#f5efe6]">
                PIXSY LEARN
              </span>
              <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[#2a221f] text-amber-400 border border-[#4a3c36]">
                DEVORA LABS
              </span>
            </div>
            {activeRoomName && (
              <p className="font-pixel text-[10px] text-amber-300/80 truncate max-w-[200px] sm:max-w-none flex items-center space-x-1 mt-0.5">
                <span>📍</span>
                <span>{activeRoomName}</span>
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-3">
          {onOpenAIMatchModal && (
            <button
              onClick={onOpenAIMatchModal}
              className="pixel-btn px-3 py-1.5 bg-[#2d221e] hover:bg-[#382b26] text-amber-300 font-pixel text-[11px] flex items-center space-x-1.5 cursor-pointer"
            >
              <span>⚡</span>
              <span className="hidden sm:inline">AUTO-MATCH</span>
              <span className="sm:hidden">MATCH</span>
            </button>
          )}

          {activeRoomName && onLeaveRoom && (
            <button
              onClick={onLeaveRoom}
              className="pixel-btn px-3 py-1.5 bg-[#231d1b] text-stone-300 hover:text-white font-pixel text-[10px] flex items-center space-x-1 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>LOBBY</span>
            </button>
          )}

          {/* User Profile Pill */}
          <button
            onClick={onOpenProfileModal}
            className="pixel-box-sm flex items-center space-x-2.5 px-3 py-1 bg-[#231d1b] hover:bg-[#2c2422] transition cursor-pointer"
          >
            {currentProfile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentProfile.avatar_url}
                alt={currentProfile.full_name}
                className="w-6 h-6 border border-[#52443d] bg-[#181414] p-0.5"
              />
            ) : (
              <div className="w-6 h-6 bg-[#38302c] flex items-center justify-center text-xs">
                👾
              </div>
            )}
            <span className="font-pixel text-[11px] text-[#e8e4df] max-w-[120px] truncate">
              {currentProfile?.full_name || 'PROFIL'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
