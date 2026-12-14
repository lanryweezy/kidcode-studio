import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  Sparkles,
  ArrowRight,
  Play,
  RotateCcw,
  Gamepad2,
  Smartphone,
  Cpu,
  Box,
  PenTool,
  ShieldCheck,
  Check,
  GraduationCap,
  Layers,
  Lock,
  WifiOff,
  Compass,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { AppMode } from '../types';
import { createNewProject } from '../services/storageService';
import { playSoundEffect } from '../services/soundService';
import { VideoModal } from './VideoModal';
import { getSpriteById } from '../services/svgSpriteLibrary';

interface DemoBlock {
  id: string;
  action: 'move' | 'jump' | 'spin' | 'scene' | 'star';
  label: string;
  color: string;
}

const DEMO_PALETTE: Omit<DemoBlock, 'id'>[] = [
  { action: 'move', label: 'Move Forward 40 steps', color: 'bg-blue-500 border-blue-400' },
  { action: 'jump', label: 'Boost Jump Up', color: 'bg-emerald-500 border-emerald-400' },
  { action: 'spin', label: 'Do a 360 Spin', color: 'bg-violet-500 border-violet-400' },
  { action: 'scene', label: 'Switch World Theme', color: 'bg-amber-500 border-amber-400' },
  { action: 'star', label: 'Collect Power Star', color: 'bg-rose-500 border-rose-400' },
];

const DEMO_SCENES = [
  {
    name: 'Deep Space',
    bg: 'from-slate-950 via-indigo-950 to-violet-950',
    ground: 'bg-indigo-500/30 border-indigo-400/40',
  },
  {
    name: 'Sunny Meadow',
    bg: 'from-sky-500 via-sky-400 to-emerald-300',
    ground: 'bg-emerald-600/80 border-emerald-400',
  },
  {
    name: 'Ocean Reef',
    bg: 'from-cyan-900 via-teal-800 to-blue-900',
    ground: 'bg-teal-500/40 border-teal-300/50',
  },
];

const STUDIOS = [
  {
    mode: AppMode.GAME,
    title: '2D & 3D Game Studio',
    tagline: 'Build platformers, space adventures, and 3D worlds',
    description:
      'Snap motion, gravity, enemies, particle FX, and custom SVG or pixel sprites together. Test with keyboard or touch controls and export a playable HTML5 game.',
    icon: Gamepad2,
    accent: 'from-violet-600 to-indigo-600',
    badge: 'Most Popular',
  },
  {
    mode: AppMode.APP,
    title: 'Mobile App Designer',
    tagline: 'Design real multi-screen apps kids can tap',
    description:
      'Create interactive buttons, habit trackers, quizzes, text inputs, progress bars, and alerts inside a live mobile preview with clean block logic.',
    icon: Smartphone,
    accent: 'from-emerald-600 to-teal-600',
    badge: 'UI & Logic',
  },
  {
    mode: AppMode.HARDWARE,
    title: 'Circuit & Hardware Lab',
    tagline: 'Wire LEDs, sensors, motors, and LCD displays safely',
    description:
      'Drag real electronic parts onto a virtual Arduino workbench, wire pins visually, program loops and sensors, and watch live voltages and displays respond.',
    icon: Cpu,
    accent: 'from-amber-500 to-orange-600',
    badge: 'STEM Lab',
  },
  {
    mode: AppMode.MINECRAFT,
    title: 'Voxel World Builder',
    tagline: 'Code castles, pixel terrain, and 3D structures',
    description:
      'Use loops and coordinates to build giant voxel creations automatically, explore in 3D, and understand X-Y-Z spatial math visually.',
    icon: Box,
    accent: 'from-lime-600 to-emerald-600',
    badge: '3D Math',
  },
  {
    mode: AppMode.CAD,
    title: '3D CAD & SVG Art Studio',
    tagline: 'Draw crisp vector sprites and 3D printable parts',
    description:
      'Create custom SVG characters, pixel animations, and 3D geometric models with STL/OBJ/GLTF export ready for classrooms and makerspaces.',
    icon: PenTool,
    accent: 'from-pink-600 to-rose-600',
    badge: 'Create & Export',
  },
];

