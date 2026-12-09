import * as Phaser from 'phaser';
import RoomScene, { RoomSceneData } from './scenes/RoomScene';

export function createGameConfig(
  parent: HTMLElement,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _initialData: RoomSceneData
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || 1280,
    height: parent.clientHeight || 720,
    backgroundColor: '#14100f',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [RoomScene],
  };
}
