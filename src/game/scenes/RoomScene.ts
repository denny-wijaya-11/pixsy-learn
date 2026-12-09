import * as Phaser from 'phaser';

export interface RoomPeerSpriteData {
  user_id: string;
  full_name: string;
  avatar_url: string;
  status: string;
  focus_goal?: string;
  x?: number;
  y?: number;
}

export interface RoomSceneData {
  roomType: 'library' | 'cafe' | 'lab';
  playerName: string;
  avatarSeed?: string;
  focusStatus: string;
  peers: RoomPeerSpriteData[];
}

interface SeatSpot {
  id: string;
  deskLabel: string;
  x: number;
  y: number;
  occupiedBy?: string;
}

interface RainDrop {
  gfx: Phaser.GameObjects.Rectangle;
  minY: number;
  maxY: number;
  speed: number;
}

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 640;

const AMBIENT_PEER_BUBBLES = [
  '☕ isi energi dulu...',
  '🔥 lagi masuk zona fokus!',
  '📚 bentar lagi kelar bab ini',
  '💻 debugging pelan-pelan...',
  '✨ semangat semuanya!',
  '🎧 lofi vibes enak banget',
];

export default class RoomScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    interact: Phaser.Input.Keyboard.Key;
    emote1: Phaser.Input.Keyboard.Key;
    emote2: Phaser.Input.Keyboard.Key;
    emote3: Phaser.Input.Keyboard.Key;
    emote4: Phaser.Input.Keyboard.Key;
  };
  private playerTag!: Phaser.GameObjects.Text;
  private playerStatusTag!: Phaser.GameObjects.Text;
  private interactPrompt!: Phaser.GameObjects.Container;
  private interactPromptText!: Phaser.GameObjects.Text;
  private playerBubble?: Phaser.GameObjects.Container;
  private playerBubbleTimer?: Phaser.Time.TimerEvent;

  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private seats: SeatSpot[] = [];
  private activeSeat: SeatSpot | null = null;
  private nearbySeat: SeatSpot | null = null;

  private peerContainers: Map<
    string,
    { container: Phaser.GameObjects.Container; baseY: number; peer: RoomPeerSpriteData; bubble?: Phaser.GameObjects.Container }
  > = new Map();

  private rainDrops: RainDrop[] = [];
  private blinkingLeds: Phaser.GameObjects.Rectangle[] = [];
  private sceneData: RoomSceneData;
  private lastEmitTime = 0;
  private walkAnimTimer = 0;
  private walkFrame = 0;
  private facing: 'down' | 'up' | 'left' | 'right' = 'down';
  private interactCooldown = 0;

  constructor() {
    super({ key: 'RoomScene' });
    this.sceneData = {
      roomType: 'library',
      playerName: 'Kamu',
      focusStatus: 'Idle',
      peers: [],
    };
  }

  init(data: RoomSceneData) {
    if (data && data.roomType) {
      this.sceneData = data;
    }
    this.seats = [];
    this.activeSeat = null;
    this.nearbySeat = null;
    this.rainDrops = [];
    this.blinkingLeds = [];
  }

  create() {
    const width = WORLD_WIDTH;
    const height = WORLD_HEIGHT;
    const roomType = this.sceneData.roomType;

    // Set physics world bounds explicitly to room dimensions
    this.physics.world.setBounds(0, 0, width, height);

    // 1. Floor & Architectural Backdrop
    this.drawFloor(width, height, roomType);
    this.drawWallsAndWindows(width, height, roomType);

    // Physics obstacles
    this.obstacles = this.physics.add.staticGroup();
    this.createStaticObstacle(width / 2, 34, width, 68);
    this.createStaticObstacle(width / 2, height - 12, width, 24);
    this.createStaticObstacle(12, height / 2, 24, height);
    this.createStaticObstacle(width - 12, height / 2, 24, height);

    // 2. Room-specific Cozy Furniture & Desks
    this.drawRoomDecor(roomType);
    this.createStudyDesks(roomType);

    // 3. Create Animated 16-bit Pixel Avatar
    this.generatePlayerTextures();
    this.createPlayerAvatar();

    // 4. Create Remote Peers seated at desks
    this.createPeers();

    // 5. Floating Interaction Prompt ("[E] DUDUK BELAJAR")
    this.createInteractPrompt();

    // 6. Fullscreen Responsive Camera (edge-to-edge fill + smooth follow player!)
    this.cameras.main.setBounds(0, 0, width, height);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.updateCameraZoom(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);

    // 7. Keyboard Controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasdKeys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
        interact: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false),
        emote1: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE, false),
        emote2: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO, false),
        emote3: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE, false),
        emote4: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR, false),
      };
    }

    this.physics.add.collider(this.player, this.obstacles);

    // 8. Ambient Peer Chatter Timer
    this.time.addEvent({
      delay: 7000,
      loop: true,
      callback: () => this.triggerRandomPeerBubble(),
    });

    // Blinking server LEDs for Lab room
    if (roomType === 'lab') {
      this.time.addEvent({
        delay: 450,
        loop: true,
        callback: () => {
          this.blinkingLeds.forEach((led) => {
            if (Math.random() > 0.5) {
              led.setAlpha(led.alpha > 0.5 ? 0.2 : 1);
            }
          });
        },
      });
    }

    // 9. Event Bridges from React
    this.game.events.on('update-status', this.handleStatusUpdate, this);
    this.game.events.on('update-peers', this.handlePeersUpdate, this);
    this.game.events.on('player-chat', this.handlePlayerChat, this);
    this.game.events.on('player-emote', this.handlePlayerEmote, this);
    this.game.events.on('toggle-seat', this.handleToggleSeatExternal, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      this.game.events.off('update-status', this.handleStatusUpdate, this);
      this.game.events.off('update-peers', this.handlePeersUpdate, this);
      this.game.events.off('player-chat', this.handlePlayerChat, this);
      this.game.events.off('player-emote', this.handlePlayerEmote, this);
      this.game.events.off('toggle-seat', this.handleToggleSeatExternal, this);
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    if (!this.cameras || !this.cameras.main) return;
    this.updateCameraZoom(gameSize.width, gameSize.height);
  }

  private updateCameraZoom(viewW: number, viewH: number) {
    // Cover the viewport cleanly so there are ZERO black letterbox bars,
    // and ensure a comfortable minimum zoom so sprites & text look big and crisp!
    const coverZoom = Math.max(viewW / WORLD_WIDTH, viewH / WORLD_HEIGHT);
    const targetZoom = Math.max(1.35, coverZoom);
    this.cameras.main.setZoom(targetZoom);
  }

  private handleStatusUpdate(newStatus: string) {
    this.sceneData.focusStatus = newStatus;
    if (this.playerStatusTag && this.playerStatusTag.active) {
      this.playerStatusTag.setText(`● ${newStatus}`);
      this.playerStatusTag.setColor(
        newStatus === 'Break' ? '#fbbf24' : newStatus === 'Fokus' ? '#34d399' : '#d6d3d1'
      );
    }
  }

  private handlePeersUpdate(peers: RoomPeerSpriteData[]) {
    this.sceneData.peers = peers;
    if (this.sys && this.sys.isActive()) {
      this.createPeers();
    }
  }

  private handlePlayerChat(message: string) {
    if (this.sys && this.sys.isActive()) {
      this.showPlayerBubble(message, 5200);
    }
  }

  private handlePlayerEmote(emote: string) {
    if (this.sys && this.sys.isActive()) {
      this.showPlayerBubble(emote, 3400);
    }
  }

  private handleToggleSeatExternal() {
    if (this.sys && this.sys.isActive()) {
      this.tryToggleSeat();
    }
  }

  private isTypingInHtmlInput(): boolean {
    if (typeof document === 'undefined') return false;
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
  }

  private drawFloor(width: number, height: number, roomType: 'library' | 'cafe' | 'lab') {
    const floor = this.add.graphics();

    if (roomType === 'cafe') {
      floor.fillStyle(0x281d17, 1);
      floor.fillRect(0, 0, width, height);
      floor.lineStyle(1, 0x1d1410, 0.7);
      for (let y = 64; y < height; y += 32) {
        for (let x = 24; x < width - 24; x += 32) {
          if ((x / 32 + y / 32) % 2 === 0) {
            floor.fillStyle(0x31241d, 0.55);
            floor.fillRect(x, y, 32, 32);
          }
        }
      }
    } else if (roomType === 'lab') {
      floor.fillStyle(0x161c1d, 1);
      floor.fillRect(0, 0, width, height);
      floor.lineStyle(1, 0x222d2f, 0.7);
      for (let x = 24; x < width - 24; x += 40) {
        floor.lineBetween(x, 64, x, height - 24);
      }
      for (let y = 64; y < height - 24; y += 40) {
        floor.lineBetween(24, y, width - 24, y);
      }
    } else {
      floor.fillStyle(0x241b16, 1);
      floor.fillRect(0, 0, width, height);
      floor.lineStyle(1, 0x1a130f, 0.75);
      for (let y = 64; y < height; y += 28) {
        floor.lineBetween(0, y, width, y);
        const xOffset = ((y / 28) % 2) * 32;
        for (let x = xOffset; x < width; x += 64) {
          floor.fillStyle(0x2d221c, 0.5);
          floor.fillRect(x, y, 64, 28);
          floor.lineBetween(x, y, x, y + 28);
        }
      }
    }

    // Center Cozy Woven Rug
    const rugColor = roomType === 'library' ? 0x4c1d24 : roomType === 'cafe' ? 0x5c361e : 0x1b3b36;
    const rugTrim = roomType === 'library' ? 0x7f3640 : roomType === 'cafe' ? 0x8a542f : 0x2d665c;
    floor.fillStyle(rugColor, 0.85);
    floor.fillRect(300, 275, 360, 105);
    floor.lineStyle(3, rugTrim, 0.9);
    floor.strokeRect(308, 283, 344, 89);
    floor.fillStyle(0xd6c7b2, 0.65);
    for (let y = 282; y < 375; y += 10) {
      floor.fillRect(294, y, 6, 4);
      floor.fillRect(660, y, 6, 4);
    }
  }

  private drawWallsAndWindows(width: number, height: number, roomType: 'library' | 'cafe' | 'lab') {
    const walls = this.add.graphics();

    walls.fillStyle(0x161110, 1);
    walls.fillRect(0, 0, width, 68);
    walls.fillStyle(roomType === 'lab' ? 0x202b2d : 0x2f231e, 1);
    walls.fillRect(24, 42, width - 48, 26);
    walls.lineStyle(2, 0x4e3c33, 1);
    walls.lineBetween(24, 68, width - 24, 68);

    walls.fillStyle(0x110d0c, 1);
    walls.fillRect(0, height - 24, width, 24);
    walls.fillRect(0, 0, 24, height);
    walls.fillRect(width - 24, 0, 24, height);
    walls.lineStyle(2, 0x473831, 1);
    walls.strokeRect(24, 68, width - 48, height - 92);

    const windowXs = [150, 440, 730];
    windowXs.forEach((wx) => {
      walls.fillStyle(0x3f2f27, 1);
      walls.fillRect(wx - 4, 8, 128, 48);
      walls.fillStyle(roomType === 'cafe' ? 0x1e2538 : 0x131d33, 1);
      walls.fillRect(wx, 12, 120, 40);

      walls.fillStyle(0xfef08a, 0.7);
      walls.fillRect(wx + 18, 20, 2, 2);
      walls.fillRect(wx + 66, 18, 2, 2);
      walls.fillRect(wx + 98, 25, 2, 2);
      walls.fillStyle(0xf59e0b, 0.45);
      walls.fillRect(wx + 12, 42, 14, 10);
      walls.fillRect(wx + 32, 38, 18, 14);
      walls.fillRect(wx + 78, 40, 22, 12);

      for (let i = 0; i < 6; i++) {
        const drop = this.add.rectangle(
          wx + 8 + Math.random() * 104,
          14 + Math.random() * 34,
          1.5,
          6,
          0x93c5fd,
          0.45
        );
        this.rainDrops.push({
          gfx: drop,
          minY: 14,
          maxY: 48,
          speed: 0.7 + Math.random() * 0.9,
        });
      }

      walls.fillStyle(0x3f2f27, 1);
      walls.fillRect(wx + 58, 12, 4, 40);
      walls.fillRect(wx, 31, 120, 3);

      walls.fillStyle(0x93c5fd, 0.05);
      walls.fillTriangle(wx, 68, wx + 120, 68, wx + 140, 125);
      walls.fillTriangle(wx, 68, wx - 20, 125, wx + 140, 125);
    });

    // Wall Notice Board
    walls.fillStyle(0x5c3c24, 1);
    walls.fillRect(320, 16, 74, 38);
    walls.fillStyle(0x9c6e44, 1);
    walls.fillRect(324, 20, 66, 30);
    walls.fillStyle(0xfef08a, 1);
    walls.fillRect(330, 24, 12, 12);
    walls.fillStyle(0x86efac, 1);
    walls.fillRect(348, 26, 14, 10);
    walls.fillStyle(0xfca5a5, 1);
    walls.fillRect(368, 23, 12, 14);

    // Entrance Door Mat
    walls.fillStyle(0x573b26, 1);
    walls.fillRect(435, height - 42, 90, 18);
    walls.lineStyle(1, 0x8c6239, 0.9);
    walls.strokeRect(438, height - 39, 84, 12);
    this.add
      .text(480, height - 33, 'ENTRANCE', {
        fontSize: '8px',
        color: '#d6c7b2',
        fontFamily: 'monospace',
        resolution: 2,
      })
      .setOrigin(0.5);
  }

  private drawRoomDecor(roomType: 'library' | 'cafe' | 'lab') {
    const plantSpots = [
      { x: 56, y: 98 },
      { x: 904, y: 98 },
      { x: 56, y: 582 },
      { x: 904, y: 582 },
    ];
    plantSpots.forEach((p) => {
      const g = this.add.graphics();
      g.fillStyle(0x9a3412, 1);
      g.fillRect(p.x - 10, p.y, 20, 14);
      g.fillStyle(0xc2410c, 1);
      g.fillRect(p.x - 12, p.y - 3, 24, 5);
      g.fillStyle(0x15803d, 1);
      g.fillRect(p.x - 14, p.y - 16, 28, 14);
      g.fillStyle(0x22c55e, 1);
      g.fillRect(p.x - 10, p.y - 22, 20, 10);
      g.fillStyle(0x4ade80, 1);
      g.fillRect(p.x - 4, p.y - 18, 8, 6);
      this.createStaticObstacle(p.x, p.y, 24, 24);
    });

    if (roomType === 'library') {
      const shelf = this.add.graphics();
      shelf.fillStyle(0x362218, 1);
      shelf.fillRect(32, 200, 34, 240);
      shelf.lineStyle(2, 0x573828, 1);
      shelf.strokeRect(32, 200, 34, 240);

      const bookColors = [0xb91c1c, 0x1d4ed8, 0x047857, 0xd97706, 0x7e22ce, 0x0f766e];
      for (let i = 0; i < 8; i++) {
        shelf.fillStyle(bookColors[i % bookColors.length], 0.95);
        shelf.fillRect(37, 210 + i * 28, 24, 10);
        shelf.fillStyle(bookColors[(i + 2) % bookColors.length], 0.85);
        shelf.fillRect(37, 222 + i * 28, 22, 8);
      }
      this.add
        .text(49, 186, 'RAK BUKU', {
          fontSize: '9px',
          color: '#d6c7b2',
          fontFamily: 'monospace',
          resolution: 2,
        })
        .setOrigin(0.5);
      this.createStaticObstacle(49, 320, 34, 240);
    } else if (roomType === 'cafe') {
      const bar = this.add.graphics();
      bar.fillStyle(0x3d261a, 1);
      bar.fillRect(32, 210, 46, 220);
      bar.lineStyle(2, 0x6b442d, 1);
      bar.strokeRect(32, 210, 46, 220);
      bar.fillStyle(0x94a3b8, 1);
      bar.fillRect(40, 230, 28, 36);
      bar.fillStyle(0x1e293b, 1);
      bar.fillRect(44, 236, 20, 14);
      bar.fillStyle(0xef4444, 1);
      bar.fillRect(46, 254, 4, 4);
      bar.fillStyle(0xbae6fd, 0.35);
      bar.fillRect(40, 300, 28, 60);
      bar.fillStyle(0xf59e0b, 1);
      bar.fillRect(46, 310, 14, 10);
      bar.fillStyle(0xd97706, 1);
      bar.fillRect(46, 330, 14, 10);

      this.add
        .text(55, 194, 'KOPI BAR', {
          fontSize: '9px',
          color: '#fbbf24',
          fontFamily: 'monospace',
          resolution: 2,
        })
        .setOrigin(0.5);
      this.createStaticObstacle(55, 320, 46, 220);
    } else {
      const rack = this.add.graphics();
      rack.fillStyle(0x0f172a, 1);
      rack.fillRect(34, 215, 36, 200);
      rack.lineStyle(2, 0x334155, 1);
      rack.strokeRect(34, 215, 36, 200);

      for (let i = 0; i < 6; i++) {
        rack.fillStyle(0x1e293b, 1);
        rack.fillRect(39, 225 + i * 30, 26, 22);
        const led1 = this.add.rectangle(44, 236 + i * 30, 4, 4, 0x10b981);
        const led2 = this.add.rectangle(52, 236 + i * 30, 4, 4, i % 2 === 0 ? 0x38bdf8 : 0xf59e0b);
        this.blinkingLeds.push(led1, led2);
      }
      this.add
        .text(52, 200, 'AI SERVER', {
          fontSize: '9px',
          color: '#34d399',
          fontFamily: 'monospace',
          resolution: 2,
        })
        .setOrigin(0.5);
      this.createStaticObstacle(52, 315, 36, 200);
    }
  }

  private createStudyDesks(roomType: 'library' | 'cafe' | 'lab') {
    const deskColor = roomType === 'library' ? 0x4a3426 : roomType === 'cafe' ? 0x5c3c28 : 0x263238;
    const deskTrim = roomType === 'library' ? 0x6e4e3a : roomType === 'cafe' ? 0x80563b : 0x455a64;
    const chairColor = roomType === 'library' ? 0x6b2f2f : roomType === 'cafe' ? 0x7c4d25 : 0x1e3a42;

    const deskConfigs = [
      { id: 'A', x: 225, y: 185, w: 180, h: 66, label: 'Meja A' },
      { id: 'B', x: 515, y: 185, w: 180, h: 66, label: 'Meja B' },
      { id: 'C', x: 785, y: 185, w: 145, h: 66, label: 'Meja Riset C' },
      { id: 'D', x: 225, y: 465, w: 180, h: 66, label: 'Meja D' },
      { id: 'E', x: 515, y: 465, w: 180, h: 66, label: 'Meja Kolab E' },
      { id: 'F', x: 785, y: 465, w: 145, h: 66, label: 'Meja Diskusi F' },
    ];

    deskConfigs.forEach((d) => {
      const gfx = this.add.graphics();
      gfx.fillStyle(0x000000, 0.32);
      gfx.fillRect(d.x - d.w / 2 + 5, d.y - d.h / 2 + 7, d.w, d.h);

      const seatTopY = d.y - d.h / 2 - 22;
      const seatBottomY = d.y + d.h / 2 + 22;

      const seatPositions = [
        { id: `${d.id}-1`, x: d.x - 36, y: seatBottomY, side: 'bottom' },
        { id: `${d.id}-2`, x: d.x + 36, y: seatTopY, side: 'top' },
      ];

      seatPositions.forEach((sp) => {
        gfx.fillStyle(chairColor, 1);
        gfx.fillRect(sp.x - 13, sp.y - 10, 26, 20);
        gfx.lineStyle(2, 0x1a1412, 0.8);
        gfx.strokeRect(sp.x - 13, sp.y - 10, 26, 20);
        gfx.fillStyle(0x2d1f18, 1);
        if (sp.side === 'bottom') {
          gfx.fillRect(sp.x - 13, sp.y + 7, 26, 5);
        } else {
          gfx.fillRect(sp.x - 13, sp.y - 12, 26, 5);
        }

        this.seats.push({
          id: sp.id,
          deskLabel: d.label,
          x: sp.x,
          y: sp.y,
        });
      });

      gfx.fillStyle(deskColor, 1);
      gfx.fillRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);
      gfx.lineStyle(2, deskTrim, 1);
      gfx.strokeRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);

      // Laptop
      gfx.fillStyle(0x18181b, 1);
      gfx.fillRect(d.x - 50, d.y - 10, 28, 18);
      gfx.fillStyle(roomType === 'lab' ? 0x34d399 : 0x38bdf8, 0.9);
      gfx.fillRect(d.x - 48, d.y - 8, 24, 14);

      // Notebook
      gfx.fillStyle(0xf5f5f4, 0.9);
      gfx.fillRect(d.x + 18, d.y - 12, 22, 16);
      gfx.fillStyle(0x94a3b8, 1);
      gfx.fillRect(d.x + 28, d.y - 12, 2, 16);

      // Mug
      gfx.fillStyle(0xfef3c7, 1);
      gfx.fillRect(d.x + 48, d.y - 6, 8, 10);
      gfx.fillStyle(0x78350f, 1);
      gfx.fillRect(d.x + 49, d.y - 5, 6, 4);

      // Lamp
      gfx.fillStyle(0x065f46, 1);
      gfx.fillRect(d.x - 8, d.y - 24, 16, 7);
      gfx.fillStyle(0xd97706, 1);
      gfx.fillRect(d.x - 1, d.y - 17, 3, 6);

      const lampLight = this.add.graphics();
      lampLight.fillStyle(0xfef08a, 0.11);
      lampLight.fillCircle(d.x, d.y - 8, 42);

      this.add
        .text(d.x, d.y + 18, d.label, {
          fontSize: '10px',
          color: '#e7e5e4',
          fontFamily: 'monospace',
          backgroundColor: 'rgba(17, 13, 12, 0.72)',
          padding: { x: 4, y: 1 },
          resolution: 2,
        })
        .setOrigin(0.5);

      this.createStaticObstacle(d.x, d.y, d.w, d.h);
    });
  }

  private generatePlayerTextures() {
    const drawFrame = (key: string, leftFootOffset: number, rightFootOffset: number, seated = false) => {
      if (this.textures.exists(key)) return;
      const g = this.add.graphics();

      g.fillStyle(0x0c0a09, 1);
      g.fillRect(6, 2, 20, 16);
      g.fillStyle(0xb45309, 1);
      g.fillRect(8, 3, 16, 7);
      g.fillStyle(0xf59e0b, 1);
      g.fillRect(8, 3, 16, 3);
      g.fillStyle(0xfde68a, 1);
      g.fillRect(8, 9, 16, 8);
      g.fillStyle(0x181414, 1);
      g.fillRect(11, 11, 3, 3);
      g.fillRect(18, 11, 3, 3);
      g.fillStyle(0xfb7185, 0.55);
      g.fillRect(9, 14, 2, 2);
      g.fillRect(21, 14, 2, 2);
      g.fillStyle(0x0c0a09, 1);
      g.fillRect(5, 17, 22, 11);
      g.fillStyle(0x059669, 1);
      g.fillRect(7, 18, 18, 9);
      g.fillStyle(0x34d399, 1);
      g.fillRect(12, 19, 8, 7);

      if (!seated) {
        g.fillStyle(0x1e293b, 1);
        g.fillRect(9, 27 + leftFootOffset, 5, 4);
        g.fillRect(18, 27 + rightFootOffset, 5, 4);
      }

      g.generateTexture(key, 32, 32);
      g.destroy();
    };

    drawFrame('pixelPlayer_idle', 0, 0, false);
    drawFrame('pixelPlayer_walk1', -2, 1, false);
    drawFrame('pixelPlayer_walk2', 1, -2, false);
    drawFrame('pixelPlayer_sit', 0, 0, true);
  }

  private createPlayerAvatar() {
    this.playerShadow = this.add.ellipse(480, 344, 22, 8, 0x000000, 0.45);

    this.player = this.physics.add.sprite(480, 330, 'pixelPlayer_idle');
    this.player.setCollideWorldBounds(true);
    this.player.setSize(20, 18);
    this.player.setOffset(6, 12);
    this.player.setDepth(15);
    this.playerShadow.setDepth(14);

    this.playerTag = this.add
      .text(480, 294, this.sceneData.playerName || 'Kamu', {
        fontSize: '11px',
        color: '#fef3c7',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        backgroundColor: 'rgba(24, 20, 20, 0.88)',
        padding: { x: 6, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.playerStatusTag = this.add
      .text(480, 277, `● ${this.sceneData.focusStatus}`, {
        fontSize: '9px',
        color: '#34d399',
        fontFamily: 'monospace',
        backgroundColor: 'rgba(17, 13, 12, 0.88)',
        padding: { x: 5, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(25);
  }

  private createPeers() {
    this.peerContainers.forEach((p) => {
      p.container.destroy();
      if (p.bubble) p.bubble.destroy();
    });
    this.peerContainers.clear();

    this.seats.forEach((s) => {
      s.occupiedBy = undefined;
    });

    const peers = this.sceneData.peers || [];
    const peerShirtColors = [0x2563eb, 0x9333ea, 0xdb2777, 0xd97706, 0x0891b2];
    const peerHairColors = [0x1c1917, 0x713f12, 0x451a03, 0x312e81, 0x7c2d12];

    peers.forEach((peer, index) => {
      const seat = this.seats[(index * 2 + 1) % this.seats.length];
      let px = peer.x || 220 + index * 140;
      let py = peer.y || 220;

      if (seat && !seat.occupiedBy) {
        seat.occupiedBy = peer.user_id;
        px = seat.x;
        py = seat.y - 4;
      }

      const container = this.add.container(px, py).setDepth(12);
      const shadow = this.add.ellipse(0, 12, 20, 7, 0x000000, 0.4);

      const shirtColor = peerShirtColors[index % peerShirtColors.length];
      const hairColor = peerHairColors[index % peerHairColors.length];

      const outline = this.add.rectangle(0, 0, 22, 24, 0x0c0a09);
      const hair = this.add.rectangle(0, -7, 18, 7, hairColor);
      const face = this.add.rectangle(0, -1, 18, 7, 0xfde68a);
      const eye1 = this.add.rectangle(-4, -1, 2.5, 2.5, 0x181414);
      const eye2 = this.add.rectangle(4, -1, 2.5, 2.5, 0x181414);
      const shirt = this.add.rectangle(0, 6, 18, 8, shirtColor);

      const nameText = this.add
        .text(0, -25, peer.full_name.split(' ')[0], {
          fontSize: '10px',
          color: '#f5efe6',
          fontFamily: 'monospace',
          fontStyle: 'bold',
          backgroundColor: 'rgba(20, 17, 16, 0.88)',
          padding: { x: 5, y: 1 },
          resolution: 2,
        })
        .setOrigin(0.5);

      const statusText = this.add
        .text(0, -13, `● ${peer.status === 'studying' ? 'Fokus' : 'Break'}`, {
          fontSize: '8px',
          color: peer.status === 'studying' ? '#34d399' : '#fbbf24',
          fontFamily: 'monospace',
          resolution: 2,
        })
        .setOrigin(0.5);

      container.add([shadow, outline, hair, face, eye1, eye2, shirt, nameText, statusText]);

      outline.setInteractive({ useHandCursor: true });
      outline.on('pointerover', () => outline.setStrokeStyle(2, 0xf59e0b));
      outline.on('pointerout', () => outline.setStrokeStyle(0));
      outline.on('pointerdown', () => this.game.events.emit('peer-clicked', peer));

      this.peerContainers.set(peer.user_id, { container, baseY: py, peer });
    });
  }

  private createInteractPrompt() {
    const bg = this.add.rectangle(0, 0, 164, 24, 0x181414, 0.96);
    bg.setStrokeStyle(2, 0xf59e0b);
    this.interactPromptText = this.add
      .text(0, 0, '[E] DUDUK BELAJAR', {
        fontSize: '10px',
        color: '#fbbf24',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        resolution: 2,
      })
      .setOrigin(0.5);

    this.interactPrompt = this.add
      .container(0, 0, [bg, this.interactPromptText])
      .setDepth(30)
      .setVisible(false);
  }

  private showPlayerBubble(text: string, durationMs = 4500) {
    if (this.playerBubble) {
      this.playerBubble.destroy();
      this.playerBubble = undefined;
    }
    if (this.playerBubbleTimer) {
      this.playerBubbleTimer.remove(false);
    }

    const displayTxt = text.length > 38 ? text.slice(0, 37) + '…' : text;
    const txtObj = this.add
      .text(0, 0, displayTxt, {
        fontSize: '11px',
        color: '#181414',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        resolution: 2,
      })
      .setOrigin(0.5);

    const padW = Math.max(48, txtObj.width + 18);
    const padH = 26;

    const bubbleBg = this.add.rectangle(0, 0, padW, padH, 0xfef3c7, 0.98);
    bubbleBg.setStrokeStyle(2, 0x181414);
    const tail = this.add.triangle(0, padH / 2 + 4, -5, 0, 5, 0, 0, 6, 0xfef3c7);

    this.playerBubble = this.add
      .container(this.player.x, this.player.y - 66, [tail, bubbleBg, txtObj])
      .setDepth(40);

    this.playerBubbleTimer = this.time.delayedCall(durationMs, () => {
      if (this.playerBubble) {
        this.playerBubble.destroy();
        this.playerBubble = undefined;
      }
    });
  }

  private triggerRandomPeerBubble() {
    const entries = Array.from(this.peerContainers.values());
    if (entries.length === 0) return;

    const chosen = entries[Math.floor(Math.random() * entries.length)];
    if (!chosen || !chosen.container.active) return;

    if (chosen.bubble) {
      chosen.bubble.destroy();
    }

    const msg = AMBIENT_PEER_BUBBLES[Math.floor(Math.random() * AMBIENT_PEER_BUBBLES.length)];
    const txt = this.add
      .text(0, 0, msg, {
        fontSize: '10px',
        color: '#f5efe6',
        fontFamily: 'monospace',
        resolution: 2,
      })
      .setOrigin(0.5);

    const bg = this.add.rectangle(0, 0, txt.width + 14, 22, 0x1c1817, 0.94);
    bg.setStrokeStyle(1.5, 0x6b5a50);

    const bubble = this.add
      .container(chosen.container.x, chosen.container.y - 46, [bg, txt])
      .setDepth(35);

    chosen.bubble = bubble;

    this.time.delayedCall(4000, () => {
      if (bubble && bubble.active) bubble.destroy();
      if (chosen.bubble === bubble) chosen.bubble = undefined;
    });
  }

  private tryToggleSeat() {
    if (this.activeSeat) {
      const oldDesk = this.activeSeat.deskLabel;
      this.activeSeat = null;
      this.player.setTexture('pixelPlayer_idle');
      if (this.player.body) {
        (this.player.body as Phaser.Physics.Arcade.Body).enable = true;
      }
      this.game.events.emit('seat-changed', { seated: false, deskLabel: null, previousDesk: oldDesk });
      return;
    }

    if (this.nearbySeat) {
      this.activeSeat = this.nearbySeat;
      this.player.setVelocity(0, 0);
      this.player.setPosition(this.activeSeat.x, this.activeSeat.y - 4);
      this.player.setTexture('pixelPlayer_sit');
      if (this.player.body) {
        (this.player.body as Phaser.Physics.Arcade.Body).enable = false;
      }
      this.game.events.emit('seat-changed', {
        seated: true,
        deskLabel: this.activeSeat.deskLabel,
        seatId: this.activeSeat.id,
      });
    }
  }

  private createStaticObstacle(x: number, y: number, width: number, height: number) {
    const rect = this.add.rectangle(x, y, width, height, 0x000000, 0);
    this.physics.add.existing(rect, true);
    this.obstacles.add(rect);
    return rect;
  }

  update(time: number, delta: number) {
    if (!this.player || !this.cursors) return;

    // 1. Animate rain
    for (let i = 0; i < this.rainDrops.length; i++) {
      const r = this.rainDrops[i];
      r.gfx.y += r.speed;
      if (r.gfx.y > r.maxY) r.gfx.y = r.minY;
    }

    // 2. Peer breathing
    let idx = 0;
    this.peerContainers.forEach((p) => {
      p.container.y = p.baseY + Math.sin(time / 650 + idx * 1.4) * 1.3;
      idx++;
    });

    const typing = this.isTypingInHtmlInput();

    // 3. Emotes 1-4
    if (!typing && this.wasdKeys) {
      if (Phaser.Input.Keyboard.JustDown(this.wasdKeys.emote1)) {
        this.showPlayerBubble('👋 Halo semua!', 3200);
        this.game.events.emit('emote-triggered', '👋 Halo semua!');
      } else if (Phaser.Input.Keyboard.JustDown(this.wasdKeys.emote2)) {
        this.showPlayerBubble('☕ Ngopi dulu!', 3200);
        this.game.events.emit('emote-triggered', '☕ Ngopi dulu!');
      } else if (Phaser.Input.Keyboard.JustDown(this.wasdKeys.emote3)) {
        this.showPlayerBubble('🔥 Gas fokus!', 3200);
        this.game.events.emit('emote-triggered', '🔥 Gas fokus!');
      } else if (Phaser.Input.Keyboard.JustDown(this.wasdKeys.emote4)) {
        this.showPlayerBubble('💡 Aha! Ketemu!', 3200);
        this.game.events.emit('emote-triggered', '💡 Aha! Ketemu!');
      }
    }

    // 4. Interact key [E]
    if (this.interactCooldown > 0) this.interactCooldown -= delta;
    if (
      !typing &&
      this.wasdKeys &&
      Phaser.Input.Keyboard.JustDown(this.wasdKeys.interact) &&
      this.interactCooldown <= 0
    ) {
      this.interactCooldown = 250;
      this.tryToggleSeat();
    }

    // 5. Movement
    const speed = 175;
    let vx = 0;
    let vy = 0;

    if (!typing) {
      if (this.cursors.left.isDown || this.wasdKeys?.left.isDown) {
        vx = -speed;
        this.facing = 'left';
      } else if (this.cursors.right.isDown || this.wasdKeys?.right.isDown) {
        vx = speed;
        this.facing = 'right';
      }

      if (this.cursors.up.isDown || this.wasdKeys?.up.isDown) {
        vy = -speed;
        this.facing = 'up';
      } else if (this.cursors.down.isDown || this.wasdKeys?.down.isDown) {
        vy = speed;
        this.facing = 'down';
      }
    }

    if (this.activeSeat && (vx !== 0 || vy !== 0)) {
      this.tryToggleSeat();
    }

    if (!this.activeSeat) {
      if (vx !== 0 && vy !== 0) {
        vx *= 0.7071;
        vy *= 0.7071;
      }

      this.player.setVelocity(vx, vy);

      if (vx !== 0 || vy !== 0) {
        this.walkAnimTimer += delta;
        if (this.walkAnimTimer > 130) {
          this.walkAnimTimer = 0;
          this.walkFrame = (this.walkFrame + 1) % 2;
          this.player.setTexture(this.walkFrame === 0 ? 'pixelPlayer_walk1' : 'pixelPlayer_walk2');
        }
        this.player.setFlipX(this.facing === 'left');
      } else {
        this.player.setTexture('pixelPlayer_idle');
      }
    }

    // 6. Sync tags & speech bubble
    this.playerShadow.setPosition(this.player.x, this.player.y + 13);
    this.playerTag.setPosition(this.player.x, this.player.y - 26);
    this.playerStatusTag.setPosition(this.player.x, this.player.y - 42);
    if (this.playerBubble) {
      this.playerBubble.setPosition(this.player.x, this.player.y - 66);
    }

    // 7. Nearest chair prompt
    let closest: SeatSpot | null = null;
    let closestDist = 52;
    for (let i = 0; i < this.seats.length; i++) {
      const s = this.seats[i];
      if (s.occupiedBy) continue;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
      if (dist < closestDist) {
        closestDist = dist;
        closest = s;
      }
    }
    this.nearbySeat = closest;

    if (this.activeSeat) {
      this.interactPrompt.setVisible(true);
      this.interactPrompt.setPosition(this.player.x, this.player.y + 30);
      this.interactPromptText.setText('[E] BERDIRI');
    } else if (this.nearbySeat) {
      this.interactPrompt.setVisible(true);
      this.interactPrompt.setPosition(this.nearbySeat.x, this.nearbySeat.y - 28);
      this.interactPromptText.setText(`[E] DUDUK (${this.nearbySeat.deskLabel.toUpperCase()})`);
    } else {
      this.interactPrompt.setVisible(false);
    }

    // 8. Throttled ephemeral position event
    if (time - this.lastEmitTime > 100 && (vx !== 0 || vy !== 0)) {
      this.lastEmitTime = time;
      this.game.events.emit('player-moved', {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
      });
    }
  }
}