const LandingPage: React.FC = () => {
  const setShowLanding = useStore((s) => s.setShowLanding);
  const setShowHome = useStore((s) => s.setShowHome);
  const setShowGallery = useStore((s) => s.setShowGallery);
  const setShowPricing = useStore((s) => s.setShowPricing);
  const setProject = useStore((s) => s.setProject);
  const setMode = useStore((s) => s.setMode);

  const [showVideo, setShowVideo] = useState(false);

  // Interactive hero playground state
  const [demoBlocks, setDemoBlocks] = useState<DemoBlock[]>([
    { id: 'd1', ...DEMO_PALETTE[0] },
    { id: 'd2', ...DEMO_PALETTE[1] },
    { id: 'd3', ...DEMO_PALETTE[4] },
  ]);
  const [isRunningDemo, setIsRunningDemo] = useState(false);
  const [activeBlockIdx, setActiveBlockIdx] = useState<number | null>(null);
  const [heroX, setHeroX] = useState(18);
  const [heroY, setHeroY] = useState(0);
  const [heroRot, setHeroRot] = useState(0);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [stars, setStars] = useState(0);
  const [statusNote, setStatusNote] = useState('Click blocks below or press Run Blocks to see code come alive.');
  const runCancelRef = useRef(false);

  const rocketSprite = getSpriteById('rocket');
  const starSprite = getSpriteById('star');

  useEffect(() => {
    return () => {
      runCancelRef.current = true;
    };
  }, []);

  const handleLaunchHome = () => {
    playSoundEffect('powerup');
    setShowLanding(false);
    setShowHome(true);
  };

  const handleOpenGallery = () => {
    playSoundEffect('click');
    setShowLanding(false);
    setShowGallery(true);
  };

  const handleLaunchStudioMode = (targetMode: AppMode) => {
    playSoundEffect('powerup');
    setShowLanding(false);
    setShowHome(false);
    if (targetMode === AppMode.CAD) {
      setMode(AppMode.CAD);
      return;
    }
    const project = createNewProject(targetMode);
    setProject(project);
  };

  const addDemoBlock = (template: Omit<DemoBlock, 'id'>) => {
    if (demoBlocks.length >= 6) return;
    playSoundEffect('click');
    setDemoBlocks((prev) => [...prev, { ...template, id: `d-${Date.now()}-${Math.random()}` }]);
  };

  const removeDemoBlock = (id: string) => {
    playSoundEffect('click');
    setDemoBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const resetDemo = () => {
    runCancelRef.current = true;
    setIsRunningDemo(false);
    setActiveBlockIdx(null);
    setHeroX(18);
    setHeroY(0);
    setHeroRot(0);
    setSceneIdx(0);
    setStars(0);
    setStatusNote('Stage reset! Add blocks and press Run Blocks.');
  };

  const runDemoBlocks = async () => {
    if (isRunningDemo || demoBlocks.length === 0) return;
    runCancelRef.current = false;
    setIsRunningDemo(true);
    setHeroX(18);
    setHeroY(0);
    setHeroRot(0);
    setStatusNote('Running your blocks...');

    let currentX = 18;
    let currentRot = 0;

    for (let i = 0; i < demoBlocks.length; i++) {
      if (runCancelRef.current) break;
      const block = demoBlocks[i];
      setActiveBlockIdx(i);

      if (block.action === 'move') {
        playSoundEffect('click');
        currentX = Math.min(76, currentX + 18);
        setHeroX(currentX);
        setStatusNote('Step ' + (i + 1) + ': Rocket glided forward!');
      } else if (block.action === 'jump') {
        playSoundEffect('jump');
        setHeroY(54);
        setStatusNote('Step ' + (i + 1) + ': Rocket boosted into the air!');
        await new Promise((r) => setTimeout(r, 340));
        if (!runCancelRef.current) setHeroY(0);
      } else if (block.action === 'spin') {
        playSoundEffect('powerup');
        currentRot += 360;
        setHeroRot(currentRot);
        setStatusNote('Step ' + (i + 1) + ': Full 360-degree spin!');
      } else if (block.action === 'scene') {
        playSoundEffect('click');
        setSceneIdx((prev) => (prev + 1) % DEMO_SCENES.length);
        setStatusNote('Step ' + (i + 1) + ': Switched to a brand new world!');
      } else if (block.action === 'star') {
        playSoundEffect('coin');
        setStars((prev) => prev + 1);
        setStatusNote('Step ' + (i + 1) + ': Collected a Power Star (+10 XP)!');
      }

      await new Promise((r) => setTimeout(r, 460));
    }

    if (!runCancelRef.current) {
      setActiveBlockIdx(null);
      setIsRunningDemo(false);
      setStatusNote('Awesome! You just ran ' + demoBlocks.length + ' real logic blocks. Ready to build your own game?');
    }
  };

  const currentScene = DEMO_SCENES[sceneIdx];

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans overflow-x-hidden">
      {/* STICKY NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="KidCode Studio logo" className="w-9 h-9 rounded-xl shadow-md" />
            <div>
              <div className="font-black text-lg tracking-tight text-white leading-none">
                KidCode <span className="text-violet-400">Studio</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Ages 7-14 Creative Coding
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-300">
            <a href="#playground" className="hover:text-white transition-colors">
              Try Live
            </a>
            <a href="#studios" className="hover:text-white transition-colors">
              5 Studios
            </a>
            <a href="#parents" className="hover:text-white transition-colors">
              Parents &amp; Schools
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleOpenGallery}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
            >
              <Compass size={15} /> Showcase
            </button>
            <button
              onClick={handleLaunchHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/25 transition-all"
            >
              <Zap size={15} fill="currentColor" /> Launch Studio
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION + LIVE INTERACTIVE BLOCK PLAYGROUND */}
      <section id="playground" className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 overflow-hidden">
        <div className="absolute top-12 -left-32 w-96 h-96 bg-violet-600/20 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 -right-32 w-96 h-96 bg-indigo-600/20 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300 font-bold text-xs uppercase tracking-wider mb-6">
              <Sparkles size={14} /> Built for Kids 7-14 &bull; Free Forever Starter
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.08] tracking-tight mb-6">
              Turn Screen Time into{' '}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                Real Games, Apps &amp; Circuits.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              KidCode Studio brings 5 creative STEM studios into one safe, local-first browser workspace. Kids snap visual logic blocks, draw crisp SVG and pixel art, simulate real electronics, and learn real programming concepts without frustration.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-8">
              <button
                onClick={handleLaunchHome}
                className="group px-7 py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-black text-base rounded-2xl shadow-xl shadow-violet-600/30 transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2.5"
              >
                <Zap size={20} fill="currentColor" />
                Start Building Free
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => setShowVideo(true)}
                className="px-6 py-4 bg-slate-900/80 border border-slate-700 hover:border-violet-400/60 text-white font-bold text-base rounded-2xl transition-all flex items-center gap-2.5"
              >
                <Play size={18} fill="currentColor" className="text-violet-400" />
                Watch Demo
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs font-semibold text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-emerald-400" /> No ads or account required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff size={15} className="text-sky-400" /> Works offline on Chromebooks &amp; tablets
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={15} className="text-violet-400" /> Built-in Parental AI Controls
              </span>
            </div>
          </div>

          {/* Right Interactive Live Playground Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-slate-900/90 border border-white/10 shadow-2xl overflow-hidden">
              {/* Mini Studio Topbar */}
              <div className="px-5 py-3.5 bg-slate-900 border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-bold text-slate-300">
                    Live Interactive Mini-Studio
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetDemo}
                    aria-label="Reset demo stage"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw size={13} /> Reset
                  </button>
                  <button
                    onClick={runDemoBlocks}
                    disabled={isRunningDemo || demoBlocks.length === 0}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Play size={13} fill="currentColor" />
                    {isRunningDemo ? 'Running...' : 'Run Blocks'}
                  </button>
                </div>
              </div>

              {/* Mini Stage Preview */}
              <div className={`relative h-52 bg-gradient-to-b ${currentScene.bg} transition-all duration-500 overflow-hidden`}>
                {/* Decorative stars in background */}
                <div className="absolute inset-0 opacity-40 pointer-events-none">
                  <div className="absolute top-6 left-12 w-1.5 h-1.5 rounded-full bg-white" />
                  <div className="absolute top-14 left-1/3 w-2 h-2 rounded-full bg-amber-200" />
                  <div className="absolute top-8 right-1/4 w-1.5 h-1.5 rounded-full bg-white" />
                  <div className="absolute top-20 right-16 w-2 h-2 rounded-full bg-sky-200" />
                </div>

                {/* HUD badges */}
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur-sm text-[11px] font-bold text-white border border-white/10">
                  World: {currentScene.name}
                </div>
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur-sm text-[11px] font-bold text-amber-300 border border-white/10 flex items-center gap-1.5">
                  {starSprite && <img src={starSprite.dataUri} alt="" className="w-4 h-4" />}
                  Stars: {stars}
                </div>

                {/* Animated SVG Hero Sprite */}
                <div
                  className="absolute bottom-9 transition-all duration-300 ease-out"
                  style={{
                    left: `${heroX}%`,
                    transform: `translateY(-${heroY}px) rotate(${heroRot}deg)`,
                  }}
                >
                  {rocketSprite && (
                    <img
                      src={rocketSprite.dataUri}
                      alt="Interactive rocket character"
                      className="w-16 h-16 drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
                    />
                  )}
                </div>

                {/* Ground */}
                <div className={`absolute bottom-0 inset-x-0 h-8 border-t ${currentScene.ground}`} />
              </div>

              {/* Mini Block Stack & Click-to-Add Palette */}
              <div className="p-4 sm:p-5 space-y-4">
                <p className="text-xs font-medium text-violet-200 bg-violet-500/10 border border-violet-500/20 rounded-xl px-3 py-2">
                  {statusNote}
                </p>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Your Script ({demoBlocks.length}/6 blocks)
                  </div>
                  <div className="space-y-1.5 min-h-[96px]">
                    {demoBlocks.length === 0 ? (
                      <div className="border border-dashed border-slate-700 rounded-xl p-4 text-center text-xs text-slate-500">
                        Tap any block below to snap it into your program.
                      </div>
                    ) : (
                      demoBlocks.map((block, idx) => (
                        <div
                          key={block.id}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold text-white transition-all ${block.color} ${
                            activeBlockIdx === idx ? 'ring-2 ring-white scale-[1.02] shadow-lg' : 'opacity-95'
                          }`}
                        >
                          <span>
                            {idx + 1}. {block.label}
                          </span>
                          <button
                            onClick={() => removeDemoBlock(block.id)}
                            aria-label={`Remove ${block.label}`}
                            className="p-1 rounded-md bg-black/20 hover:bg-black/35 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Tap a Block to Add
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DEMO_PALETTE.map((item) => (
                      <button
                        key={item.action}
                        onClick={() => addDemoBlock(item)}
                        disabled={demoBlocks.length >= 6}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 transition-colors"
                      >
                        <Plus size={12} className="text-violet-400" /> {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <VideoModal isOpen={showVideo} onClose={() => setShowVideo(false)} />

      {/* CAPABILITIES STRIP */}
      <section className="py-10 px-4 sm:px-6 border-y border-white/10 bg-slate-900/50">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-3xl font-black text-violet-400">5 Studios</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
              Game, App, Circuit, Voxel, CAD
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-emerald-400">SVG + Pixel</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
              Built-in Vector &amp; Sprite Tools
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-amber-400">100% Local</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
              Private Saves, Zero Ads
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-sky-400">HTML5 + STL</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
              Real Playable &amp; 3D Exports
            </div>
          </div>
        </div>
      </section>

      {/* FIVE STUDIOS SECTION */}
      <section id="studios" className="py-20 sm:py-28 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-4">
              <Layers size={14} /> Complete STEM Platform
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-4">
              Five Creative Studios. One Kid-Friendly Workspace.
            </h2>
            <p className="text-slate-300 text-base sm:text-lg">
              Kids outgrow single-purpose coding toys in weeks. KidCode Studio grows with them from their first bouncing rocket to custom SVG art, simulated Arduino circuits, and 3D CAD prints.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {STUDIOS.map((studio) => {
              const Icon = studio.icon;
              return (
                <div
                  key={studio.mode}
                  className="p-7 bg-slate-900/80 rounded-3xl border border-slate-800 hover:border-violet-500/50 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className={`w-13 h-13 p-3 rounded-2xl bg-gradient-to-br ${studio.accent} text-white shadow-lg group-hover:scale-105 transition-transform`}
                      >
                        <Icon size={26} />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-slate-300">
                        {studio.badge}
                      </span>
                    </div>
                    <h3 className="text-2xl font-black text-white mb-1.5">{studio.title}</h3>
                    <p className="text-xs font-bold text-violet-300 mb-3">{studio.tagline}</p>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">{studio.description}</p>
                  </div>
                  <button
                    onClick={() => handleLaunchStudioMode(studio.mode)}
                    className="w-full py-3 rounded-xl bg-white/5 hover:bg-violet-600 text-white font-bold text-sm border border-white/10 hover:border-violet-500 transition-all inline-flex items-center justify-center gap-2"
                  >
                    Open {studio.title} <ArrowRight size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOR PARENTS & SCHOOLS TRUST SECTION */}
      <section id="parents" className="py-20 sm:py-28 px-4 sm:px-6 bg-slate-900/50 border-y border-white/10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-4">
              <ShieldCheck size={14} /> Safety &amp; Learning First
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-5">
              Designed for Young Creators. Built for Parent &amp; School Peace of Mind.
            </h2>
            <p className="text-slate-300 leading-relaxed mb-8">
              We engineered KidCode Studio so children can explore real computer science and engineering independently while parents and teachers stay completely in control.
            </p>
            <div className="space-y-4">
              {[
                {
                  title: 'COPPA-Aligned & Local-First Privacy',
                  desc: 'Kids can start creating with zero account sign-up, zero ads, and zero third-party behavioral tracking. Projects save locally on their device.',
                },
                {
                  title: 'One-Click Parental Controls for AI',
                  desc: 'Parents and teachers can turn the AI Coding Helper on or off anytime inside Settings, and every AI prompt is filtered with strict age-appropriate safety rules.',
                },
                {
                  title: 'Grows From Beginner to Pro',
                  desc: 'Kid-Friendly Starter mode keeps the workspace calm with core click-to-add blocks, while older students can toggle on the full library, JavaScript view, and 3D CAD.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-1 p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">{item.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Classroom & STEM Outcomes Card */}
          <div className="p-8 rounded-3xl bg-slate-950 border border-slate-800 space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-violet-600/20 text-violet-400">
                <GraduationCap size={28} />
              </div>
              <div>
                <h3 className="text-xl font-black text-white">Real STEM Concepts Kids Master</h3>
                <p className="text-xs text-slate-400">Aligned with K-8 Computer Science fundamentals</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                'Loops, Events & Conditionals',
                'Variables & Coordinate Math',
                '2D/3D Physics & Collisions',
                'Digital & Analog Circuits',
                'Vector SVG & Pixel Animation',
                'Debugging & Code Review',
              ].map((skill) => (
                <div
                  key={skill}
                  className="px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm font-semibold text-slate-200 flex items-center gap-2"
                >
                  <Check size={14} className="text-violet-400 shrink-0" />
                  <span>{skill}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                onClick={handleLaunchHome}
                className="flex-1 py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm transition-colors"
              >
                Try Free in Browser
              </button>
              <button
                onClick={() => setShowPricing(true)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition-colors"
              >
                School &amp; Family Plans
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TRANSPARENT PRICING PREVIEW */}
      <section id="pricing" className="py-20 sm:py-28 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-4">
              Free to Start. Ready to Grow.
            </h2>
            <p className="text-slate-300">
              Every core coding studio is free forever. Families and schools can upgrade with a parental check when they want unlimited AI tutoring and pro exports.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Starter',
                price: '$0',
                period: 'forever',
                desc: 'All 5 creative studios, SVG & Pixel editors, and local project saves.',
                cta: 'Start Building Free',
                action: handleLaunchHome,
                featured: false,
              },
              {
                name: 'Maker Family',
                price: '$9',
                period: '/month',
                desc: 'Full AI Coding Tutor, AI SVG Sprite & 3D Generator, HTML5 game exports, and parental controls.',
                cta: 'View Family Plans',
                action: () => setShowPricing(true),
                featured: true,
              },
              {
                name: 'Schools & STEM Labs',
                price: 'Custom',
                period: 'per school',
                desc: 'Chromebook PWA deployment, zero student PII, 3D printing STL exports, and pilot onboarding.',
                cta: 'Explore School Pilot',
                action: () => setShowPricing(true),
                featured: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`p-7 rounded-3xl border flex flex-col justify-between ${
                  tier.featured
                    ? 'bg-gradient-to-b from-violet-950/80 to-slate-900 border-violet-500 shadow-2xl shadow-violet-600/20'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div>
                  <h3 className="text-xl font-black text-white mb-2">{tier.name}</h3>
                  <div className="flex items-baseline gap-1.5 mb-4">
                    <span className="text-4xl font-black text-white">{tier.price}</span>
                    <span className="text-sm text-slate-400">{tier.period}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">{tier.desc}</p>
                </div>
                <button
                  onClick={tier.action}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                    tier.featured
                      ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-lg'
                      : 'bg-white/10 hover:bg-white/15 text-white'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA & FOOTER */}
      <footer className="border-t border-white/10 bg-slate-950 pt-16 pb-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="rounded-3xl bg-gradient-to-r from-violet-600/20 via-indigo-600/20 to-fuchsia-600/20 border border-violet-500/30 p-8 sm:p-12 text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black mb-4">
              Ready to Build Your First Creation?
            </h2>
            <p className="text-slate-300 max-w-xl mx-auto mb-7">
              Jump straight into the block studio in your browser — no download, no sign-up wall, and no credit card needed.
            </p>
            <button
              onClick={handleLaunchHome}
              className="px-9 py-4 bg-white text-slate-950 hover:bg-slate-100 font-black text-base rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-xl inline-flex items-center gap-2.5"
            >
              Launch KidCode Studio <ArrowRight size={20} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 border-t border-white/10 pt-8">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="" className="w-6 h-6 rounded-md" />
              <span className="font-bold text-slate-200">KidCode Studio</span>
              <span>&bull; Street Heart Technologies</span>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Privacy Policy
              </a>
              <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                Terms of Service
              </a>
              <button onClick={() => setShowPricing(true)} className="hover:text-white transition-colors">
                Pricing &amp; Schools
              </button>
              <button onClick={handleOpenGallery} className="hover:text-white transition-colors">
                Project Showcase
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
