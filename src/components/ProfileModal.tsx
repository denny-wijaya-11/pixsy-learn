'use client';

import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Check } from 'lucide-react';
import { Profile } from '@/types/database';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: Profile | null;
  onSaveProfile: (profile: Profile) => void;
}

const POPULAR_TAGS = [
  'Data Science',
  'Software Engineering',
  'UI/UX Design',
  'Machine Learning',
  'Artificial Intelligence',
  'Cybersecurity',
  'Kalkulus & Matdis',
  'Mobile Development',
  'Product Management',
  'Research & Thesis',
];

const AVATAR_STYLES = ['bottts', 'adventurer', 'lorelei', 'notionists', 'micah'];

export default function ProfileModal({
  isOpen,
  onClose,
  currentProfile,
  onSaveProfile,
}: ProfileModalProps) {
  const [fullName, setFullName] = useState(currentProfile?.full_name || 'Denny Jovan');
  const [major, setMajor] = useState(currentProfile?.major || 'Teknik Informatika');
  const [university, setUniversity] = useState(currentProfile?.university || 'Institut Teknologi Bandung');
  const [bio, setBio] = useState(currentProfile?.bio || 'Leader Devora Labs • STACK 2026');
  const [tags, setTags] = useState<string[]>(currentProfile?.tags || ['Software Engineering', 'Data Science']);
  const [newTagInput, setNewTagInput] = useState('');
  const [avatarSeed, setAvatarSeed] = useState('itb-denny-1');
  const [avatarStyle, setAvatarStyle] = useState('bottts');

  useEffect(() => {
    if (currentProfile) {
      setFullName(currentProfile.full_name);
      setMajor(currentProfile.major || '');
      setUniversity(currentProfile.university || 'Institut Teknologi Bandung');
      setBio(currentProfile.bio || '');
      setTags(currentProfile.tags || []);
    }
  }, [currentProfile]);

  if (!isOpen) return null;

  const currentAvatarUrl = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${avatarSeed}`;

  const randomizeAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(7);
    const randomStyle = AVATAR_STYLES[Math.floor(Math.random() * AVATAR_STYLES.length)];
    setAvatarSeed(randomSeed);
    setAvatarStyle(randomStyle);
  };

  const handleToggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      if (tags.length < 6) {
        setTags([...tags, tag]);
      }
    }
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTagInput.trim();
    if (trimmed && !tags.includes(trimmed) && tags.length < 6) {
      setTags([...tags, trimmed]);
      setNewTagInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: Profile = {
      id: currentProfile?.id || 'local-user-' + Date.now(),
      full_name: fullName.trim() || 'Anonim',
      avatar_url: currentProfile?.avatar_url && !avatarSeed ? currentProfile.avatar_url : currentAvatarUrl,
      major: major.trim() || 'Mahasiswa',
      university: university.trim() || 'Institut Teknologi Bandung',
      tags: tags.length > 0 ? tags : ['General Study'],
      bio: bio.trim(),
      created_at: currentProfile?.created_at || '2026-11-03T00:00:00.000Z',
    };
    onSaveProfile(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg pixel-box bg-[#1b1716] p-0 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Retro Header */}
        <div className="px-4 py-3 bg-[#251f1c] border-b-2 border-[#38302c] flex items-center justify-between">
          <span className="font-pixel text-[11px] font-bold text-amber-400">
            PROFIL MAHASISWA & AVATAR
          </span>
          <button
            onClick={onClose}
            className="px-2 py-0.5 bg-[#181414] border border-[#4a3f3a] text-stone-300 hover:text-white font-pixel text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {/* Avatar Box */}
          <div className="flex items-center space-x-4 bg-[#120f0e] p-3.5 border border-[#302724]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentAvatarUrl}
              alt="Avatar"
              className="w-16 h-16 bg-[#181414] border-2 border-[#453934] p-1"
            />
            <div className="space-y-1.5">
              <p className="font-pixel text-[10px] text-stone-300">AVATAR KARAKTER</p>
              <button
                type="button"
                onClick={randomizeAvatar}
                className="pixel-btn px-2.5 py-1 bg-[#2b221e] hover:bg-[#382b26] text-amber-300 font-pixel text-[9px] flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>ACAK AVATAR</span>
              </button>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-3">
            <div>
              <label className="block font-pixel text-[10px] text-stone-400 mb-1">NAMA LENGKAP</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3 py-1.5 bg-[#120f0e] border border-[#38302c] text-stone-100 font-mono text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-pixel text-[10px] text-stone-400 mb-1">PROGRAM STUDI</label>
                <input
                  type="text"
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#120f0e] border border-[#38302c] text-stone-100 font-mono text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block font-pixel text-[10px] text-stone-400 mb-1">KAMPUS</label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#120f0e] border border-[#38302c] text-stone-100 font-mono text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-pixel text-[10px] text-stone-400 mb-1">BIO / SLOGAN</label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#120f0e] border border-[#38302c] text-stone-100 font-mono text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Tags Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-pixel text-[10px] text-stone-400">
                PILIH MINAT BELAJAR ({tags.length}/6)
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {POPULAR_TAGS.map((tag) => {
                const isSelected = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`font-pixel text-[9px] px-2 py-1 border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#3b2d22] border-amber-500 text-amber-300'
                        : 'bg-[#120f0e] border-[#302724] text-stone-400 hover:text-white'
                    }`}
                  >
                    {tag} {isSelected && '✓'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2 flex justify-end space-x-3 border-t-2 border-[#2b2421]">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn px-4 py-1.5 bg-[#1c1817] text-stone-400 hover:text-white font-pixel text-[10px] cursor-pointer"
            >
              BATAL
            </button>
            <button
              type="submit"
              className="pixel-btn px-4 py-1.5 bg-[#203a27] hover:bg-[#294a32] text-emerald-300 font-pixel text-[10px] cursor-pointer"
            >
              SIMPAN PROFIL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
