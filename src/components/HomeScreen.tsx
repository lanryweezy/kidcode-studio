import React from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from 'react-i18next';
import { AppMode, CircuitComponent } from '../types';
import { MODE_CONFIG, EXAMPLE_TEMPLATES } from '../constants';
import { STARTER_TEMPLATES } from '../constants/templates/starter';
import { createNewProject, getProjects, remixProject, deleteProject, SavedProject } from '../services/storageService';
import { generateModePlaceholder } from '../services/thumbnailGenerator';
import { playSoundEffect } from '../services/soundService';
import { trackFeatureUse } from '../services/kidcodeAnalytics';
import {
  Crown,
  FileCode,
  GitFork,
  Trash2,
  FolderOpen,
  Users,
  FolderPlus,
  Target,
  Settings,
  User,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { SkeletonCard } from './ui/Skeleton';
import { getStudios, Studio } from '../services/studioService';
import ChallengePanel from './ChallengePanel';
import { DailyChallenge } from '../constants/dailyChallenges';

interface StudioTileMeta {
  mode: AppMode;
  title: string;
  subtitle: string;
  accentBg: string;
  badgeText: string;
}

// Primary order: Game Maker, Circuit Lab, App Designer, Minecraft/Voxels, 3D CAD
const PRIMARY_STUDIOS: StudioTileMeta[] = [
  {
    mode: AppMode.GAME,
    title: 'Game Maker',
    subtitle: '2D & 3D games, sprites, physics, and HTML5 export',
    accentBg: 'bg-indigo-600 text-white',
    badgeText: '2D & 3D',
  },
  {
    mode: AppMode.HARDWARE,
    title: 'Circuit Lab',
    subtitle: 'Virtual Arduino, LEDs, motors, sensors & breadboards',
    accentBg: 'bg-amber-500 text-slate-950',
    badgeText: 'Electronics',
  },
  {
    mode: AppMode.APP,
    title: 'App Designer',
    subtitle: 'Interactive phone screens, buttons, inputs & logic',
    accentBg: 'bg-emerald-600 text-white',
    badgeText: 'Mobile UI',
  },
  {
    mode: AppMode.MINECRAFT,
    title: 'Voxel Worlds',
    subtitle: 'Code 3D block terrains, castles & Minecraft mods',
    accentBg: 'bg-lime-600 text-white',
    badgeText: 'Voxels',
  },
  {
    mode: AppMode.CAD,
    title: '3D CAD Studio',
    subtitle: 'Sculpt 3D parts and export STL/OBJ for 3D printing',
    accentBg: 'bg-rose-600 text-white',
    badgeText: '3D Print',
  },
];

const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const {
    userProfile,
    setShowPricing,
    setShowProfile,
    setProject,
    setMode,
    setShowGallery,
    setShowStudioManager,
    setShowSettings,
    setShowLanding,
  } = useStore();

  const [recentProjects, setRecentProjects] = React.useState(getProjects());
  const [userStudios, setUserStudios] = React.useState<Studio[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; name: string } | null>(null);
  const [loadingTemplate, setLoadingTemplate] = React.useState<string | null>(null);
  const [showChallenges, setShowChallenges] = React.useState(false);
  const [showAllProjects, setShowAllProjects] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 180);
    return () => clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    getStudios().then(setUserStudios);
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem('kidcode_has_visited', 'true');
    } catch {
      // ignore storage limits
    }
  }, []);

  const handleOpenStudio = React.useCallback(
    (targetMode: AppMode) => {
      trackFeatureUse(`open_studio_${targetMode}`);
      playSoundEffect('click');
      if (targetMode === AppMode.CAD) {
        useStore.getState().setShowHome(false);
        setMode(AppMode.CAD);
        return;
      }
      const newProj = createNewProject(targetMode);
      setProject(newProj);
    },
    [setMode, setProject]
  );

  const handleStartChallenge = React.useCallback(
    (challenge: DailyChallenge) => {
      setShowChallenges(false);
      const starter = STARTER_TEMPLATES[challenge.mode] || STARTER_TEMPLATES[AppMode.GAME];
      const newProj = createNewProject(challenge.mode);
      newProj.name = challenge.title;
      newProj.data.commands = starter.commands.map((c) => ({
        ...c,
        id: window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      }));
      if (starter.circuitComponents) {
        newProj.data.circuitComponents = starter.circuitComponents as CircuitComponent[];
      }
      setProject(newProj);
    },
    [setProject]
  );

  const handleRemix = React.useCallback(async (e: React.MouseEvent, proj: SavedProject) => {
    e.stopPropagation();
    const optimisticId = `temp-remix-${Date.now()}`;
    const optimisticProject = { ...proj, id: optimisticId, name: `${proj.name} (Remix)`, lastEdited: Date.now() };
    setRecentProjects((prev) => [optimisticProject, ...prev]);
    playSoundEffect('powerup');

    try {
      await remixProject(proj);
      setRecentProjects(getProjects());
    } catch {
      setRecentProjects((prev) => prev.filter((p) => p.id !== optimisticId));
    }
  }, []);

  const handleDelete = React.useCallback((e: React.MouseEvent, proj: { id: string; name: string }) => {
    e.stopPropagation();
    setDeleteTarget({ id: proj.id, name: proj.name });
  }, []);

  const confirmDelete = React.useCallback(async () => {
    if (!deleteTarget) return;
    const previousProjects = recentProjects;
    setRecentProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    playSoundEffect('hurt');
    setDeleteTarget(null);

    try {
      await deleteProject(deleteTarget.id);
    } catch {
      setRecentProjects(previousProjects);
    }
  }, [deleteTarget, recentProjects]);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-slate-900 font-sans pb-16">
      {/* COMPACT CLEAN HEADER */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="KidCode Studio" className="w-9 h-9 rounded-lg border border-slate-900/10" />
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-950 leading-none">
                KidCode Studio
              </h1>
              <span className="text-[11px] font-semibold text-slate-500">
                {userProfile?.name ? `Hi, ${userProfile.name}` : t('home.dashboard')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLanding(true)}
              className="hidden sm:inline-flex text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Overview
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors"
              title="Settings & Parental Controls"
              aria-label="Open Settings and Parental Controls"
            >
              <Settings size={17} />
            </button>
            <button
              onClick={() => setShowPricing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs transition-colors"
            >
              <Crown size={14} />
              <span className="hidden sm:inline">Plans</span>
            </button>
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <div className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <User size={14} />
              </div>
              <span className="font-bold text-xs text-slate-800 hidden sm:inline">
                LVL {userProfile?.level || 1}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-12">
        {/* 1. STUDIOS FIRST — IMMEDIATELY ABOVE THE FOLD, ZERO CLUTTER */}
        <section aria-label="Choose a Studio">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
                {t('home.whatToBuild')}?
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Pick a studio to start a new project right away.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PRIMARY_STUDIOS.map((studio) => {
              const config = MODE_CONFIG[studio.mode];
              const Icon = config.icon;
              return (
                <button
                  key={studio.mode}
                  onClick={() => handleOpenStudio(studio.mode)}
                  className="group bg-white border-2 border-slate-200 hover:border-slate-900 rounded-2xl p-5 text-left transition-all hover:shadow-[0_4px_0_#0f172a] active:translate-y-[1px] flex flex-col justify-between min-h-[168px]"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${studio.accentBg}`}>
                      <Icon size={24} />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">
                      {studio.badgeText}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black text-slate-950 group-hover:text-indigo-700 transition-colors">
                        {studio.title}
                      </h3>
                      <ArrowRight
                        size={16}
                        className="text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {studio.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. RECENT PROJECTS (ONLY PROMINENT WHEN USER HAS SAVED WORK) */}
        <section aria-label="Recent Projects">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FileCode size={18} className="text-slate-500" /> {t('home.recentProjects')}
            </h3>
            {recentProjects.length > 4 && (
              <button
                onClick={() => setShowAllProjects((v) => !v)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
              >
                {showAllProjects ? 'Show Less' : t('home.viewAll')}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">{t('home.noProjectsYet')}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose any studio above or launch a starter project below &mdash; your work saves automatically on this device.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {(showAllProjects ? recentProjects : recentProjects.slice(0, 4)).map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => setProject(proj)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setProject(proj);
                    }
                  }}
                  className="bg-white border border-slate-200 hover:border-slate-400 rounded-xl overflow-hidden transition-all cursor-pointer group"
                >
                  <div
                    className="relative h-28 bg-cover bg-center flex items-end"
                    style={{
                      backgroundImage: proj.thumbnail
                        ? `url(${proj.thumbnail})`
                        : `url(${generateModePlaceholder(proj.mode)})`,
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                    <div className="relative z-10 p-2.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded text-white ${MODE_CONFIG[proj.mode]?.color || 'bg-slate-600'}`}>
                        {MODE_CONFIG[proj.mode]?.label || proj.mode}
                      </span>
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h4 className="font-bold text-slate-900 truncate text-sm">{proj.name}</h4>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(proj.lastEdited).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setProject(proj);
                        }}
                        className="p-1.5 bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white rounded-lg transition-colors flex-1 flex justify-center"
                        title="Open project"
                        aria-label={`Open ${proj.name}`}
                      >
                        <FolderOpen size={14} />
                      </button>
                      <button
                        onClick={(e) => handleRemix(e, proj)}
                        className="p-1.5 bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white rounded-lg transition-colors flex-1 flex justify-center"
                        title="Remix project"
                        aria-label={`Remix ${proj.name}`}
                      >
                        <GitFork size={14} />
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, proj)}
                        className="p-1.5 bg-slate-100 hover:bg-rose-600 text-slate-700 hover:text-white rounded-lg transition-colors flex-1 flex justify-center"
                        title="Delete project"
                        aria-label={`Delete ${proj.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. QUICK STARTER TEMPLATES (COMPACT & SCANNABLE) */}
        <section aria-label="Starter Templates">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-slate-900">Quick Starters</h3>
            <span className="text-xs text-slate-500">Pre-built examples ready to remix</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXAMPLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                disabled={loadingTemplate === tpl.id}
                onClick={() => {
                  setLoadingTemplate(tpl.id);
                  setTimeout(() => {
                    const newProj = createNewProject(tpl.mode);
                    newProj.name = tpl.name;
                    newProj.data.commands = tpl.commands.map((c) => ({
                      ...c,
                      id: window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
                    }));
                    if (tpl.circuitComponents && tpl.mode === AppMode.HARDWARE) {
                      newProj.data.circuitComponents = tpl.circuitComponents as CircuitComponent[];
                    }
                    setProject(newProj);
                  }, 220);
                }}
                className="bg-white border border-slate-200 hover:border-slate-400 p-3.5 rounded-xl text-left flex items-center gap-3.5 transition-colors group"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0 ${tpl.color}`}>
                  {loadingTemplate === tpl.id ? <Zap size={18} className="animate-spin" /> : React.createElement(tpl.icon, { size: 18 })}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 group-hover:text-indigo-700 truncate">
                    {tpl.name}
                  </h4>
                  <p className="text-xs text-slate-500 truncate">{tpl.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 4. QUIET SECONDARY TOOLS (NEVER DISTURBS THE STUDIOS) */}
        <section aria-label="More Explore Tools" className="pt-4 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            More in KidCode Studio
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setShowChallenges(true)}
              className="bg-white border border-slate-200 hover:border-slate-400 rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                  <Target size={17} />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">Daily Challenges</div>
                  <div className="text-xs text-slate-500">Short missions for XP &amp; badges</div>
                </div>
              </div>
              <ArrowRight size={15} className="text-slate-400 shrink-0" />
            </button>

            <button
              onClick={() => setShowGallery(true)}
              className="bg-white border border-slate-200 hover:border-slate-400 rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
                  <Users size={17} />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">Community Gallery</div>
                  <div className="text-xs text-slate-500">Browse &amp; remix sample builds</div>
                </div>
              </div>
              <ArrowRight size={15} className="text-slate-400 shrink-0" />
            </button>

            <button
              onClick={() => setShowStudioManager(true)}
              className="bg-white border border-slate-200 hover:border-slate-400 rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <FolderPlus size={17} />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">My Collections</div>
                  <div className="text-xs text-slate-500">
                    {userStudios.length > 0 ? `${userStudios.length} folder${userStudios.length === 1 ? '' : 's'}` : 'Group projects by class or topic'}
                  </div>
                </div>
              </div>
              <ArrowRight size={15} className="text-slate-400 shrink-0" />
            </button>
          </div>
        </section>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-white rounded-2xl border border-slate-200 shadow-xl p-6 max-w-sm w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-600">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{t('home.deleteProject')}</h3>
                <p className="text-xs text-slate-500">{t('home.actionUndone')}</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              {t('home.deleteConfirm', { name: deleteTarget.name })}
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-200 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-rose-600 text-white font-bold text-sm rounded-lg hover:bg-rose-700 transition-colors"
              >
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <span>KidCode Studio &bull; Local-first creative coding for kids</span>
        <div className="flex items-center gap-5">
          <button onClick={() => setShowSettings(true)} className="hover:text-slate-900 font-semibold">
            Parental Controls &amp; Settings
          </button>
          <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 font-semibold">
            Privacy Policy
          </a>
          <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 font-semibold">
            Terms of Service
          </a>
        </div>
      </footer>

      {showChallenges && (
        <ChallengePanel
          onStartChallenge={handleStartChallenge}
          onClose={() => setShowChallenges(false)}
        />
      )}
    </div>
  );
};

export default React.memo(HomeScreen);
