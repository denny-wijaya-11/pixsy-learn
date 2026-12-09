'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import RoomCard from '@/components/RoomCard';
import PeerCard from '@/components/PeerCard';
import ProfileModal from '@/components/ProfileModal';
import PeerDetailModal from '@/components/PeerDetailModal';
import GeminiMatchmakerModal from '@/components/GeminiMatchmakerModal';
import GameHUD from '@/components/GameHUD';
import AchievementsModal, { ACHIEVEMENTS_CATALOG } from '@/components/AchievementsModal';
import { SeatChangeEvent } from '@/components/PhaserCanvas';
import { Profile, StudyRoom, ActivePresenceUser, StudyLogEntry } from '@/types/database';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { ambientAudio, AmbientTrack } from '@/lib/ambientAudio';
import { Search, CheckCircle2, X } from 'lucide-react';

// Dynamic import Phaser 3 without SSR
const PhaserCanvas = dynamic(() => import('@/components/PhaserCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#14100f] flex items-center justify-center font-pixel text-sm text-amber-400">
      MEMUAT DUNIA 2D PIXSY...
    </div>
  ),
});

const INITIAL_ROOMS: StudyRoom[] = [
  {
    id: 'room-1',
    name: 'Perpustakaan Pusat ITB',
    description: 'Suasana tenang berlantai kayu hangat, rak buku tinggi, dan jendela hujan untuk fokus riset.',
    category: 'Library',
    max_capacity: 30,
    bg_gradient: '',
    created_at: '2026-11-03T00:00:00.000Z',
  },
  {
    id: 'room-2',
    name: 'Kafe Ganesha Lofi',
    description: 'Aroma espresso hangat, bar kopi, dan alunan lofi untuk diskusi santai seputar proyek.',
    category: 'Cafe',
    max_capacity: 25,
    bg_gradient: '',
    created_at: '2026-11-03T00:00:00.000Z',
  },
  {
    id: 'room-3',
    name: 'Lab Koding & AI Hub',
    description: 'Studio coworking dengan server AI dan suasana produktif khusus ngoding software & data.',
    category: 'Silent Room',
    max_capacity: 30,
    bg_gradient: '',
    created_at: '2026-11-03T00:00:00.000Z',
  },
];

