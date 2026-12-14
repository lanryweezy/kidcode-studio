import React, { useState, useRef, useEffect } from 'react';
import {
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
  chipClass: string;
  blockClass: string;
}

const DEMO_PALETTE: Omit<DemoBlock, 'id'>[] = [
  {
    action: 'move',
    label: 'Move Right 40',
    chipClass: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100',
    blockClass: 'bg-blue-600 border-blue-700 text-white',
  },
  {
    action: 'jump',
    label: 'Jump Up',
    chipClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    blockClass: 'bg-emerald-600 border-emerald-700 text-white',
  },
  {
    action: 'spin',
    label: 'Spin 360',
    chipClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
    blockClass: 'bg-indigo-600 border-indigo-700 text-white',
  },
  {
    action: 'scene',
    label: 'Switch World',
    chipClass: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
    blockClass: 'bg-amber-500 border-amber-600 text-slate-950',
  },
  {
    action: 'star',
    label: 'Collect Star',
    chipClass: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
    blockClass: 'bg-rose-600 border-rose-700 text-white',
  },
];

const DEMO_SCENES = [
  {
    name: 'Deep Space',
    sky: 'bg-[#111827]',
    ground: 'bg-slate-800 border-slate-700',
    accent: 'text-amber-300',
  },
  {
    name: 'Sunny Field',
    sky: 'bg-sky-400',
    ground: 'bg-emerald-600 border-emerald-700',
    accent: 'text-yellow-200',
  },
  {
    name: 'Coral Reef',
    sky: 'bg-teal-700',
    ground: 'bg-teal-900 border-teal-950',
    accent: 'text-cyan-200',
  },
];

