import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  X,
  Trophy,
  Heart,
  Trees,
  Building2,
  Waves,
  Bomb,
} from 'lucide-react';
import { EvoraLogo } from './EvoraLogo';

type GameState = 'INTRO' | 'TITLE_MENU' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type Biome = 'hutan' | 'perkotaan' | 'pantai';
type ItemKind = 'kamera' | 'mic' | 'baju' | 'kalender' | 'kabel' | 'tiket' | 'bomb';

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  kind: ItemKind;
  size: number;
  rotation: number;
  spin: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface AmbientProp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  life: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

interface EventQuestGameProps {
  isOpen: boolean;
  bestScore: number;
  onClose: () => void;
  onCompleteRound: (score: number, maxCombo: number) => void;
}

const BIOME_META: Record<
  Biome,
  {
    label: string;
    subtitle: string;
    accent: string;
    bgBadge: string;
  }
> = {
  hutan: {
    label: 'Hutan Rimba',
    subtitle: 'Kunang-kunang & daun berkilau saat disentuh',
    accent: '#12BAAA',
    bgBadge: 'bg-[#E6F9F7] text-[#0F766E] border-[#12BAAA]/50',
  },
  perkotaan: {
    label: 'Kota Festival',
    subtitle: 'Lampu panggung & kembang api neon',
    accent: '#377EC0',
    bgBadge: 'bg-[#E8F5FA] text-[#1E3A8A] border-[#377EC0]/50',
  },
  pantai: {
    label: 'Pantai & Sungai',
    subtitle: 'Ombak biru & riak air interaktif',
    accent: '#0EA5E9',
    bgBadge: 'bg-[#E0F2FE] text-[#0369A1] border-[#38BDF8]/60',
  },
};

const ITEM_POINTS: Record<Exclude<ItemKind, 'bomb'>, number> = {
  kamera: 12,
  mic: 12,
  kalender: 15,
  baju: 10,
  kabel: 15,
  tiket: 20,
};

const ITEM_PARTICLE_COLORS: Record<ItemKind, string> = {
  kamera: '#377EC0',
  mic: '#F7891F',
  baju: '#F04F52',
  kalender: '#5460AC',
  kabel: '#12BAAA',
  tiket: '#FBDF54',
  bomb: '#F04F52',
};

