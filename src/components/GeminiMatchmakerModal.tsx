'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ActivePresenceUser, Profile } from '@/types/database';

interface GeminiMatchmakerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Profile;
  peers: ActivePresenceUser[];
  currentGoal: string;
  onSelectPeer: (peer: ActivePresenceUser) => void;
}

interface MatchRecommendation {
  user_id: string;
  match_score: number;
  synergy_reason: string;
  suggested_topic: string;
}

export default function GeminiMatchmakerModal({
  isOpen,
  onClose,
  currentUser,
  peers,
  currentGoal,
  onSelectPeer,
}: GeminiMatchmakerModalProps) {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<MatchRecommendation[]>([]);

  useEffect(() => {
    if (isOpen && peers.length > 0) {
      fetchRecommendations();
    }
  }, [isOpen]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userProfile: currentUser,
          peers: peers.filter((p) => p.user_id !== currentUser.id),
          currentGoal,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
      }
    } catch (err) {
      console.error('Error fetching recommendations', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-xl pixel-box bg-[#1b1716] p-0 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Retro Terminal Header */}
        <div className="px-4 py-3 bg-[#251f1c] border-b-2 border-[#38302c] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-amber-400 font-pixel text-xs">⚡</span>
            <span className="font-pixel text-[11px] font-bold text-amber-400">
              AUTO-MATCH ENGINE (WEIGHTED QUERY)
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-2 py-0.5 bg-[#181414] border border-[#4a3f3a] text-stone-300 hover:text-white font-pixel text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-3">
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center space-y-3 text-stone-400">
              <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
              <p className="font-pixel text-[10px] text-stone-400">
                MENGHITUNG PEMBOBOTAN KECOCOKAN REKAN...
              </p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="py-10 text-center text-stone-400">
              <p className="font-pixel text-xs">BELUM ADA REKAN DI RUANGAN INI</p>
              <p className="text-xs text-stone-500 mt-1 font-sans">Ajak teman sekelas masuk ke ruangan yang sama!</p>
            </div>
          ) : (
            recommendations.map((rec) => {
              const peer = peers.find((p) => p.user_id === rec.user_id);
              if (!peer) return null;

              return (
                <div
                  key={rec.user_id}
                  className="p-3.5 bg-[#141110] border-2 border-[#302724] hover:border-amber-600/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start space-x-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={peer.avatar_url || 'https://api.dicebear.com/7.x/bottts/svg?seed=fallback'}
                      alt={peer.full_name}
                      className="w-12 h-12 bg-[#0e0c0c] border border-[#3b322e] p-0.5 flex-shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-pixel text-xs font-bold text-stone-100">{peer.full_name}</span>
                        <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#1a2e1d] text-emerald-300 border border-emerald-700/50">
                          {rec.match_score}% MATCH
                        </span>
                      </div>
                      <p className="text-xs text-stone-300 font-sans">{rec.synergy_reason}</p>
                      <div className="text-[11px] text-amber-300/90 font-mono">
                        💡 Topik: {rec.suggested_topic}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectPeer(peer);
                      onClose();
                    }}
                    className="flex-shrink-0 pixel-btn px-3 py-1.5 bg-[#251f1c] hover:bg-[#302724] text-amber-300 font-pixel text-[9px] cursor-pointer"
                  >
                    KENALAN ▶
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