const STUDIOS = [
  {
    mode: AppMode.GAME,
    title: 'Game Maker',
    tag: '2D & 3D Games',
    description:
      'Snap movement, gravity, enemies, particle FX, and custom SVG or pixel art together. Play immediately and export standalone HTML5 games.',
    icon: Gamepad2,
    iconBg: 'bg-indigo-600 text-white',
    borderAccent: 'hover:border-indigo-400',
  },
  {
    mode: AppMode.HARDWARE,
    title: 'Circuit Lab',
    tag: 'Virtual Arduino',
    description:
      'Place LEDs, RGB lights, buttons, motors, sensors, and LCD displays on a live breadboard workbench. Wire pins and test real circuit logic safely.',
    icon: Cpu,
    iconBg: 'bg-amber-500 text-slate-950',
    borderAccent: 'hover:border-amber-400',
  },
  {
    mode: AppMode.APP,
    title: 'App Designer',
    tag: 'Mobile UI',
    description:
      'Build working multi-screen phone apps with buttons, text inputs, toggles, progress bars, and alerts inside a live mobile preview.',
    icon: Smartphone,
    iconBg: 'bg-emerald-600 text-white',
    borderAccent: 'hover:border-emerald-400',
  },
  {
    mode: AppMode.MINECRAFT,
    title: 'Voxel Worlds',
    tag: '3D Block Coding',
    description:
      'Use loops and X-Y-Z coordinates to generate castles, pixel landscapes, and custom voxel creations in a real-time 3D viewport.',
    icon: Box,
    iconBg: 'bg-lime-600 text-white',
    borderAccent: 'hover:border-lime-500',
  },
  {
    mode: AppMode.CAD,
    title: '3D CAD & SVG Art',
    tag: 'Vector & 3D Print',
    description:
      'Draw clean SVG game characters, animate pixel frames, or sculpt 3D printable parts with STL, OBJ, and GLTF export for makerspaces.',
    icon: PenTool,
    iconBg: 'bg-rose-600 text-white',
    borderAccent: 'hover:border-rose-400',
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
  const [statusNote, setStatusNote] = useState('Click blocks to stack them, then press Run Blocks.');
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
    setStatusNote('Stage reset. Add blocks and press Run Blocks.');
  };

  const runDemoBlocks = async () => {
    if (isRunningDemo || demoBlocks.length === 0) return;
    runCancelRef.current = false;
    setIsRunningDemo(true);
    setHeroX(18);
    setHeroY(0);
    setHeroRot(0);
    setStatusNote('Running blocks...');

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
        setStatusNote(`Step ${i + 1}: Rocket moved right.`);
      } else if (block.action === 'jump') {
        playSoundEffect('jump');
        setHeroY(54);
        setStatusNote(`Step ${i + 1}: Rocket boosted upward.`);
        await new Promise((r) => setTimeout(r, 340));
        if (!runCancelRef.current) setHeroY(0);
      } else if (block.action === 'spin') {
        playSoundEffect('powerup');
        currentRot += 360;
        setHeroRot(currentRot);
        setStatusNote(`Step ${i + 1}: Full 360-degree spin.`);
      } else if (block.action === 'scene') {
        playSoundEffect('click');
        setSceneIdx((prev) => (prev + 1) % DEMO_SCENES.length);
        setStatusNote(`Step ${i + 1}: Switched stage world.`);
      } else if (block.action === 'star') {
        playSoundEffect('coin');
        setStars((prev) => prev + 1);
        setStatusNote(`Step ${i + 1}: Collected a star (+10 XP).`);
      }

      await new Promise((r) => setTimeout(r, 460));
    }

    if (!runCancelRef.current) {
      setActiveBlockIdx(null);
      setIsRunningDemo(false);
      setStatusNote(`Done. Ran ${demoBlocks.length} logic blocks.`);
    }
  };

  const currentScene = DEMO_SCENES[sceneIdx];

  return (
    <div
      className="min-h-screen bg-[#FAF9F5] text-slate-900 font-sans overflow-x-hidden"
      style={{
        backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* CLEAN STICKY HEADER */}
      <header className="sticky top-0 z-40 bg-[#FAF9F5]/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="KidCode Studio logo" className="w-9 h-9 rounded-lg border border-slate-900/15 shadow-xs" />
            <div>
              <div className="font-black text-lg tracking-tight text-slate-900 leading-none">
                KidCode Studio
              </div>
              <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                Coding &amp; Electronics Workbench
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#studios" className="hover:text-slate-950 transition-colors">
              Studios
            </a>
            <a href="#playground" className="hover:text-slate-950 transition-colors">
              Try Live
            </a>
            <a href="#parents" className="hover:text-slate-950 transition-colors">
              Parents &amp; Schools
            </a>
            <a href="#pricing" className="hover:text-slate-950 transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleOpenGallery}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors"
            >
              <Compass size={14} /> Showcase
            </button>
            <button
              onClick={handleLaunchHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 shadow-[0_2px_0_#0f172a] active:translate-y-[1px] active:shadow-none transition-all"
            >
              Launch Studio <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* HERO + LIVE WORKBENCH DEMO */}
      <section id="playground" className="pt-12 pb-16 sm:pt-16 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-md mb-5">
              Ages 7&ndash;14 &bull; Runs in Browser &bull; Free Starter
            </div>

            <h1 className="text-4xl sm:text-5xl font-black text-slate-950 leading-[1.06] tracking-tight mb-5">
              Build real games, circuits, and apps with blocks.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-7">
              A bright, hands-on creative workbench where kids code 2D &amp; 3D games, wire virtual Arduino circuits, design mobile apps, and draw SVG sprites &mdash; with zero ads and no account required to start.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-8">
              <button
                onClick={handleLaunchHome}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-black text-sm sm:text-base bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 shadow-[0_4px_0_#0f172a] active:translate-y-[2px] active:shadow-[0_2px_0_#0f172a] transition-all"
              >
                Start Coding Free <ArrowRight size={18} />
              </button>

              <button
                onClick={() => setShowVideo(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-bold text-sm sm:text-base bg-white hover:bg-slate-100 text-slate-900 border-2 border-slate-300 transition-colors"
              >
                <Play size={16} fill="currentColor" /> Watch Demo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-5 border-t border-slate-200 text-xs font-semibold text-slate-600">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                <span>COPPA-ready</span>
              </div>
              <div className="flex items-center gap-1.5">
                <WifiOff size={15} className="text-indigo-600 shrink-0" />
                <span>Works offline</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock size={15} className="text-amber-600 shrink-0" />
                <span>Zero ads</span>
              </div>
            </div>
          </div>

          {/* Real Bright Studio Preview Frame */}
          <div className="lg:col-span-7">
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[0_8px_0_#0f172a] overflow-hidden">
              {/* Studio Window Header */}
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 border border-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-emerald-500" />
                  <span className="ml-2 text-xs font-bold text-slate-600">
                    Rocket Launch &bull; Interactive Mini-Stage
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetDemo}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1 transition-colors"
                    title="Reset stage"
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                  <button
                    onClick={runDemoBlocks}
                    disabled={isRunningDemo || demoBlocks.length === 0}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white border border-slate-900 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Play size={12} fill="currentColor" /> {isRunningDemo ? 'Running...' : 'Run Blocks'}
                  </button>
                </div>
              </div>

              {/* Stage Monitor */}
              <div className={`relative h-52 sm:h-56 ${currentScene.sky} overflow-hidden transition-colors duration-500 border-b border-slate-200`}>
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/45 text-white text-[11px] font-bold">
                  World: {currentScene.name}
                </div>
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-black/45 text-amber-300 text-[11px] font-bold flex items-center gap-1.5">
                  {starSprite && <img src={starSprite.dataUri} alt="Star" className="w-4 h-4" />}
                  Stars: {stars}
                </div>

                {/* Collectible Star */}
                {starSprite && (
                  <img
                    src={starSprite.dataUri}
                    alt="Collectible star"
                    className="absolute right-[14%] bottom-16 w-9 h-9 opacity-95"
                  />
                )}

                {/* Player SVG Rocket */}
                <div
                  className="absolute bottom-11 transition-all duration-300 ease-out"
                  style={{
                    left: `${heroX}%`,
                    transform: `translateY(${-heroY}px) rotate(${heroRot}deg)`,
                  }}
                >
                  {rocketSprite && (
                    <img
                      src={rocketSprite.dataUri}
                      alt="Player rocket sprite"
                      className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                    />
                  )}
                </div>

                {/* Stage Ground */}
                <div className={`absolute bottom-0 inset-x-0 h-11 border-t-2 ${currentScene.ground}`} />
              </div>

              {/* Block Sequence Area */}
              <div className="p-4 bg-white">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Your Program ({demoBlocks.length}/6 blocks)
                  </span>
                  <span className="text-xs font-medium text-slate-500 truncate">{statusNote}</span>
                </div>

                <div className="space-y-1.5 mb-4 min-h-[104px] bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  {demoBlocks.length === 0 ? (
                    <div className="text-center py-6 text-xs font-medium text-slate-400">
                      Click any block chip below to add steps to your rocket.
                    </div>
                  ) : (
                    demoBlocks.map((b, idx) => (
                      <div
                        key={b.id}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${b.blockClass} ${
                          activeBlockIdx === idx ? 'ring-2 ring-slate-900 scale-[1.01]' : ''
                        }`}
                      >
                        <span>
                          {idx + 1}. {b.label}
                        </span>
                        <button
                          onClick={() => removeDemoBlock(b.id)}
                          aria-label={`Remove ${b.label}`}
                          className="p-0.5 rounded hover:bg-black/20 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PALETTE.map((tpl) => (
                    <button
                      key={tpl.action}
                      onClick={() => addDemoBlock(tpl)}
                      disabled={demoBlocks.length >= 6}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-40 ${tpl.chipClass}`}
                    >
                      <Plus size={12} /> {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FIVE WORKSHOPS SECTION */}
      <section id="studios" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">
                Five Creative Studios
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
                Pick a workbench and start making.
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Every studio shares the same visual block language, so skills learned in Game Maker carry straight into Circuit Lab and App Designer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STUDIOS.map((studio) => {
              const Icon = studio.icon;
              return (
                <div
                  key={studio.mode}
                  className={`bg-[#FAF9F5] border-2 border-slate-200 ${studio.borderAccent} rounded-2xl p-6 flex flex-col justify-between transition-all hover:shadow-md`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-11 h-11 rounded-xl ${studio.iconBg} flex items-center justify-center border border-slate-900/15`}>
                        <Icon size={22} />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-600">
                        {studio.tag}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mb-2">{studio.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6">{studio.description}</p>
                  </div>

                  <button
                    onClick={() => handleLaunchStudioMode(studio.mode)}
                    className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-900 hover:text-white text-slate-900 border-2 border-slate-900 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    Open {studio.title} <ArrowRight size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PARENTS & SCHOOLS TRUST SECTION */}
      <section id="parents" className="py-16 sm:py-20 px-4 sm:px-6 bg-[#F3F1EA] border-b border-slate-200">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
              For Parents &amp; Educators
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight mb-4">
              Calm, private, and safe by default.
            </h2>
            <p className="text-slate-600 text-base leading-relaxed mb-6">
              KidCode Studio stores projects locally on the child&apos;s device first, displays zero third-party ads, and puts parents in charge of AI tools and paid upgrades.
            </p>
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3">
              <GraduationCap size={20} className="text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700">
                <strong className="text-slate-900">Classroom &amp; STEM Club Ready:</strong> Works on Chromebooks, iPads, and desktops with Python &amp; JavaScript code export for older students.
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-3">
                <ShieldCheck size={18} />
              </div>
              <h3 className="font-bold text-slate-900 mb-1.5">Parental Gate &amp; AI Off Switch</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Paid plans require a parent math check, and the AI Coding Helper can be turned off completely anytime in Settings.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center mb-3">
                <Lock size={18} />
              </div>
              <h3 className="font-bold text-slate-900 mb-1.5">Local-First Privacy</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Kids can start coding without creating an account or sharing personal details. Full GDPR export and erase live inside Settings.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center mb-3">
                <WifiOff size={18} />
              </div>
              <h3 className="font-bold text-slate-900 mb-1.5">Reliable Offline Helper</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Even without cloud AI or Wi-Fi, the built-in helper explains blocks, finds unclosed loops, and generates starter game logic.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center mb-3">
                <PenTool size={18} />
              </div>
              <h3 className="font-bold text-slate-900 mb-1.5">Real SVG, Code &amp; 3D Exports</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Export crisp `.svg` sprites, standalone `.html` games, Python/JavaScript source code, and `.stl`/`.obj` 3D print files.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SIMPLE PRICING SECTION */}
      <section id="pricing" className="py-16 sm:py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">
                Simple Plans
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
                Start free. Upgrade only when ready.
              </h2>
            </div>
            <button
              onClick={() => setShowPricing(true)}
              className="self-start sm:self-auto px-4 py-2 rounded-lg text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors"
            >
              Compare Plans &amp; Annual Discount
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-[#FAF9F5] border-2 border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">Starter</h3>
                <div className="text-3xl font-black text-slate-950 mt-2 mb-4">
                  $0 <span className="text-sm font-semibold text-slate-500">/ forever</span>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-600 mb-6">
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> All 5 Studios (Game, Circuit, App, Voxel, CAD)</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Built-in SVG Vector &amp; Pixel Art Studio</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Local saves &amp; Offline Kid Helper</li>
                </ul>
              </div>
              <button
                onClick={handleLaunchHome}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border-2 border-slate-900 font-bold text-sm transition-colors"
              >
                Start Free Now
              </button>
            </div>

            <div className="bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-[0_6px_0_#0f172a] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-lg font-black text-slate-900">Maker Family</h3>
                  <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    Popular
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-950 mt-2 mb-1">
                  $9 <span className="text-sm font-semibold text-slate-500">/ month</span>
                </div>
                <p className="text-xs font-semibold text-emerald-700 mb-4">or $86/year (save 20%)</p>
                <ul className="space-y-2.5 text-sm text-slate-600 mb-6">
                  <li className="flex items-start gap-2"><Check size={16} className="text-indigo-600 shrink-0 mt-0.5" /> Everything in Starter</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-indigo-600 shrink-0 mt-0.5" /> Kid-Safe AI Tutor &amp; Auto-Debugger</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-indigo-600 shrink-0 mt-0.5" /> Playable HTML5 Game Export</li>
                </ul>
              </div>
              <button
                onClick={() => setShowPricing(true)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 font-bold text-sm transition-colors"
              >
                See Maker Plan
              </button>
            </div>

            <div className="bg-[#FAF9F5] border-2 border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">Inventor Pro</h3>
                <div className="text-3xl font-black text-slate-950 mt-2 mb-1">
                  $19 <span className="text-sm font-semibold text-slate-500">/ month</span>
                </div>
                <p className="text-xs font-semibold text-emerald-700 mb-4">or $182/year (save 20%)</p>
                <ul className="space-y-2.5 text-sm text-slate-600 mb-6">
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Everything in Maker Family</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> 3D CAD STL/OBJ/GLTF Print Export</li>
                  <li className="flex items-start gap-2"><Check size={16} className="text-emerald-600 shrink-0 mt-0.5" /> Up to 4 family profiles &amp; school pilots</li>
                </ul>
              </div>
              <button
                onClick={() => setShowPricing(true)}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border-2 border-slate-900 font-bold text-sm transition-colors"
              >
                See Pro &amp; Schools
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="py-10 px-4 sm:px-6 bg-[#FAF9F5] border-t border-slate-200">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="KidCode Studio" className="w-6 h-6 rounded-md" />
            <span className="text-slate-700 font-bold">KidCode Studio</span>
            <span>&bull; Creative coding for ages 7&ndash;14</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={handleLaunchHome} className="hover:text-slate-900 transition-colors">
              Launch Studio
            </button>
            <button onClick={handleOpenGallery} className="hover:text-slate-900 transition-colors">
              Showcase
            </button>
            <button onClick={() => setShowPricing(true)} className="hover:text-slate-900 transition-colors">
              Pricing
            </button>
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors">
              Privacy Policy
            </a>
            <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </footer>

      <VideoModal isOpen={showVideo} onClose={() => setShowVideo(false)} />
    </div>
  );
};

export default LandingPage;