function drawCuteItemIcon(
  ctx: CanvasRenderingContext2D,
  kind: ItemKind,
  timeSec: number
) {
  switch (kind) {
    case 'kamera': {
      // Cute retro blue EVORA camera
      ctx.fillStyle = '#377EC0';
      ctx.beginPath();
      ctx.roundRect(-20, -14, 40, 28, 7);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Viewfinder bump & red shutter
      ctx.fillStyle = '#5460AC';
      ctx.beginPath();
      ctx.roundRect(-9, -20, 18, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#F04F52';
      ctx.beginPath();
      ctx.roundRect(10, -18, 6, 4, 2);
      ctx.fill();

      // Mint band
      ctx.fillStyle = '#9FD2D6';
      ctx.fillRect(-18, -2, 36, 5);

      // Flash lamp
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.roundRect(-16, -11, 7, 5, 1.5);
      ctx.fill();

      // Lens
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(2, 1, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(2, 1, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#377EC0';
      ctx.beginPath();
      ctx.arc(2, 1, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-0.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mic': {
      // Cute stage microphone with coral/gold head
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-4, 0, 8, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mic ring collar
      ctx.fillStyle = '#FBDF54';
      ctx.fillRect(-5, -2, 10, 4);

      // Mic grille ball
      ctx.fillStyle = '#F7891F';
      ctx.beginPath();
      ctx.arc(0, -10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Cute grille lines
      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9, -10);
      ctx.lineTo(9, -10);
      ctx.moveTo(-7, -14);
      ctx.lineTo(7, -14);
      ctx.stroke();

      // Base mini stand
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.roundRect(-9, 15, 18, 4, 2);
      ctx.fill();
      break;
    }

    case 'kalender': {
      // Cute calendar card with spiral rings + yellow star
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-18, -15, 36, 32, 6);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#5460AC';
      ctx.stroke();

      // Top red-coral header
      ctx.fillStyle = '#F04F52';
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 10, [5, 5, 0, 0]);
      ctx.fill();

      // Ring clips
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.roundRect(-11, -19, 4, 7, 2);
      ctx.roundRect(7, -19, 4, 7, 2);
      ctx.fill();

      // Cute date grid & star mark
      ctx.fillStyle = '#9FD2D6';
      for (let gx = -11; gx <= 7; gx += 9) {
        ctx.fillRect(gx, 0, 5, 4);
      }
      ctx.fillStyle = '#377EC0';
      ctx.fillRect(-11, 7, 5, 4);
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.arc(5, 9, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'baju': {
      // Cute event crew t-shirt with sleeves & star badge
      ctx.fillStyle = '#F04F52';
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(-21, -8);
      ctx.lineTo(-16, 1);
      ctx.lineTo(-11, -2);
      ctx.lineTo(-11, 16);
      ctx.lineTo(11, 16);
      ctx.lineTo(11, -2);
      ctx.lineTo(16, 1);
      ctx.lineTo(21, -8);
      ctx.lineTo(10, -16);
      ctx.quadraticCurveTo(0, -10, -10, -16);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // White collar + yellow badge
      ctx.strokeStyle = '#FBDF54';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -14, 6, 0.15, Math.PI - 0.15);
      ctx.stroke();

      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.arc(0, 3, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'kabel': {
      // Cute coiled mint/teal audio cable + silver plug
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-2, 3, 12, 0, Math.PI * 1.65);
      ctx.stroke();

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#12BAAA';
      ctx.beginPath();
      ctx.arc(-2, 3, 12, 0, Math.PI * 1.65);
      ctx.stroke();

      ctx.strokeStyle = '#377EC0';
      ctx.beginPath();
      ctx.arc(-2, 3, 7, 0.4, Math.PI * 1.8);
      ctx.stroke();

      // Plug connector tip
      ctx.fillStyle = '#5460AC';
      ctx.beginPath();
      ctx.roundRect(6, -16, 9, 10, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.roundRect(9, -22, 3, 7, 1);
      ctx.fill();
      break;
    }

    case 'tiket': {
      // Cute notched golden VIP ticket
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.roundRect(-20, -12, 40, 24, 5);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Side ticket notches
      ctx.fillStyle = '#F7891F';
      ctx.beginPath();
      ctx.arc(-20, 0, 4, -Math.PI / 2, Math.PI / 2);
      ctx.arc(20, 0, 4, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.fill();

      // Dashed stub line & VIP star
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.lineTo(8, 10);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#377EC0';
      ctx.beginPath();
      ctx.arc(-5, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bomb': {
      // Ranjau Bom hazard: spiked dark mine with pulsing red halo & fizzing spark
      const pulse = 0.55 + Math.sin(timeSec * 10) * 0.35;
      ctx.fillStyle = `rgba(240, 79, 82, ${pulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(0, 2, 24, 0, Math.PI * 2);
      ctx.fill();

      // Spikes around mine
      ctx.fillStyle = '#334155';
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.save();
        ctx.translate(0, 2);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-3, -13);
        ctx.lineTo(0, -21);
        ctx.lineTo(3, -13);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Fuse & sparkling tip
      ctx.strokeStyle = '#F7891F';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, -12);
      ctx.quadraticCurveTo(14, -22, 18, -16);
      ctx.stroke();

      const sparkR = 3.8 + Math.sin(timeSec * 24) * 1.4;
      ctx.fillStyle = '#FBDF54';
      ctx.beginPath();
      ctx.arc(18, -16, sparkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F04F52';
      ctx.beginPath();
      ctx.arc(18, -16, sparkR * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Main dark bomb sphere
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 2, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#F04F52';
      ctx.stroke();

      // Gloss + angry warning 'X'
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(-5, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FBDF54';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 8);
      ctx.moveTo(4, 0);
      ctx.lineTo(-4, 8);
      ctx.stroke();
      break;
    }
  }
}

export const EventQuestGame: React.FC<EventQuestGameProps> = ({
  isOpen,
  bestScore,
  onClose,
  onCompleteRound,
}) => {
  const [gameState, setGameState] = useState<GameState>('INTRO');
  const [biome, setBiome] = useState<Biome>('pantai');
  const [countdownNum, setCountdownNum] = useState(3);
  const [hudScore, setHudScore] = useState(0);
  const [hudCombo, setHudCombo] = useState(0);
  const [hudMaxCombo, setHudMaxCombo] = useState(0);
  const [hudTime, setHudTime] = useState(40);
  const [hudLives, setHudLives] = useState(3);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const biomeRef = useRef<Biome>(biome);
  biomeRef.current = biome;

  const simRef = useRef({
    playerX: 340,
    playerW: 92,
    squash: 1,
    dashTimer: 0,
    invulnTimer: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    timeLeft: 40,
    spawnTimer: 0.35,
    shake: 0,
    items: [] as FallingItem[],
    particles: [] as Particle[],
    ripples: [] as WaterRipple[],
    ambients: Array.from({ length: 14 }, (_, i) => ({
      x: (i * 53) % 680,
      y: 70 + ((i * 41) % 340),
      vx: 14 + (i % 4) * 6,
      vy: (i % 2 === 0 ? 1 : -1) * 8,
      phase: i * 0.7,
      size: 2.5 + (i % 3),
    })) as AmbientProp[],
    texts: [] as FloatingText[],
    heldKeys: {} as Record<string, boolean>,
    pointerX: null as number | null,
    reported: false,
  });

  const playTone = useCallback(
    (freq: number, duration: number, type: OscillatorType = 'triangle') => {
      if (muted) return;
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.11, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // Ignore audio errors in restricted environments
      }
    },
    [muted]
  );

  // Opening arcade animation when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setGameState('TITLE_MENU');
      return;
    }
    setGameState('INTRO');
    const timer = window.setTimeout(() => {
      setGameState((prev) => (prev === 'INTRO' ? 'TITLE_MENU' : prev));
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const startRoundImmediate = useCallback(() => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.width : 680;
    simRef.current = {
      ...simRef.current,
      playerX: width / 2,
      playerW: 92,
      squash: 1,
      dashTimer: 0,
      invulnTimer: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: 3,
      timeLeft: 40,
      spawnTimer: 0.25,
      shake: 0,
      items: [],
      particles: [],
      ripples: [],
      texts: [],
      heldKeys: {},
      pointerX: null,
      reported: false,
    };
    setHudScore(0);
    setHudCombo(0);
    setHudMaxCombo(0);
    setHudLives(3);
    setHudTime(40);
    setGameState('PLAYING');
    playTone(587.33, 0.14);
  }, [playTone]);

  const launchWithCountdown = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      startRoundImmediate();
      return;
    }
    setCountdownNum(3);
    setGameState('COUNTDOWN');
    playTone(440, 0.08);
  }, [playTone, startRoundImmediate]);

  useEffect(() => {
    if (gameState !== 'COUNTDOWN') return;
    const timer = window.setTimeout(() => {
      if (countdownNum <= 1) {
        startRoundImmediate();
      } else {
        setCountdownNum((c) => c - 1);
        playTone(523.25, 0.08);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [gameState, countdownNum, startRoundImmediate, playTone]);

  const spawnInteractiveBiomeBurst = useCallback(
    (x: number, y: number) => {
      const sim = simRef.current;
      const activeBiome = biomeRef.current;
      if (activeBiome === 'pantai') {
        sim.ripples.push({ x, y, radius: 8, life: 0.7 });
        for (let i = 0; i < 6; i++) {
          sim.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 120,
            vy: -40 - Math.random() * 80,
            life: 0.5,
            maxLife: 0.5,
            size: 3.5,
            color: i % 2 === 0 ? '#FFFFFF' : '#9FD2D6',
          });
        }
      } else if (activeBiome === 'hutan') {
        for (let i = 0; i < 8; i++) {
          sim.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 140,
            vy: -50 - Math.random() * 90,
            life: 0.65,
            maxLife: 0.65,
            size: 4,
            color: i % 2 === 0 ? '#FBDF54' : '#34D399',
          });
        }
      } else {
        for (let i = 0; i < 9; i++) {
          sim.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 170,
            vy: (Math.random() - 0.5) * 160,
            life: 0.55,
            maxLife: 0.55,
            size: 4,
            color: ['#FBDF54', '#12BAAA', '#F04F52', '#377EC0'][i % 4],
          });
        }
      }
    },
    []
  );

  // Keyboard shortcuts & controls
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') {
        setBiome('hutan');
        return;
      }
      if (e.key === '2') {
        setBiome('perkotaan');
        return;
      }
      if (e.key === '3') {
        setBiome('pantai');
        return;
      }
      if (e.key === 'Escape') {
        setGameState((prev) =>
          prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev
        );
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && gameState === 'INTRO') {
        e.preventDefault();
        setGameState('TITLE_MENU');
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && gameState === 'TITLE_MENU') {
        e.preventDefault();
        launchWithCountdown();
        return;
      }
      if (e.key === ' ' && gameState === 'PLAYING') {
        e.preventDefault();
        if (simRef.current.dashTimer <= 0) {
          simRef.current.dashTimer = 0.2;
          playTone(660, 0.08, 'sine');
        }
      }
      simRef.current.heldKeys[e.key.toLowerCase()] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      simRef.current.heldKeys[e.key.toLowerCase()] = false;
    };

    const handleBlur = () => {
      simRef.current.heldKeys = {};
      simRef.current.pointerX = null;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isOpen, gameState, launchWithCountdown, playTone]);

  // 60fps Canvas Loop
  useEffect(() => {
    if (!isOpen) return;

    let animId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const sim = simRef.current;
        const activeBiome = biomeRef.current;

        // Animate ambient biome props even on title/intro
        for (const prop of sim.ambients) {
          prop.x += prop.vx * dt;
          prop.y += Math.sin(timeSec * 2 + prop.phase) * 14 * dt + prop.vy * dt * 0.25;
          if (prop.x > canvas.width + 20) prop.x = -20;
          if (prop.x < -20) prop.x = canvas.width + 20;
          if (prop.y > canvas.height - 60) prop.y = 70;
          if (prop.y < 50) prop.y = 320;
        }

        // Update ripples & ambient burst particles
        sim.ripples = sim.ripples
          .map((r) => ({ ...r, radius: r.radius + 54 * dt, life: r.life - dt }))
          .filter((r) => r.life > 0);

        if (gameState === 'PLAYING') {
          sim.timeLeft = Math.max(0, sim.timeLeft - dt);
          if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);

          if ((sim.timeLeft <= 0 || sim.lives <= 0) && !sim.reported) {
            sim.reported = true;
            setHudScore(sim.score);
            setHudMaxCombo(sim.maxCombo);
            setHudLives(sim.lives);
            setHudTime(Math.ceil(sim.timeLeft));
            setGameState('GAME_OVER');
            onCompleteRound(sim.score, sim.maxCombo);
            playTone(sim.lives > 0 ? 784 : 220, 0.28);
          }

          // Player Movement
          const speed = sim.dashTimer > 0 ? 790 : 460;
          if (sim.dashTimer > 0) sim.dashTimer = Math.max(0, sim.dashTimer - dt);

          const left = sim.heldKeys['arrowleft'] || sim.heldKeys['a'];
          const right = sim.heldKeys['arrowright'] || sim.heldKeys['d'];
          if (left) sim.playerX -= speed * dt;
          if (right) sim.playerX += speed * dt;
          if (sim.pointerX !== null) {
            sim.playerX += (sim.pointerX - sim.playerX) * Math.min(1, dt * 15);
          }
          sim.playerX = Math.max(
            sim.playerW / 2 + 10,
            Math.min(canvas.width - sim.playerW / 2 - 10, sim.playerX)
          );

          sim.squash += (1 - sim.squash) * Math.min(1, dt * 12);
          sim.shake = Math.max(0, sim.shake - dt * 32);

          // Spawn items + Ranjau Bom hazards
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            const elapsed = 40 - sim.timeLeft;
            const interval = Math.max(0.27, 0.7 - elapsed * 0.009);
            sim.spawnTimer = interval;

            const roll = Math.random();
            const bombChance = Math.min(0.32, 0.2 + elapsed * 0.0025);
            const goodKinds: Exclude<ItemKind, 'bomb'>[] = [
              'kamera',
              'mic',
              'kalender',
              'baju',
              'kabel',
              'tiket',
            ];
            const kind: ItemKind =
              roll < bombChance
                ? 'bomb'
                : goodKinds[Math.floor(Math.random() * goodKinds.length)];

            sim.items.push({
              x: 38 + Math.random() * (canvas.width - 76),
              y: -30,
              vy: 185 + elapsed * 4.2 + Math.random() * 68,
              kind,
              size: kind === 'bomb' ? 38 : 40,
              rotation: (Math.random() - 0.5) * 0.3,
              spin: (Math.random() - 0.5) * (kind === 'bomb' ? 1.8 : 0.9),
            });
          }

          // Update falling items & collisions
          const playerY = canvas.height - 64;
          const nextItems: FallingItem[] = [];
          for (const item of sim.items) {
            item.y += item.vy * dt;
            item.rotation += item.spin * dt;
            const dx = Math.abs(item.x - sim.playerX);
            const dy = Math.abs(item.y - playerY);

            if (dx < sim.playerW * 0.52 && dy < 34) {
              if (item.kind === 'bomb') {
                if (sim.invulnTimer <= 0) {
                  sim.combo = 0;
                  sim.lives = Math.max(0, sim.lives - 1);
                  sim.score = Math.max(0, sim.score - 25);
                  sim.shake = 16;
                  sim.squash = 0.72;
                  sim.invulnTimer = 0.65;
                  playTone(125, 0.24, 'sawtooth');
                  sim.texts.push({
                    x: item.x,
                    y: playerY - 26,
                    text: 'DUAR! -25 & -1 ♥',
                    life: 0.9,
                    color: '#F04F52',
                  });
                  for (let p = 0; p < 14; p++) {
                    const angle = (p / 14) * Math.PI * 2;
                    sim.particles.push({
                      x: item.x,
                      y: playerY - 6,
                      vx: Math.cos(angle) * (120 + Math.random() * 110),
                      vy: Math.sin(angle) * (100 + Math.random() * 100) - 40,
                      life: 0.55,
                      maxLife: 0.55,
                      size: 5,
                      color: p % 3 === 0 ? '#FBDF54' : p % 2 === 0 ? '#F04F52' : '#F7891F',
                    });
                  }
                }
              } else {
                sim.combo += 1;
                sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
                const mult = sim.combo >= 10 ? 3 : sim.combo >= 5 ? 2 : 1;
                const pts = ITEM_POINTS[item.kind] * mult;
                sim.score += pts;
                sim.squash = 1.24;
                playTone(460 + Math.min(420, sim.combo * 24), 0.1, 'triangle');
                sim.texts.push({
                  x: item.x,
                  y: playerY - 28,
                  text: `+${pts}${mult > 1 ? ` x${mult}` : ''}`,
                  life: 0.78,
                  color: '#1E3A8A',
                });
                for (let p = 0; p < 8; p++) {
                  sim.particles.push({
                    x: item.x,
                    y: playerY - 8,
                    vx: (Math.random() - 0.5) * 195,
                    vy: -65 - Math.random() * 135,
                    life: 0.48,
                    maxLife: 0.48,
                    size: 4.5,
                    color: ITEM_PARTICLE_COLORS[item.kind],
                  });
                }
              }
              continue;
            }

            if (item.y < canvas.height + 44) {
              nextItems.push(item);
            }
          }
          sim.items = nextItems;

          hudSyncAcc += dt;
          if (hudSyncAcc >= 0.08) {
            hudSyncAcc = 0;
            setHudScore(sim.score);
            setHudCombo(sim.combo);
            setHudLives(sim.lives);
            setHudTime(Math.ceil(sim.timeLeft));
          }
        }

        // Update particles & floating texts
        sim.particles = sim.particles
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            vy: p.vy + 310 * dt,
            life: p.life - dt,
          }))
          .filter((p) => p.life > 0);

        sim.texts = sim.texts
          .map((t) => ({ ...t, y: t.y - 44 * dt, life: t.life - dt }))
          .filter((t) => t.life > 0);

        // RENDER FRAME
        if (ctx) {
          ctx.save();
          if (sim.shake > 0) {
            ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
          }

          // 1. BIOME SKY & INTERACTIVE ENVIRONMENT
          if (activeBiome === 'hutan') {
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, '#7DD3C8');
            grad.addColorStop(0.55, '#D5F5EC');
            grad.addColorStop(1, '#A7F3D0');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sunbeams filtering through canopy
            ctx.fillStyle = 'rgba(251, 223, 84, 0.16)';
            ctx.beginPath();
            ctx.moveTo(90, 0);
            ctx.lineTo(175, 0);
            ctx.lineTo(310, canvas.height - 40);
            ctx.lineTo(180, canvas.height - 40);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(410, 0);
            ctx.lineTo(485, 0);
            ctx.lineTo(610, canvas.height - 40);
            ctx.lineTo(495, canvas.height - 40);
            ctx.closePath();
            ctx.fill();

            // Distant green forest hills
            ctx.fillStyle = '#34D399';
            ctx.beginPath();
            ctx.arc(150, canvas.height - 25, 165, Math.PI, 0);
            ctx.arc(480, canvas.height - 15, 210, Math.PI, 0);
            ctx.fill();

            // Stylized pine trees swaying gently
            const sway = Math.sin(timeSec * 1.6) * 4;
            for (const tx of [65, 145, 520, 605]) {
              ctx.fillStyle = '#78350F';
              ctx.fillRect(tx - 6, canvas.height - 96, 12, 60);
              ctx.fillStyle = '#0D9488';
              ctx.beginPath();
              ctx.moveTo(tx + sway, canvas.height - 185);
              ctx.lineTo(tx - 38, canvas.height - 96);
              ctx.lineTo(tx + 38, canvas.height - 96);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#12BAAA';
              ctx.beginPath();
              ctx.moveTo(tx + sway * 1.2, canvas.height - 220);
              ctx.lineTo(tx - 28, canvas.height - 142);
              ctx.lineTo(tx + 28, canvas.height - 142);
              ctx.closePath();
              ctx.fill();
            }

            // Ambient fireflies
            for (const prop of sim.ambients) {
              const glow = 0.45 + Math.sin(timeSec * 4 + prop.phase) * 0.4;
              ctx.fillStyle = `rgba(251, 223, 84, ${glow})`;
              ctx.beginPath();
              ctx.arc(prop.x, prop.y, prop.size + 1.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Mossy forest floor
            ctx.fillStyle = '#0F766E';
            ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
            ctx.fillStyle = '#12BAAA';
            ctx.fillRect(0, canvas.height - 40, canvas.width, 8);
          } else if (activeBiome === 'perkotaan') {
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, '#377EC0');
            grad.addColorStop(0.55, '#7FA9E3');
            grad.addColorStop(1, '#E8F5FA');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Sweeping stage spotlights
            const sweep1 = Math.sin(timeSec * 1.4) * 55;
            ctx.fillStyle = 'rgba(251, 223, 84, 0.14)';
            ctx.beginPath();
            ctx.moveTo(110, canvas.height - 40);
            ctx.lineTo(250 + sweep1, 0);
            ctx.lineTo(320 + sweep1, 0);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(159, 210, 214, 0.18)';
            ctx.beginPath();
            ctx.moveTo(570, canvas.height - 40);
            ctx.lineTo(390 - sweep1, 0);
            ctx.lineTo(460 - sweep1, 0);
            ctx.closePath();
            ctx.fill();

            // City buildings skyline
            const buildings = [
              { x: 18, w: 68, h: 170, c: '#5460AC' },
              { x: 96, w: 56, h: 130, c: '#377EC0' },
              { x: 162, w: 78, h: 195, c: '#475569' },
              { x: 254, w: 62, h: 145, c: '#5460AC' },
              { x: 425, w: 72, h: 185, c: '#475569' },
              { x: 506, w: 64, h: 140, c: '#377EC0' },
              { x: 580, w: 82, h: 172, c: '#5460AC' },
            ];
            for (const b of buildings) {
              const by = canvas.height - 40 - b.h;
              ctx.fillStyle = b.c;
              ctx.beginPath();
              ctx.roundRect(b.x, by, b.w, b.h, [6, 6, 0, 0]);
              ctx.fill();
              // Glowing pixel windows
              for (let wy = by + 16; wy < canvas.height - 62; wy += 22) {
                for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 18) {
                  const lit = Math.sin(wx * 0.3 + wy * 0.2 + Math.floor(timeSec * 0.8)) > -0.3;
                  ctx.fillStyle = lit ? '#FBDF54' : 'rgba(255,255,255,0.2)';
                  ctx.fillRect(wx, wy, 8, 10);
                }
              }
            }

            // Ambient city confetti/sparks
            for (const prop of sim.ambients) {
              ctx.fillStyle = prop.phase % 2 > 1 ? '#FBDF54' : '#FFFFFF';
              ctx.fillRect(prop.x, prop.y, prop.size, prop.size);
            }

            // Festival street floor
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
            ctx.fillStyle = '#FBDF54';
            for (let rx = 20; rx < canvas.width; rx += 56) {
              ctx.fillRect(rx, canvas.height - 22, 28, 5);
            }
          } else {
            // PANTAI & SUNGAI BIOME
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, '#38BDF8');
            grad.addColorStop(0.55, '#9FD2D6');
            grad.addColorStop(1, '#FEF3C7');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Warm sun & soft clouds
            ctx.fillStyle = '#FBDF54';
            ctx.beginPath();
            ctx.arc(575, 92, 30, 0, Math.PI * 2);
            ctx.fill();

            const cloudShift = (timeSec * 14) % (canvas.width + 160);
            ctx.fillStyle = 'rgba(255,255,255,0.82)';
            const cx1 = ((120 + cloudShift) % (canvas.width + 120)) - 60;
            ctx.beginPath();
            ctx.arc(cx1, 108, 22, 0, Math.PI * 2);
            ctx.arc(cx1 + 26, 104, 27, 0, Math.PI * 2);
            ctx.arc(cx1 + 52, 110, 20, 0, Math.PI * 2);
            ctx.fill();

            // Shimmering turquoise river/sea waves
            ctx.fillStyle = '#12BAAA';
            ctx.beginPath();
            ctx.moveTo(0, canvas.height - 82);
            for (let wx = 0; wx <= canvas.width; wx += 24) {
              const wy = canvas.height - 84 + Math.sin(wx * 0.04 + timeSec * 3.2) * 5;
              ctx.lineTo(wx, wy);
            }
            ctx.lineTo(canvas.width, canvas.height);
            ctx.lineTo(0, canvas.height);
            ctx.closePath();
            ctx.fill();

            // Swaying palm trees on shore corners
            for (const palm of [
              { x: 46, dir: 1 },
              { x: canvas.width - 48, dir: -1 },
            ]) {
              const palmSway = Math.sin(timeSec * 1.8) * 5;
              ctx.strokeStyle = '#92400E';
              ctx.lineWidth = 10;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(palm.x, canvas.height - 34);
              ctx.quadraticCurveTo(
                palm.x + palm.dir * 16,
                canvas.height - 115,
                palm.x + palm.dir * 24 + palmSway,
                canvas.height - 172
              );
              ctx.stroke();

              const topX = palm.x + palm.dir * 24 + palmSway;
              const topY = canvas.height - 172;
              ctx.fillStyle = '#10B981';
              for (const leafAng of [-2.4, -1.6, -0.8, 0.2, 0.9]) {
                ctx.save();
                ctx.translate(topX, topY);
                ctx.rotate(leafAng);
                ctx.beginPath();
                ctx.ellipse(22, 0, 24, 7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }

            // Sandy beach & wooden pier deck
            ctx.fillStyle = '#FDE68A';
            ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
            ctx.fillStyle = '#D97706';
            ctx.fillRect(0, canvas.height - 40, canvas.width, 7);

            // Ambient sea spray bubbles
            for (const prop of sim.ambients) {
              ctx.fillStyle = 'rgba(255,255,255,0.65)';
              ctx.beginPath();
              ctx.arc(prop.x, prop.y, prop.size, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Interactive Water Ripples (on click)
          for (const r of sim.ripples) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, r.life)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.45, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 2. FALLING CUTE ITEMS & RANJAU BOM HAZARDS
          for (const item of sim.items) {
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rotation);
            drawCuteItemIcon(ctx, item.kind, timeSec);
            ctx.restore();
          }

          // 3. PARTICLES
          for (const p of sim.particles) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // 4. PLAYER EVORA BASKET MASCOT
          const py = canvas.height - 62;
          const blinkHide = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 18) % 2 === 0;
          if (!blinkHide) {
            ctx.save();
            ctx.translate(sim.playerX, py);
            ctx.scale(sim.squash, 2 - sim.squash);

            // Cute cart shadow
            ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
            ctx.beginPath();
            ctx.ellipse(0, 22, sim.playerW * 0.45, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cart body
            ctx.fillStyle = sim.invulnTimer > 0 ? '#F04F52' : '#377EC0';
            ctx.beginPath();
            ctx.roundRect(-sim.playerW / 2, -16, sim.playerW, 36, 15);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();

            // Mint top rim
            ctx.fillStyle = '#9FD2D6';
            ctx.beginPath();
            ctx.roundRect(-sim.playerW / 2 + 6, -15, sim.playerW - 12, 7, 4);
            ctx.fill();

            // Cute expressive eyes
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(-15, 2, 4.5, 0, Math.PI * 2);
            ctx.arc(15, 2, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(-15, 2, 2.2, 0, Math.PI * 2);
            ctx.arc(15, 2, 2.2, 0, Math.PI * 2);
            ctx.fill();

            // Cute blush + smile
            ctx.fillStyle = '#FB7185';
            ctx.beginPath();
            ctx.arc(-24, 6, 3.2, 0, Math.PI * 2);
            ctx.arc(24, 6, 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 4, 5, 0.1, Math.PI - 0.1);
            ctx.stroke();

            if (sim.combo >= 5) {
              ctx.fillStyle = '#FBDF54';
              ctx.font = '700 12px "Pixelify Sans", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`STREAK x${sim.combo}!`, 0, -24);
            }
            ctx.restore();
          }

          // 5. FLOATING SCORE & BOMB TEXTS
          for (const t of sim.texts) {
            ctx.globalAlpha = Math.min(1, t.life * 1.4);
            ctx.fillStyle = t.color;
            ctx.font = '700 16px "Pixelify Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.strokeText(t.text, t.x, t.y);
            ctx.fillText(t.text, t.x, t.y);
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isOpen, gameState, onCompleteRound, playTone]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    spawnInteractiveBiomeBurst(pt.x, pt.y);
    if (gameState === 'PLAYING') {
      simRef.current.pointerX = pt.x;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const pt = getCanvasPoint(e);
    simRef.current.pointerX = pt.x;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/90 flex items-center justify-center p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="EVORA Quest Mini-Game"
    >
      <div className="relative w-full max-w-3xl aspect-[4/3] max-h-[88vh] rounded-[28px] overflow-hidden bg-[#E8F5FA] shadow-2xl border-4 border-white">
        {/* Interactive Biome Canvas Playfield */}
        <canvas
          ref={canvasRef}
          width={680}
          height={510}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            simRef.current.pointerX = null;
          }}
          className="w-full h-full block touch-none select-none cursor-crosshair"
        />

        {/* Minimal Perimeter HUD Overlay */}
        <div className="absolute inset-x-0 top-0 p-2.5 sm:p-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div className="px-3 py-1.5 rounded-xl bg-white/95 shadow-sm border border-[#9FD2D6] font-pixel text-xs sm:text-sm text-[#377EC0] tabular-nums">
              SKOR {hudScore}
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-[#FBDF54] shadow-sm font-pixel text-xs sm:text-sm text-slate-900 tabular-nums">
              x{hudCombo}
            </div>
            <div
              className="px-2.5 py-1.5 rounded-xl bg-white/95 shadow-sm border border-rose-200 flex items-center gap-1"
              aria-label={`Nyawa tersisa ${hudLives}`}
            >
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    idx < hudLives ? 'text-[#F04F52] fill-[#F04F52]' : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            {/* Switchable Biome Quick Chips */}
            <div className="hidden sm:flex items-center gap-1 bg-white/90 rounded-xl p-1 border border-[#9FD2D6]/70">
              {(
                [
                  { id: 'hutan', label: 'Hutan', Icon: Trees },
                  { id: 'perkotaan', label: 'Kota', Icon: Building2 },
                  { id: 'pantai', label: 'Pantai', Icon: Waves },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBiome(id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    biome === id
                      ? 'bg-[#377EC0] text-white'
                      : 'text-slate-600 hover:bg-[#E8F5FA]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {label}
                </button>
              ))}
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-white/95 shadow-sm border border-[#9FD2D6] font-pixel text-xs sm:text-sm text-[#F04F52] tabular-nums">
              {hudTime}s
            </div>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="w-9 h-9 rounded-xl bg-white/95 text-slate-700 shadow-sm flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {gameState === 'PLAYING' && (
              <button
                type="button"
                onClick={() => setGameState('PAUSED')}
                aria-label="Jeda game"
                className="w-9 h-9 rounded-xl bg-white/95 text-slate-700 shadow-sm flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup game"
              className="w-9 h-9 rounded-xl bg-slate-900 text-white shadow-sm flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* INTRO OPENING ANIMATION OVERLAY */}
        {gameState === 'INTRO' && (
          <div
            onClick={() => setGameState('TITLE_MENU')}
            className="absolute inset-0 z-30 bg-gradient-to-br from-[#377EC0] via-[#5460AC] to-[#1E3A8A] flex flex-col items-center justify-center p-6 text-center cursor-pointer animate-fade-in"
          >
            <div className="bg-white/95 rounded-[28px] px-7 py-6 shadow-2xl border-2 border-[#FBDF54] flex flex-col items-center gap-3 animate-bounce">
              <EvoraLogo size="md" showWordmark />
              <span className="font-pixel text-lg sm:text-xl text-[#377EC0] tracking-wider">
                MEMBUKA ARENA QUEST...
              </span>
            </div>
            <p className="mt-4 text-xs font-bold text-[#9FD2D6]">
              Ketuk atau tekan Spasi untuk lewati
            </p>
          </div>
        )}

        {/* 3-2-1 COUNTDOWN SHUTTER */}
        {gameState === 'COUNTDOWN' && (
          <div className="absolute inset-0 z-30 bg-[#0F172A]/45 backdrop-blur-[2px] flex flex-col items-center justify-center pointer-events-none">
            <div className="w-28 h-28 rounded-3xl bg-[#FBDF54] border-4 border-white shadow-2xl flex items-center justify-center animate-bounce">
              <span className="font-pixel text-6xl text-slate-900 tabular-nums">
                {countdownNum}
              </span>
            </div>
            <p className="mt-3 px-4 py-1.5 rounded-full bg-white/95 font-pixel text-sm text-[#377EC0] shadow">
              Siap tangkap perlengkapan event!
            </p>
          </div>
        )}

        {/* TITLE SCREEN + BIOME SELECTOR */}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#E8F5FA]/88 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 sm:p-6 text-center">
            <div className="max-w-lg w-full space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#377EC0] text-white text-xs font-extrabold">
                REKOR TERBAIK: {bestScore}
              </div>

              <h2 className="font-pixel text-3xl sm:text-4xl text-slate-900 leading-tight">
                EVORA: Event Quest!
              </h2>

              <p className="text-xs sm:text-sm font-bold text-slate-700 leading-relaxed">
                Tangkap <span className="text-[#377EC0]">Mic, Kamera, Kalender, Baju, Kabel, & Tiket</span> untuk poin beruntun. Hati-hati hindari{' '}
                <span className="inline-flex items-center gap-1 text-[#F04F52] font-extrabold">
                  <Bomb className="w-3.5 h-3.5" /> Ranjau Bom
                </span>{' '}
                (3 nyawa)!
              </p>

              {/* Interactive Biome Chooser */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(
                  [
                    { id: 'hutan', label: 'Hutan', Icon: Trees },
                    { id: 'perkotaan', label: 'Perkotaan', Icon: Building2 },
                    { id: 'pantai', label: 'Pantai / Sungai', Icon: Waves },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = biome === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setBiome(id);
                        spawnInteractiveBiomeBurst(340, 260);
                      }}
                      className={`p-2.5 rounded-2xl border-2 text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        active
                          ? 'bg-white border-[#377EC0] shadow-md scale-[1.02]'
                          : 'bg-white/75 border-[#9FD2D6]/60 hover:bg-white'
                      }`}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: BIOME_META[id].accent }}
                      />
                      <span className="text-[11px] font-extrabold text-slate-800">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] font-bold text-slate-600">
                Latar aktif: {BIOME_META[biome].label} — {BIOME_META[biome].subtitle}
              </p>

              <button
                type="button"
                onClick={launchWithCountdown}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#377EC0] hover:bg-[#5460AC] text-white font-pixel text-lg shadow-xl shadow-[#377EC0]/30 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-white" />
                Mulai Quest
              </button>

              <p className="text-[11px] font-bold text-slate-500">
                A/D atau Panah · Spasi Dash · Klik layar untuk efek latar · Tombol 1/2/3 ganti latar
              </p>
            </div>
          </div>
        )}

        {/* PAUSED MODAL */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-xs w-full text-center space-y-4 shadow-2xl">
              <h3 className="font-pixel text-2xl text-slate-900">Permainan Dijeda</h3>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setGameState('PLAYING')}
                  className="w-full py-3 rounded-xl bg-[#377EC0] text-white text-sm font-extrabold cursor-pointer"
                >
                  Lanjutkan
                </button>
                <button
                  type="button"
                  onClick={launchWithCountdown}
                  className="w-full py-3 rounded-xl bg-slate-100 text-slate-800 text-sm font-extrabold cursor-pointer"
                >
                  Ulangi Ronde
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 text-xs font-bold text-slate-500 cursor-pointer"
                >
                  Kembali ke EVORA
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER / ROUND SUMMARY */}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center p-4">
            <div className="bg-white rounded-[32px] p-6 sm:p-8 max-w-sm w-full text-center space-y-4 shadow-2xl border border-[#9FD2D6]">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FBDF54] text-slate-900 flex items-center justify-center">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#377EC0]">
                  {hudLives <= 0 ? 'Terkena Ranjau Bom!' : 'Ronde Selesai!'}
                </p>
                <h3 className="font-pixel text-3xl text-slate-900 mt-1 tabular-nums">
                  Skor: {hudScore}
                </h3>
                <p className="text-xs font-bold text-slate-600 mt-1 tabular-nums">
                  Streak Combo Tertinggi: {hudMaxCombo}x · Nyawa: {hudLives}/3
                </p>
              </div>

              {hudScore >= 100 && (
                <div className="p-3 rounded-2xl bg-[#E6F9F7] text-[#0F766E] text-xs font-extrabold">
                  Streak Harian Bertambah & Maskot Event Terbuka!
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={launchWithCountdown}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#377EC0] hover:bg-[#5460AC] text-white text-sm font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-extrabold cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
