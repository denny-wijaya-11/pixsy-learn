'use client';

import React from 'react';
import { StudyRoom } from '@/types/database';

interface RoomCardProps {
  room: StudyRoom;
  activeCount: number;
  onEnter: (room: StudyRoom) => void;
}

export default function RoomCard({ room, activeCount, onEnter }: RoomCardProps) {
  const isLibrary = room.category === 'Library';
  const isCafe = room.category === 'Cafe';

  const roomEmoji = isLibrary ? '📚' : isCafe ? '☕' : '💻';
  const themeAccent = isLibrary 
    ? 'border-sky-800/60 bg-[#162029]' 
    : isCafe 
    ? 'border-amber-800/60 bg-[#251a14]' 
    : 'border-emerald-800/60 bg-[#14231c]';

  return (
    <div
      onClick={() => onEnter(room)}
      className="pixel-box group p-5 bg-[#1b1716] hover:bg-[#221d1b] transition-all duration-150 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Top Header Badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl p-1 bg-[#100d0d] border border-[#38302c]">
              {roomEmoji}
            </span>
            <span className="font-pixel text-[10px] uppercase text-stone-400">
              [{room.category}]
            </span>
          </div>

          <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#120f0e] text-amber-400 border border-[#38302c]">
            {activeCount}/{room.max_capacity} ONLINE
          </span>
        </div>

        {/* Room Title */}
        <h3 className="font-pixel text-sm font-bold text-[#f5efe6] group-hover:text-amber-300 transition-colors mb-2">
          {room.name}
        </h3>

        {/* Room Description */}
        <p className="text-xs text-stone-400 font-sans leading-relaxed line-clamp-2 mb-5">
          {room.description}
        </p>
      </div>

      {/* Footer Button */}
      <div className="pt-3 border-t-2 border-[#2b2421] flex items-center justify-between">
        <span className="font-pixel text-[10px] text-amber-400 group-hover:text-amber-300 flex items-center space-x-1.5">
          <span>MASUK RUANG</span>
          <span className="group-hover:translate-x-1 transition-transform">▶</span>
        </span>
        <span className="font-pixel text-[9px] text-stone-500">
          60 FPS
        </span>
      </div>
    </div>
  );
}
