'use client';

import React, { useEffect, useRef } from 'react';
import * as Phaser from 'phaser';
import { createGameConfig } from '@/game/gameConfig';
import { RoomPeerSpriteData, RoomSceneData } from '@/game/scenes/RoomScene';

export interface SeatChangeEvent {
  seated: boolean;
  deskLabel: string | null;
  seatId?: string;
}

interface PhaserCanvasProps {
  sceneData: RoomSceneData;
  chatSignal?: { id: number; text: string } | null;
  emoteSignal?: { id: number; emote: string } | null;
  onPlayerMoved?: (coords: { x: number; y: number }) => void;
  onSelectPeer?: (peer: RoomPeerSpriteData) => void;
  onSeatChanged?: (event: SeatChangeEvent) => void;
  onEmoteTriggered?: (emote: string) => void;
}

export default function PhaserCanvas({
  sceneData,
  chatSignal,
  emoteSignal,
  onPlayerMoved,
  onSelectPeer,
  onSeatChanged,
  onEmoteTriggered,
}: PhaserCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const onPlayerMovedRef = useRef(onPlayerMoved);
  const onSelectPeerRef = useRef(onSelectPeer);
  const onSeatChangedRef = useRef(onSeatChanged);
  const onEmoteTriggeredRef = useRef(onEmoteTriggered);

  useEffect(() => {
    onPlayerMovedRef.current = onPlayerMoved;
    onSelectPeerRef.current = onSelectPeer;
    onSeatChangedRef.current = onSeatChanged;
    onEmoteTriggeredRef.current = onEmoteTriggered;
  }, [onPlayerMoved, onSelectPeer, onSeatChanged, onEmoteTriggered]);

  useEffect(() => {
    if (!containerRef.current) return;

    const config = createGameConfig(containerRef.current, sceneData);
    const game = new Phaser.Game(config);
    gameRef.current = game;

    game.scene.start('RoomScene', sceneData);

    game.events.on('player-moved', (coords: { x: number; y: number }) => {
      onPlayerMovedRef.current?.(coords);
    });

    game.events.on('peer-clicked', (peer: RoomPeerSpriteData) => {
      onSelectPeerRef.current?.(peer);
    });

    game.events.on('seat-changed', (evt: SeatChangeEvent) => {
      onSeatChangedRef.current?.(evt);
    });

    game.events.on('emote-triggered', (emote: string) => {
      onEmoteTriggeredRef.current?.(emote);
    });

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneData.roomType]);

  useEffect(() => {
    if (gameRef.current) {
      gameRef.current.events.emit('update-status', sceneData.focusStatus);
    }
  }, [sceneData.focusStatus]);

  useEffect(() => {
    if (gameRef.current) {
      gameRef.current.events.emit('update-peers', sceneData.peers);
    }
  }, [sceneData.peers]);

  useEffect(() => {
    if (gameRef.current && chatSignal?.text) {
      gameRef.current.events.emit('player-chat', chatSignal.text);
    }
  }, [chatSignal]);

  useEffect(() => {
    if (gameRef.current && emoteSignal?.emote) {
      gameRef.current.events.emit('player-emote', emoteSignal.emote);
    }
  }, [emoteSignal]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#14100f]">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