const MOCK_PEERS: Record<string, ActivePresenceUser[]> = {
  'room-1': [
    {
      user_id: 'peer-1',
      full_name: 'Alya Maharani',
      avatar_url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=alya',
      major: 'Farmasi',
      tags: ['Research & Thesis', 'Data Analysis', 'Biokimia'],
      focus_goal: 'Review 3 Paper Uji Senyawa',
      study_duration_minutes: 42,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
    {
      user_id: 'peer-2',
      full_name: 'Farhan Azhar',
      avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=farhan',
      major: 'Teknik Informatika',
      tags: ['Data Science', 'Machine Learning', 'Python'],
      focus_goal: 'Eksperimen Model Hyperparameter Tuning',
      study_duration_minutes: 25,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
    {
      user_id: 'peer-3',
      full_name: 'Jessica Tan',
      avatar_url: 'https://api.dicebear.com/7.x/notionists/svg?seed=jessica',
      major: 'DKV',
      tags: ['UI/UX Design', 'Figma', 'Product Management'],
      focus_goal: 'Wireframing Design System Hackathon',
      study_duration_minutes: 15,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'break',
    },
  ],
  'room-2': [
    {
      user_id: 'peer-4',
      full_name: 'Dimas Nugraha',
      avatar_url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=dimas',
      major: 'Teknik Industri',
      tags: ['Product Management', 'Data Science', 'Agile'],
      focus_goal: 'Bedah Business Model Canvas & Market Research',
      study_duration_minutes: 30,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
    {
      user_id: 'peer-5',
      full_name: 'Nadira Putri',
      avatar_url: 'https://api.dicebear.com/7.x/micah/svg?seed=nadira',
      major: 'STI',
      tags: ['Software Engineering', 'UI/UX Design', 'Web Dev'],
      focus_goal: 'Slicing Frontend Tailwind CSS',
      study_duration_minutes: 55,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
  ],
  'room-3': [
    {
      user_id: 'peer-6',
      full_name: 'Rian Pratama',
      avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=rian',
      major: 'Teknik Informatika',
      tags: ['Artificial Intelligence', 'Machine Learning', 'Python'],
      focus_goal: 'Implementasi Algoritma RAG dengan Gemini API',
      study_duration_minutes: 68,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
    {
      user_id: 'peer-7',
      full_name: 'Siti Sarah',
      avatar_url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=sarah',
      major: 'Matematika',
      tags: ['Kalkulus & Matdis', 'Data Science', 'Statistika'],
      focus_goal: 'Latihan Soal Probabilitas & Statistika',
      study_duration_minutes: 20,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: 'studying',
    },
  ],
};

export default function Home() {
  const [currentProfile, setCurrentProfile] = useState<Profile>({
    id: 'user-me-1',
    full_name: 'Denny Jovan',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=denny-itb',
    major: 'Teknik Informatika',
    university: 'Institut Teknologi Bandung',
    tags: ['Software Engineering', 'Data Science', 'AI Engineer'],
    bio: 'Leader Devora Labs • Mengembangkan Pixsy Learn untuk STACK 2026.',
    created_at: '2026-11-03T00:00:00.000Z',
  });

  // Gamification
  const [userLevel, setUserLevel] = useState(2);
  const [currentExp, setCurrentExp] = useState(65);
  const [maxExp] = useState(100);
  const [totalFocusMinutes, setTotalFocusMinutes] = useState(48);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLogEntry[]>([]);
  const [, setVisitedRoomIds] = useState<string[]>([]);

  // Rooms & Navigation
  const [rooms, setRooms] = useState<StudyRoom[]>(INITIAL_ROOMS);
  const [activeRoom, setActiveRoom] = useState<StudyRoom | null>(null);
  const [seatedDesk, setSeatedDesk] = useState<string | null>(null);
  const [roomPeers, setRoomPeers] = useState<ActivePresenceUser[]>([]);

  // Focus & Status
  const [currentGoal, setCurrentGoal] = useState('Fokus Sesi Belajar Mandiri');
  const [userStatus, setUserStatus] = useState<'studying' | 'break' | 'idle'>('idle');
  const [userStudyMinutes, setUserStudyMinutes] = useState(0);

  // Audio & Signals
  const [ambientTrack, setAmbientTrack] = useState<AmbientTrack>('off');
  const [audioVolume, setAudioVolume] = useState(0.65);
  const [chatSignal, setChatSignal] = useState<{ id: number; text: string } | null>(null);
  const [emoteSignal, setEmoteSignal] = useState<{ id: number; emote: string } | null>(null);

  // Filters & Drawers
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [isPeersDrawerOpen, setIsPeersDrawerOpen] = useState(false);

  // Modals & Notifications
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAIMatchModalOpen, setIsAIMatchModalOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [selectedPeerForDetail, setSelectedPeerForDetail] = useState<ActivePresenceUser | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [achievementBanner, setAchievementBanner] = useState<{ icon: string; title: string; exp: number } | null>(
    null
  );

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3800);
  }, []);

  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem('pixsy_user_profile');
      if (savedProfile) setCurrentProfile(JSON.parse(savedProfile));

      const savedProgress = localStorage.getItem('pixsy_user_progress');
      if (savedProgress) {
        const parsed = JSON.parse(savedProgress);
        if (typeof parsed.level === 'number') setUserLevel(parsed.level);
        if (typeof parsed.exp === 'number') setCurrentExp(parsed.exp);
        if (typeof parsed.minutes === 'number') setTotalFocusMinutes(parsed.minutes);
        if (Array.isArray(parsed.badges)) setUnlockedBadges(parsed.badges);
        if (Array.isArray(parsed.logs)) setStudyLogs(parsed.logs);
      }
    } catch (e) {
      console.error(e);
    }

    return () => {
      ambientAudio.stopTrack();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        'pixsy_user_progress',
        JSON.stringify({
          level: userLevel,
          exp: currentExp,
          minutes: totalFocusMinutes,
          badges: unlockedBadges,
          logs: studyLogs,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [userLevel, currentExp, totalFocusMinutes, unlockedBadges, studyLogs]);

  useEffect(() => {
    async function loadRooms() {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('study_rooms').select('*');
        if (data && data.length > 0) setRooms(data as StudyRoom[]);
      }
    }
    loadRooms();
  }, []);

  const grantExp = useCallback(
    (amount: number) => {
      setCurrentExp((prevExp) => {
        const total = prevExp + amount;
        if (total >= maxExp) {
          const levelsGained = Math.floor(total / maxExp);
          setUserLevel((lvl) => lvl + levelsGained);
          ambientAudio.playSfx('levelup');
          showNotification(`🎉 LEVEL UP! (+${amount} EXP)`);
          return total % maxExp;
        }
        return total;
      });
    },
    [maxExp, showNotification]
  );

  const unlockAchievement = useCallback(
    (code: string) => {
      setUnlockedBadges((prev) => {
        if (prev.includes(code)) return prev;
        const found = ACHIEVEMENTS_CATALOG.find((a) => a.code === code);
        if (!found) return prev;

        ambientAudio.playSfx('achievement');
        setAchievementBanner({ icon: found.icon, title: found.title, exp: found.exp_reward });
        setTimeout(() => setAchievementBanner(null), 4500);
        grantExp(found.exp_reward);

        return [...prev, code];
      });
    },
    [grantExp]
  );

  const handleEnterRoom = (room: StudyRoom) => {
    setActiveRoom(room);
    setSeatedDesk(null);
    setIsPeersDrawerOpen(false);
    const defaultPeers = MOCK_PEERS[room.id] || MOCK_PEERS['room-1'] || [];
    setRoomPeers(defaultPeers);

    setVisitedRoomIds((prev) => {
      const next = prev.includes(room.id) ? prev : [...prev, room.id];
      if (next.length >= 2) unlockAchievement('ROOM_EXPLORER');
      return next;
    });
  };

  const handleLeaveRoom = () => {
    setActiveRoom(null);
    setSeatedDesk(null);
    setIsPeersDrawerOpen(false);
    ambientAudio.stopTrack();
    setAmbientTrack('off');
  };

  const handleStatusChange = useCallback(
    (status: 'studying' | 'break' | 'idle', durationMinutes: number) => {
      setUserStatus(status);
      setUserStudyMinutes(durationMinutes);
    },
    []
  );

  const handleSeatChanged = useCallback(
    (evt: SeatChangeEvent) => {
      ambientAudio.playSfx('sit');
      setSeatedDesk(evt.seated ? evt.deskLabel : null);
      if (evt.seated) {
        showNotification(`🪑 Duduk di ${evt.deskLabel}. Klik MULAI di timer atas!`);
        unlockAchievement('FIRST_SIT');
      }
    },
    [showNotification, unlockAchievement]
  );

  const handleChangeAmbientTrack = (track: AmbientTrack) => {
    setAmbientTrack(track);
    ambientAudio.setVolume(audioVolume);
    ambientAudio.playTrack(track);
  };

  const handleChangeAudioVolume = (vol: number) => {
    setAudioVolume(vol);
    ambientAudio.setVolume(vol);
  };

  const handleSendChatBubble = (text: string) => {
    ambientAudio.playSfx('emote');
    setChatSignal({ id: Date.now(), text });
    unlockAchievement('SOCIAL_SPARK');
  };

  const handleTriggerEmote = (emote: string) => {
    ambientAudio.playSfx('emote');
    setEmoteSignal({ id: Date.now(), emote });
    unlockAchievement('SOCIAL_SPARK');
  };

  const handleFinishSession = useCallback(
    async (durationMinutes: number, goal: string, mode: 'stopwatch' | 'pomodoro') => {
      const earnedExp = durationMinutes * 10 + (mode === 'pomodoro' ? 15 : 0);

      setTotalFocusMinutes((prev) => {
        const nextTotal = prev + durationMinutes;
        if (nextTotal >= 60) unlockAchievement('DEEP_FOCUS_60');
        return nextTotal;
      });

      const newLog: StudyLogEntry = {
        id: 'log-' + Date.now(),
        room_name: activeRoom?.name || 'Kampus Virtual',
        focus_goal: goal || 'Belajar Mandiri',
        duration_minutes: durationMinutes,
        exp_earned: earnedExp,
        mode,
        completed_at: new Date().toISOString(),
      };
      setStudyLogs((prev) => [newLog, ...prev].slice(0, 25));

      grantExp(earnedExp);
      unlockAchievement('FIRST_SESSION');
      if (mode === 'pomodoro') unlockAchievement('POMODORO_MASTER');
      showNotification(`★ Sesi ${durationMinutes}m selesai! +${earnedExp} EXP`);

      if (isSupabaseConfigured) {
        try {
          await supabase.from('study_sessions').insert({
            user_id: currentProfile.id,
            room_name: activeRoom?.name,
            status_label: 'Studying',
            target_min: mode === 'pomodoro' ? 25 : durationMinutes,
            actual_min: durationMinutes,
            exp_earned: earnedExp,
          });
        } catch (e) {
          console.error('Session record failed:', e);
        }
      }
    },
    [activeRoom?.name, currentProfile.id, grantExp, showNotification, unlockAchievement]
  );

  const handleSaveProfile = (updated: Profile) => {
    setCurrentProfile(updated);
    localStorage.setItem('pixsy_user_profile', JSON.stringify(updated));
    showNotification('Profil & Avatar berhasil diperbarui!');
  };

  const handleSendConnection = () => {
    unlockAchievement('SOCIAL_SPARK');
    showNotification('✨ Permintaan koneksi terkirim! Rekan akan menerima notifikasi.');
  };

  const allPeersInRoom: ActivePresenceUser[] = useMemo(() => {
    if (!activeRoom) return [];

    const currentUserAsPeer: ActivePresenceUser = {
      user_id: currentProfile.id,
      full_name: `${currentProfile.full_name} (Kamu)`,
      avatar_url: currentProfile.avatar_url,
      major: currentProfile.major || 'Mahasiswa',
      tags: currentProfile.tags || [],
      focus_goal: currentGoal,
      study_duration_minutes: userStudyMinutes,
      joined_at: '2026-11-03T00:00:00.000Z',
      status: userStatus,
    };

    return [currentUserAsPeer, ...roomPeers];
  }, [activeRoom, currentProfile, currentGoal, userStudyMinutes, userStatus, roomPeers]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    allPeersInRoom.forEach((p) => p.tags?.forEach((t) => tagSet.add(t)));
    return ['All', ...Array.from(tagSet)];
  }, [allPeersInRoom]);

  const filteredPeers = useMemo(() => {
    return allPeersInRoom.filter((p) => {
      const matchSearch =
        p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.focus_goal?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.major?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchTag =
        selectedTag === 'All' || p.tags?.some((t) => t.toLowerCase() === selectedTag.toLowerCase());

      return matchSearch && matchTag;
    });
  }, [allPeersInRoom, searchQuery, selectedTag]);

  const phaserPeers = useMemo(
    () =>
      roomPeers.map((p, idx) => ({
        user_id: p.user_id,
        full_name: p.full_name,
        avatar_url: p.avatar_url,
        status: p.status,
        focus_goal: p.focus_goal,
        x: 220 + idx * 160,
        y: 200 + (idx % 2 === 0 ? 0 : 200),
      })),
    [roomPeers]
  );

  const phaserRoomType: 'library' | 'cafe' | 'lab' =
    activeRoom?.category === 'Cafe'
      ? 'cafe'
      : activeRoom?.category === 'Silent Room'
      ? 'lab'
      : 'library';

  return (
    <div className="min-h-screen bg-[#141212] text-[#e8e4df] flex flex-col font-sans selection:bg-amber-500 selection:text-black">
      {/* Achievement Unlocked RPG Banner */}
      {achievementBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pixel-box px-5 py-3 bg-[#251f18] border-2 border-amber-500 flex items-center space-x-3 shadow-[4px_4px_0px_#000]">
          <span className="text-2xl">{achievementBanner.icon}</span>
          <div>
            <p className="font-pixel text-[10px] text-amber-400">🏆 LENCANA TERBUKA!</p>
            <p className="font-pixel text-xs text-[#f5efe6]">{achievementBanner.title}</p>
          </div>
          <span className="font-pixel text-[10px] px-2 py-1 bg-[#183120] text-emerald-300 border border-emerald-600/50">
            +{achievementBanner.exp} EXP
          </span>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-20 right-6 z-50 pixel-box px-4 py-2.5 bg-[#1b2f20] text-emerald-300 font-pixel text-xs flex items-center space-x-2 border-2 border-emerald-600/60">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {!activeRoom ? (
        /* ========================================================================= */
        /* VIEW 1: LOBBY & CAMPUS ROOMS                                              */
        /* ========================================================================= */
        <>
          <Navbar
            currentProfile={currentProfile}
            onOpenProfileModal={() => setIsProfileModalOpen(true)}
          />

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
            <div className="pixel-box p-6 sm:p-8 bg-[#1a1615] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <div className="inline-flex items-center space-x-2 px-2 py-0.5 bg-[#29221f] text-amber-400 border border-[#4a3d37] font-pixel text-[10px]">
                  <span>🕹️</span>
                  <span>DEVORA LABS • STACK 2026 (CASE 1)</span>
                </div>

                <h1 className="font-pixel text-2xl sm:text-3xl font-bold tracking-wide text-[#f5efe6] leading-tight">
                  KAMPUS VIRTUAL 2D MAHASISWA
                </h1>

                <p className="text-sm text-stone-300 font-sans leading-relaxed">
                  Jelajahi ruang belajar 2D layar penuh dengan suara ambient hujan &amp; lofi. Duduk di meja kosong
                  dengan tombol <strong>[E]</strong>, kirim emote &amp; chat bubble, temukan rekan belajar sefrekuensi
                  via <strong>Auto-Match</strong>, dan kumpulkan <strong>EXP, Level, serta Lencana</strong>!
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3 text-[10px] font-pixel text-stone-400">
                  <span className="text-amber-400">⚡ PHASER 3 FULLSCREEN</span>
                  <span>•</span>
                  <span className="text-emerald-400">🎧 AUDIO LOFI &amp; HUJAN BUILT-IN</span>
                  <span>•</span>
                  <span className="text-sky-400">🏆 LENCANA &amp; POMODORO</span>
                </div>
              </div>

              <div className="pixel-box-sm p-4 bg-[#141110] min-w-[230px] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-xs text-amber-400">
                    LV.{String(userLevel).padStart(2, '0')}
                  </span>
                  <span className="font-pixel text-[9px] text-emerald-400">
                    🏆 {unlockedBadges.length}/{ACHIEVEMENTS_CATALOG.length} LENCANA
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#0e0c0c] border border-[#3b322e] p-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 to-yellow-300"
                    style={{ width: `${Math.min(100, Math.round((currentExp / maxExp) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-stone-400">
                  <span>{currentExp}/{maxExp} EXP</span>
                  <span>{totalFocusMinutes} mnt fokus</span>
                </div>
                <button
                  onClick={() => setIsAchievementsOpen(true)}
                  className="w-full pixel-btn py-1.5 bg-[#251f1c] hover:bg-[#322925] text-amber-300 font-pixel text-[10px] cursor-pointer"
                >
                  LIHAT LENCANA &amp; RIWAYAT ▶
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="font-pixel text-sm font-bold text-[#f5efe6] flex items-center space-x-2">
                  <span>🏛️</span>
                  <span>PILIH RUANG KAMPUS VIRTUAL</span>
                </h2>
                <p className="text-xs text-stone-400 font-sans mt-0.5">
                  Setiap ruangan terbuka layar penuh (100% viewport) dengan interior 2D berbeda
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {rooms.map((room) => {
                  const occupants = (MOCK_PEERS[room.id]?.length || 3) + 1;
                  return (
                    <RoomCard
                      key={room.id}
                      room={room}
                      activeCount={occupants}
                      onEnter={handleEnterRoom}
                    />
                  );
                })}
              </div>
            </div>
          </main>
        </>
      ) : (
        /* ========================================================================= */
        /* VIEW 2: FULLSCREEN 100VW × 100VH 2D VIRTUAL CAMPUS                        */
        /* ========================================================================= */
        <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#14100f]">
          <PhaserCanvas
            sceneData={{
              roomType: phaserRoomType,
              playerName: currentProfile.full_name,
              focusStatus:
                userStatus === 'studying' ? 'Fokus' : userStatus === 'break' ? 'Break' : 'Idle',
              peers: phaserPeers,
            }}
            chatSignal={chatSignal}
            emoteSignal={emoteSignal}
            onSeatChanged={handleSeatChanged}
            onEmoteTriggered={() => {
              ambientAudio.playSfx('emote');
              unlockAchievement('SOCIAL_SPARK');
            }}
            onSelectPeer={(p) => {
              const matched = allPeersInRoom.find((item) => item.user_id === p.user_id);
              if (matched) setSelectedPeerForDetail(matched);
            }}
          />

          <GameHUD
            currentProfile={currentProfile}
            activeRoomName={activeRoom.name}
            seatedDeskLabel={seatedDesk}
            level={userLevel}
            currentExp={currentExp}
            maxExp={maxExp}
            totalFocusMinutes={totalFocusMinutes}
            unlockedBadgeCount={unlockedBadges.length}
            totalBadgeCount={ACHIEVEMENTS_CATALOG.length}
            onlineCount={allPeersInRoom.length}
            ambientTrack={ambientTrack}
            audioVolume={audioVolume}
            currentGoal={currentGoal}
            onUpdateGoal={setCurrentGoal}
            onStatusChange={handleStatusChange}
            onFinishSession={handleFinishSession}
            onChangeAmbientTrack={handleChangeAmbientTrack}
            onChangeAudioVolume={handleChangeAudioVolume}
            onSendChatBubble={handleSendChatBubble}
            onTriggerEmote={handleTriggerEmote}
            onOpenAutoMatch={() => setIsAIMatchModalOpen(true)}
            onOpenAchievements={() => setIsAchievementsOpen(true)}
            onOpenPeersDrawer={() => setIsPeersDrawerOpen((v) => !v)}
            onOpenProfileModal={() => setIsProfileModalOpen(true)}
            onLeaveRoom={handleLeaveRoom}
          />

          {/* Slide-Over Peers & Filter Drawer */}
          {isPeersDrawerOpen && (
            <div className="fixed top-16 right-4 bottom-16 z-30 w-full max-w-sm pixel-box bg-[#181414]/98 flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-[#251f1c] border-b-2 border-[#38302c] flex items-center justify-between">
                <span className="font-pixel text-xs text-amber-400">
                  🪑 MAHASISWA DI RUANGAN ({filteredPeers.length})
                </span>
                <button
                  onClick={() => setIsPeersDrawerOpen(false)}
                  className="p-1 text-stone-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-[#2b2421] space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, jurusan, atau fokus..."
                    className="w-full bg-[#120f0e] border border-[#38302c] pl-8 pr-3 py-1.5 font-mono text-xs text-stone-200 placeholder-stone-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {availableTags.slice(0, 6).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(tag)}
                      className={`font-pixel text-[8px] px-2 py-1 border cursor-pointer ${
                        selectedTag === tag
                          ? 'bg-[#3b2d22] border-amber-500 text-amber-300 font-bold'
                          : 'bg-[#120f0e] border-[#302724] text-stone-400 hover:text-white'
                      }`}
                    >
                      {tag === 'All' ? 'SEMUA' : tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 overflow-y-auto flex-1 space-y-3">
                {filteredPeers.map((peer) => (
                  <PeerCard
                    key={peer.user_id}
                    peer={peer}
                    isCurrentUser={peer.user_id === currentProfile.id}
                    onSelectPeer={(p) => {
                      if (p.user_id !== currentProfile.id) {
                        setSelectedPeerForDetail(p);
                      } else {
                        setIsProfileModalOpen(true);
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentProfile={currentProfile}
        onSaveProfile={handleSaveProfile}
      />

      <PeerDetailModal
        peer={selectedPeerForDetail}
        isOpen={Boolean(selectedPeerForDetail)}
        onClose={() => setSelectedPeerForDetail(null)}
        onSendConnection={handleSendConnection}
      />

      <AchievementsModal
        isOpen={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
        unlockedCodes={unlockedBadges}
        studyLogs={studyLogs}
        level={userLevel}
        currentExp={currentExp}
        maxExp={maxExp}
        totalFocusMinutes={totalFocusMinutes}
      />

      {activeRoom && (
        <GeminiMatchmakerModal
          isOpen={isAIMatchModalOpen}
          onClose={() => setIsAIMatchModalOpen(false)}
          currentUser={currentProfile}
          peers={allPeersInRoom}
          currentGoal={currentGoal}
          onSelectPeer={(peer) => setSelectedPeerForDetail(peer)}
        />
      )}
    </div>
  );
}
