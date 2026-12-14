import { useState, useRef, useEffect, useCallback } from 'react';
import { useToast } from '../components/ui/Toast';
import { AppMode, CommandBlock, PlanType } from '../types';
import { useStore } from '../store/useStore';
import { useCodeInterpreter } from './useCodeInterpreter';
import { useGamePhysics } from './useGamePhysics';
import { playSoundEffect } from '../services/soundService';
import { getProjects, saveProject, SavedProject, captureThumbnail } from '../services/storageService';
import { generateThumbnail, generateThumbnailFromStage } from '../services/thumbnailGenerator';
import { generateSprite } from '../services/geminiService';
import { addXp as originalAddXp, upgradeUserPlan, updateStreak, checkAndUnlockBadge } from '../services/userService';
import { getUndoManager } from '../services/undoManager';
import { saveProjectIndexedDB, saveProjectCompressedIndexedDB } from '../services/storageIndexedDB';
import { registerBuiltInComponents } from '../services/componentRegistry.tsx';
import { createSpriteStateAdapter } from '../services/gameUtils';
import { equipItem, useItem, unlockSkill, craftItem, Equipment } from '../services/rpgSystemsExtended';
import { getCharacterStats } from '../services/rpgEngine';
import type { StageHandle } from '../components/Stage';
import { DEFAULT_SCREEN, STORAGE_KEYS } from '../constants/actions';
import { setGlobalDragCallbacks, markBlockAsNew } from '../services/blockDragManager';

const MIN_LEFT_WIDTH = 220;
const MAX_LEFT_WIDTH = 400;
const MIN_RIGHT_WIDTH = 320;
const MAX_RIGHT_WIDTH = 600;

let saveWorker: Worker | null = null;
const getSaveWorker = (): Worker => {
  if (!saveWorker) {
    saveWorker = new Worker(new URL('../workers/saveWorker.ts', import.meta.url), { type: 'module' });
  }
  return saveWorker;
};

export function useEditorController() {
    const { toast } = useToast();

    const {
        showLanding, showHome, showGallery, mode, setMode,
        commands, setCommands,
        history, pushHistory, undo, redo,
        currentProject, setProject, updateCurrentProjectMetadata, saveStatus, setSaveStatus,
        assets,
        hardwareState, updateHardwareState,
        spriteState, updateSpriteState,
        appState, updateAppState,
        consoleLogs, clearLogs, showConsole,
        userProfile, setUserProfile,
        showProfile, setShowProfile,
        showPricing, setShowPricing,
        circuitComponents, setCircuitComponents,
        wires, setWires, pcbColor, setPcbColor,
        showMissions, setShowMissions,
        showPixelEditor, setShowPixelEditor,
        showSoundEditor, setShowSoundEditor,
        showVariables, setShowVariables,
        leftPanelWidth, setLeftPanelWidth,
        rightPanelWidth, setRightPanelWidth,
        showStats, setShowStats,
        showAssetManager, setShowAssetManager,
        showSpriteExtractor, setShowSpriteExtractor,
        showTutorial, setShowTutorial,
        advancedPhysics, setAdvancedPhysics,
        showSoundRecorder, setShowSoundRecorder,
        showAI3DCreator, setShowAI3DCreator,
        showMusicGenerator, setShowMusicGenerator,
        showMusicStudio, setShowMusicStudio,
        hackerMode, setHackerMode,
        activeMission, activeTycoonGame, setActiveTycoonGame,
        showCodePageManager, setShowCodePageManager,
        is3DMode, setIs3DMode,
        showFirstWinCelebration, setShowFirstWinCelebration,
        showQuestEditor, setShowQuestEditor,
        showEquipment, setShowEquipment,
        showCrafting, setShowCrafting,
        showSkillTree, setShowSkillTree,
        showShopOverlay, setShowShopOverlay,
        showShortcuts, setShowShortcuts,
        showStudioManager, setShowStudioManager,
        showStudioDetail, setShowStudioDetail,
        showAddToStudio, setShowAddToStudio,
    } = useStore();

    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            if (mobile) setLeftPanelWidth(0);
            else setLeftPanelWidth(280);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [setLeftPanelWidth]);

    const [localIsGeneratingSprite, setLocalIsGeneratingSprite] = useState(false);
    const [showSpritePrompt, setShowSpritePrompt] = useState(false);
    const [spritePromptText, setSpritePromptText] = useState('');
    const [dropIndex, setDropIndex] = useState<number | null>(null);
    const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
    const [isOverTrash, setIsOverTrash] = useState(false);
    const [hasRunCode, setHasRunCode] = useState(false);
    const [xpNotifications, setXpNotifications] = useState<Array<{ id: string; amount: number; reason: string; icon?: 'star' | 'trophy' | 'trend' }>>([]);
    const [viewVisible, setViewVisible] = useState(true);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; blockId: string } | null>(null);
    const [gameCanvasSize, setGameCanvasSize] = useState({ w: 400, h: 400 });
    const [snappingBlockId, setSnappingBlockId] = useState<string | null>(null);

    const prevViewRef = useRef<string>('');
    const saveTimeoutRef = useRef<number | undefined>(undefined);
    const autoSaveIntervalRef = useRef<number | undefined>(undefined);
    const hardwareStateRef = useRef(hardwareState);
    const spriteStateRef = useRef(spriteState);
    const appStateRef = useRef(appState);
    const commandsRef = useRef(commands);
    const workspaceRef = useRef<HTMLDivElement>(null);
    const prevCommandsLengthRef = useRef(commands.length);
    const gameCanvasSizeRef = useRef(gameCanvasSize);
    const isDraggingLeft = useRef(false);
    const isDraggingRight = useRef(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stageRef = useRef<StageHandle>(null);
    const konamiRef = useRef<string[]>([]);
    const inputStateRef = useRef<Record<string, boolean>>({});

    const handleGameInput = useCallback((key: string, pressed: boolean) => {
        inputStateRef.current[key] = pressed;
        inputStateRef.current[key.toLowerCase()] = pressed;
        if (!pressed) return;
        const step = 12;
        const curr = spriteStateRef.current;
        if (!curr || useStore.getState().mode !== AppMode.GAME) return;
        if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === 'right') {
            curr.x = Math.min((gameCanvasSizeRef.current?.w || 400) - 24, curr.x + step);
            curr.facing = 'right';
        } else if (key === 'ArrowLeft' || key === 'a' || key === 'A' || key === 'left') {
            curr.x = Math.max(24, curr.x - step);
            curr.facing = 'left';
        } else if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'up') {
            if (curr.gravity) {
                curr.vy = -10;
            } else {
                curr.y = Math.max(24, curr.y - step);
            }
        } else if (key === 'ArrowDown' || key === 's' || key === 'S' || key === 'down') {
            curr.y = Math.min((gameCanvasSizeRef.current?.h || 400) - 24, curr.y + step);
        } else if (key === ' ' || key === 'Space' || key === 'jump' || key === 'A') {
            curr.vy = -11;
            playSoundEffect('jump');
        }
    }, []);

    useEffect(() => { hardwareStateRef.current = hardwareState; }, [hardwareState]);
    useEffect(() => { spriteStateRef.current = spriteState; }, [spriteState]);
    useEffect(() => { appStateRef.current = appState; }, [appState]);
    useEffect(() => { commandsRef.current = commands; }, [commands]);

    const adaptedSetHardwareState = useCallback(createSpriteStateAdapter(updateHardwareState, hardwareState), [hardwareState]);
    const adaptedSetSpriteState = useCallback(createSpriteStateAdapter(updateSpriteState, spriteState), [spriteState]);
    const adaptedSetAppState = useCallback(createSpriteStateAdapter(updateAppState, appState), [appState]);

    const handlePointerDrop = useCallback((info: {
        type: 'move' | 'new' | 'trash';
        sourceBlockId?: string;
        blockDef?: any;
        dropIndex: number;
    }) => {
        const liveCommands = useStore.getState().commands;
        pushHistory();
        if (info.type === 'trash' && info.sourceBlockId) {
            setCommands(liveCommands.filter(c => c.id !== info.sourceBlockId));
            return;
        }
        if (info.type === 'move' && info.sourceBlockId) {
            const oldIndex = liveCommands.findIndex(c => c.id === info.sourceBlockId);
            if (oldIndex === -1) return;
            const newCmds = [...liveCommands];
            const [moved] = newCmds.splice(oldIndex, 1);
            const newIndex = oldIndex < info.dropIndex ? info.dropIndex - 1 : info.dropIndex;
            newCmds.splice(newIndex, 0, moved);
            setCommands(newCmds);

            setSnappingBlockId(info.sourceBlockId);
            setTimeout(() => setSnappingBlockId(null), 300);
            return;
        }
        if (info.type === 'new' && info.blockDef) {
            const newBlock: CommandBlock = {
                id: crypto.randomUUID(),
                type: info.blockDef.type,
                params: { ...info.blockDef.defaultParams },
            };
            markBlockAsNew(newBlock.id);

            const newCmds = [...liveCommands];
            newCmds.splice(info.dropIndex, 0, newBlock);
            setCommands(newCmds);

            setSnappingBlockId(newBlock.id);
            setTimeout(() => setSnappingBlockId(null), 300);
        }
    }, [pushHistory, setCommands]);

    useEffect(() => {
        if (commands.length > prevCommandsLengthRef.current && workspaceRef.current) {
            setTimeout(() => {
                workspaceRef.current?.scrollTo({ top: workspaceRef.current.scrollHeight, behavior: 'smooth' });
            }, 50);
        }
        prevCommandsLengthRef.current = commands.length;
    }, [commands.length]);

    const {
        isPlaying, activeBlockId, executionSpeed, setExecutionSpeed,
        debugMode, setDebugMode, isPaused, highlightedPin,
        runCode: originalRunCode, stopCode, resumeCode, forceRestart
    } = useCodeInterpreter({
        mode, commands, hardwareState, setHardwareState: adaptedSetHardwareState,
        hardwareStateRef, spriteState, setSpriteState: adaptedSetSpriteState,
        spriteStateRef, appState, setAppState: adaptedSetAppState,
        appStateRef, circuitComponents, inputStateRef,
    });

    const runCode = useCallback(() => {
        if (!hasRunCode && commands.length > 0) {
            setHasRunCode(true);
            setShowFirstWinCelebration(true);
            addXp(50, 'First Code Run!', 'star');
            playSoundEffect('powerup');
        }
        originalRunCode();
    }, [hasRunCode, commands.length, originalRunCode]);

    const restartCode = useCallback(() => {
        forceRestart();
    }, [forceRestart]);

    const isPlayingRef = useRef(isPlaying);

    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    const addXp = useCallback((amount: number, reason: string, icon?: 'star' | 'trophy' | 'trend') => {
        const id = crypto.randomUUID();
        setXpNotifications(prev => [...prev, { id, amount, reason, icon }]);
        originalAddXp(amount);
    }, []);

    const { tick, shakeAmount } = useGamePhysics({
        isPlaying, mode, spriteState,
        setSpriteState: adaptedSetSpriteState, spriteStateRef, gameCanvasSizeRef,
    });

    const [matterTick, setMatterTick] = useState<(() => void) | null>(null);

    useEffect(() => {
        const targetView = showLanding ? 'landing' : showGallery ? 'gallery' : showHome ? 'home' : 'editor';
        if (prevViewRef.current && prevViewRef.current !== targetView) {
            setViewVisible(false);
            const timer = setTimeout(() => setViewVisible(true), 150);
            return () => clearTimeout(timer);
        }
        prevViewRef.current = targetView;
    }, [showLanding, showHome, showGallery]);

    useEffect(() => {
        const profile = updateStreak();
        setUserProfile(profile);
        const projects = getProjects();
        if (projects.length > 0) {
            const { profile: updatedProfile, unlocked } = checkAndUnlockBadge('first_steps', 'First Steps', 'trophy');
            if (unlocked) setUserProfile(updatedProfile);
        }
        getUndoManager(useStore);
        registerBuiltInComponents();
    }, []);

    const saveCurrentProject = useCallback(async (isAutoSave = false) => {
        if (!currentProject) return;
        setSaveStatus('saving');
        const updatedProject: SavedProject = {
            ...currentProject,
            id: currentProject.id || crypto.randomUUID(),
            lastEdited: Date.now(),
            data: { commands, hardwareState, spriteState, appState, circuitComponents, wires, pcbColor, assets } as any,
            thumbnail: stageRef.current?.getThumbnail() || undefined,
        };
        try {
            if (isAutoSave && typeof Worker !== 'undefined') {
                const worker = getSaveWorker();
                const compressed = await new Promise<string>((resolve, reject) => {
                    const handler = (e: MessageEvent) => {
                        if (e.data.type === 'saved') {
                            worker.removeEventListener('message', handler);
                            if (e.data.success) resolve(e.data.compressed);
                            else reject(new Error(e.data.error));
                        }
                    };
                    worker.addEventListener('message', handler);
                    worker.postMessage({ type: 'save', project: updatedProject, thumbnail: updatedProject.thumbnail });
                });
                await saveProjectCompressedIndexedDB(
                    updatedProject.id,
                    compressed,
                    updatedProject.name,
                    updatedProject.mode,
                    updatedProject.lastEdited,
                    updatedProject.thumbnail
                );
            } else {
                await saveProjectIndexedDB(updatedProject);
            }
        } catch (error) {
            console.error('IndexedDB save failed, using localStorage:', error);
            const saveResult = await saveProject(updatedProject);
            if (saveResult === 'limit-reached') {
                toast('error', 'Project limit reached. Delete old projects to save new ones.');
            } else if (saveResult === 'limit-warning') {
                toast('warning', 'Approaching project limit! You can save up to 10 projects.');
            }
        }
        updateCurrentProjectMetadata(updatedProject);
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = window.setTimeout(() => setSaveStatus('saved'), 1000);
    }, [currentProject, commands, hardwareState, spriteState, appState, circuitComponents, wires, pcbColor, assets, updateCurrentProjectMetadata, setSaveStatus]);

    useEffect(() => {
        if (currentProject && !showHome) {
            autoSaveIntervalRef.current = window.setInterval(() => saveCurrentProject(true), 30000);
        }
        return () => { if (autoSaveIntervalRef.current) clearInterval(autoSaveIntervalRef.current); };
    }, [currentProject, showHome, saveCurrentProject]);

    useEffect(() => {
        const handleBeforeUnload = () => { if (currentProject) saveCurrentProject(true); };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [currentProject, saveCurrentProject]);

    const handleUpdateBlock = useCallback((id: string, params: Partial<CommandBlock['params']> & { hasBreakpoint?: boolean }) => {
        const liveCommands = useStore.getState().commands;
        const newCommands = [...liveCommands];
        const index = newCommands.findIndex(c => c.id === id);
        if (index !== -1) {
            const { hasBreakpoint, ...restParams } = params;
            const nextBlock: CommandBlock = {
                ...newCommands[index],
                params: { ...newCommands[index].params, ...restParams },
            };
            if (typeof hasBreakpoint === 'boolean') {
                nextBlock.hasBreakpoint = hasBreakpoint;
            }
            newCommands[index] = nextBlock;
            setCommands(newCommands);
        }
    }, [setCommands]);

    const handleDeleteBlock = useCallback((id: string) => {
        pushHistory();
        setCommands(commands.filter(c => c.id !== id));
        playSoundEffect('click');
    }, [commands, pushHistory, setCommands]);

    const handleDuplicateBlock = useCallback((id: string) => {
        const index = commands.findIndex(c => c.id === id);
        if (index !== -1) {
            pushHistory();
            const copy = { ...commands[index], id: crypto.randomUUID() };
            const newCmds = [...commands];
            newCmds.splice(index + 1, 0, copy);
            setCommands(newCmds);
            playSoundEffect('click');
        }
    }, [commands, pushHistory, setCommands]);

    const handleAppInteraction = useCallback((varName: string, value: string | number | boolean) => {
        updateAppState({ variables: { ...appState.variables, [varName]: value } });
    }, [appState.variables, updateAppState]);

    const handleNavigate = useCallback((scr: string) => {
        updateAppState({ activeScreen: scr });
    }, [updateAppState]);

    const handleCreateScreen = useCallback((screenName: string) => {
        updateAppState({ screens: { ...appState.screens, [screenName]: [] } });
        playSoundEffect('click');
    }, [appState.screens, updateAppState]);

    const handleDeleteScreen = useCallback((screenId: string) => {
        if (screenId === DEFAULT_SCREEN) return;
        const newScreens = { ...appState.screens };
        delete newScreens[screenId];
        updateAppState({ screens: newScreens, activeScreen: DEFAULT_SCREEN });
        playSoundEffect('click');
    }, [appState.screens, updateAppState]);

    const handleScreenChange = useCallback((screenId: string) => {
        updateAppState({ activeScreen: screenId });
    }, [updateAppState]);

    const handle3DAssetGenerated = useCallback((voxels: unknown[]) => {
        playSoundEffect('powerup');
        if (Array.isArray(voxels) && voxels.length > 0) {
            const existing = spriteStateRef.current?.objects3d || [];
            const mapped = voxels.slice(0, 64).map((v: any, idx: number) => ({
                id: `voxel-${Date.now()}-${idx}`,
                type: 'box' as const,
                x: Number(v.x || 0),
                y: Number(v.y || 0),
                z: Number(v.z || 0),
                color: typeof v.color === 'string' ? v.color : '#8b5cf6',
                scale: 1,
            }));
            updateSpriteState({ is3D: true, objects3d: [...existing, ...mapped] as any });
            setIs3DMode(true);
            toast('success', `Added ${mapped.length} 3D voxel blocks to your scene!`);
        }
    }, [updateSpriteState, setIs3DMode, toast]);

    const handleHardwareInput = useCallback((pin: number, value: boolean | { type: string; value: unknown }) => {
        if (typeof value === 'object' && value.type === 'motorLoad') {
            updateHardwareState({ motorLoad: value.value as number });
        } else if (typeof value === 'object' && value.type === 'powerDraw') {
            updateHardwareState({ powerDraw: value.value as number });
        } else if (typeof value === 'object' && value.type === 'multimeter') {
            const mv = value.value as { v: number; i: number; r: number; short: boolean };
            updateHardwareState({
                multimeterVoltage: mv.v, multimeterCurrent: mv.i,
                multimeterResistance: Math.round(mv.r), isShortCircuit: mv.short,
            });
        } else {
            const newPins = [...hardwareState.pins];
            newPins[pin] = value as boolean;
            updateHardwareState({ pins: newPins });
        }
    }, [hardwareState.pins, updateHardwareState]);

    const handleAppendCode = useCallback((newCmds: CommandBlock[]) => {
        const liveCommands = useStore.getState().commands;
        const normalized = newCmds.map((c) => ({
            ...c,
            id: c.id || crypto.randomUUID(),
            params: c.params && typeof c.params === 'object' ? c.params : {},
        }));
        pushHistory();
        setCommands([...liveCommands, ...normalized]);
    }, [pushHistory, setCommands]);

    const handleReplaceCode = useCallback((newCmds: CommandBlock[]) => {
        if (!Array.isArray(newCmds) || newCmds.length === 0) return;
        const normalized = newCmds.map((c) => ({
            ...c,
            id: crypto.randomUUID(),
            params: c.params && typeof c.params === 'object' ? c.params : {},
        }));
        pushHistory();
        setCommands(normalized);
    }, [pushHistory, setCommands]);

    const handleGenerateSprite = useCallback(() => {
        if (!useStore.getState().aiEnabled) {
            toast('info', 'AI features are turned off in Parental Controls (Settings).');
            return;
        }
        setSpritePromptText('');
        setShowSpritePrompt(true);
    }, [toast]);

    const handleConfirmSprite = useCallback(async () => {
        if (!spritePromptText.trim()) return;
        setShowSpritePrompt(false);
        setLocalIsGeneratingSprite(true);
        try {
            const imgData = await generateSprite(spritePromptText);
            if (imgData) {
                updateSpriteState({ texture: imgData, frames: [], currentAnimation: null, emoji: '' });
                useStore.getState().addAsset({
                    name: spritePromptText.trim().slice(0, 32),
                    type: 'image',
                    url: imgData,
                });
                playSoundEffect('powerup');
                toast('success', `Created crisp SVG sprite for "${spritePromptText.trim()}"!`);
            } else {
                toast('warning', 'Could not generate a sprite right now. Try the built-in Vector or Pixel Studio!');
            }
        } catch {
            toast('error', 'Sprite generation failed. You can still pick or draw one in the Sprite Studio.');
        } finally {
            setLocalIsGeneratingSprite(false);
        }
    }, [spritePromptText, updateSpriteState, toast]);

    const handleUpgrade = useCallback((plan: PlanType) => {
        const updated = upgradeUserPlan(plan);
        setUserProfile(updated);
        setShowPricing(false);
        playSoundEffect('powerup');
        toast('success', `Welcome to ${plan.toUpperCase()}! All features unlocked.`);
    }, []);

    const captureScreenshot = useCallback(() => {
        const thumbnail = generateThumbnailFromStage(stageRef);
        if (!thumbnail) {
            toast('warning', 'Could not capture screenshot.');
            return;
        }
        if (currentProject) {
            const updatedProject = { ...currentProject, thumbnail, lastEdited: Date.now() };
            setProject(updatedProject);
            saveProjectIndexedDB(updatedProject);
            toast('success', 'Screenshot captured!');
        }
        return thumbnail;
    }, [currentProject, setProject, toast]);

    useEffect(() => {
        setGlobalDragCallbacks({
            onDropIndexChange: (index) => setDropIndex(index),
            onDragStart: () => setDraggedBlockId('__dragging__'),
            onDragEnd: () => {
                setDraggedBlockId(null);
                setDropIndex(null);
                setIsOverTrash(false);
            },
            onDrop: handlePointerDrop,
        });
    }, [handlePointerDrop]);

    useEffect(() => {
        const KONAMI_CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
        const handleKonami = (e: KeyboardEvent) => {
            konamiRef.current = [...konamiRef.current, e.code].slice(-10);
            if (JSON.stringify(konamiRef.current) === JSON.stringify(KONAMI_CODE)) {
                const { hackerMode: hm, setHackerMode: shm } = useStore.getState();
                shm(!hm);
                playSoundEffect('powerup');
                toast('info', hm ? "Hacker Mode Deactivated." : "HACKER MODE ACTIVATED. Welcome to the Matrix.");
            }
        };
        window.addEventListener('keydown', handleKonami);
        return () => window.removeEventListener('keydown', handleKonami);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('toggle-command-palette'));
                return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                if (currentProject) {
                    let thumb = '';
                    if (stageRef.current) {
                        const canvas = stageRef.current.getCanvas();
                        if (canvas) thumb = captureThumbnail(canvas);
                    }
                    saveProject({
                        ...currentProject, lastEdited: Date.now(),
                        data: {
                            commands: commandsRef.current, hardwareState: hardwareStateRef.current,
                            spriteState: spriteStateRef.current, appState: appStateRef.current,
                            circuitComponents, wires, pcbColor,
                        },
                    }, thumb).catch((err) => console.error('Save failed:', err));
                    setSaveStatus('saved');
                    playSoundEffect('click');
                }
            }
            const isTyping = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement)?.isContentEditable;
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !isTyping) { e.preventDefault(); undo(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'y' && !isTyping) { e.preventDefault(); redo(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'r') { e.preventDefault(); if (isPlaying) stopCode(); else runCode(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); setLeftPanelWidth((prev: number) => prev === 0 ? 300 : 0); }
            if (e.key === '?' && !e.ctrlKey && !e.metaKey && !isTyping) {
                e.preventDefault();
                const s = useStore.getState();
                s.setShowShortcuts(!s.showShortcuts);
            }
            if (mode === AppMode.GAME && isPlaying && !isTyping) {
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
                    handleGameInput(e.key, true);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        const handleKeyUp = (e: KeyboardEvent) => {
            if (inputStateRef.current[e.key] || inputStateRef.current[e.key.toLowerCase()]) {
                handleGameInput(e.key, false);
            }
        };
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [currentProject, undo, redo, isPlaying, runCode, stopCode, mode, handleGameInput]);

    const handleMouseDownLeft = useCallback(() => { isDraggingLeft.current = true; }, []);
    const handleMouseDownRight = useCallback(() => { isDraggingRight.current = true; }, []);

    const handleWorkspaceDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        const blocks = document.querySelectorAll('.block-wrapper');
        let closestIndex = commands.length;
        let minDistance = Number.POSITIVE_INFINITY;
        blocks.forEach((block, index) => {
            const rect = block.getBoundingClientRect();
            const offset = e.clientY - (rect.top + rect.height / 2);
            if (Math.abs(offset) < minDistance) {
                minDistance = Math.abs(offset);
                closestIndex = offset < 0 ? index : index + 1;
            }
        });
        setDropIndex(closestIndex);
    }, [commands.length]);

    const handleWorkspaceDragLeave = useCallback(() => setDropIndex(null), []);

    const handleWorkspaceDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        try {
            const data = e.dataTransfer.getData('application/json');
            if (!data) {
                if (draggedBlockId && dropIndex !== null) {
                    const oldIndex = commands.findIndex(c => c.id === draggedBlockId);
                    if (oldIndex !== -1) {
                        const newCmds = [...commands];
                        const [moved] = newCmds.splice(oldIndex, 1);
                        newCmds.splice(oldIndex < dropIndex ? dropIndex - 1 : dropIndex, 0, moved);
                        setCommands(newCmds);
                        playSoundEffect('click');
                    }
                }
                setDraggedBlockId(null);
                setDropIndex(null);
                return;
            }
            const def = JSON.parse(data);
            if (def.type) {
                const newBlock: CommandBlock = { id: crypto.randomUUID(), type: def.type, params: { ...def.defaultParams } };
                const newCmds = [...commands];
                newCmds.splice(dropIndex !== null ? dropIndex : commands.length, 0, newBlock);
                setCommands(newCmds);
                playSoundEffect('click');
            }
        } catch (err) { void 0; }
        setDropIndex(null);
    }, [commands, draggedBlockId, dropIndex, setCommands]);

    const handleTrashDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        if (draggedBlockId) {
            setCommands(commands.filter(c => c.id !== draggedBlockId));
            playSoundEffect('click');
        }
    }, [commands, draggedBlockId, setCommands]);

    const handleTrashDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); }, []);

    useEffect(() => {
        let rafId: number | null = null;
        const handleMouseMove = (e: MouseEvent) => {
            if (rafId) return;
            rafId = requestAnimationFrame(() => {
                rafId = null;
                if (isDraggingLeft.current) setLeftPanelWidth(Math.max(MIN_LEFT_WIDTH, Math.min(MAX_LEFT_WIDTH, e.clientX - 64)));
                if (isDraggingRight.current) setRightPanelWidth(Math.max(MIN_RIGHT_WIDTH, Math.min(MAX_RIGHT_WIDTH, window.innerWidth - e.clientX)));
            });
        };
        const handleMouseUp = () => {
            isDraggingLeft.current = false;
            isDraggingRight.current = false;
            setDraggedBlockId(null);
            setIsOverTrash(false);
            setDropIndex(null);
        };
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [setLeftPanelWidth, setRightPanelWidth]);

    return {
        isMobile, viewVisible,
        isPlaying, activeBlockId, debugMode, setDebugMode, isPaused, runCode, stopCode, resumeCode, restartCode,
        currentProject, setProject, saveStatus,
        mode, commands,
        dropIndex, setDropIndex, draggedBlockId, setDraggedBlockId,
        isOverTrash, setIsOverTrash, snappingBlockId,
        handleUpdateBlock, handleDeleteBlock, handleDuplicateBlock,
        setContextMenu, contextMenu,
        handleWorkspaceDragOver, handleWorkspaceDragLeave, handleWorkspaceDrop,
        handleTrashDragOver, handleTrashDrop,
        workspaceRef, stageRef, canvasRef,
        rightPanelWidth, leftPanelWidth,
        hardwareState, hardwareStateRef, spriteState, spriteStateRef,
        appState, circuitComponents, setCircuitComponents,
        pcbColor, setPcbColor, wires, setWires,
        handleNavigate, highlightedPin, handleHardwareInput,
        updateSpriteState, shakeAmount, handleAppInteraction,
        tick, matterTick, setMatterTick, advancedPhysics,
        gameCanvasSize, gameCanvasSizeRef, adaptedSetSpriteState,
        showConsole, consoleLogs, clearLogs,
        handleMouseDownLeft, handleMouseDownRight,
        handleAppendCode, handleReplaceCode,
        handleGenerateSprite, localIsGeneratingSprite,
        handleCreateScreen, handleDeleteScreen, handleScreenChange,
        handle3DAssetGenerated, handleUpgrade,
        showProfile, setShowProfile, userProfile, setUserProfile,
        showPricing, setShowPricing,
        showPixelEditor, setShowPixelEditor,
        showSoundEditor, setShowSoundEditor,
        showMusicStudio, setShowMusicStudio,
        showSoundRecorder, setShowSoundRecorder,
        showAssetManager, setShowAssetManager,
        showVariables, setShowVariables,
        showMissions, setShowMissions, activeMission,
        showFirstWinCelebration, setShowFirstWinCelebration,
        xpNotifications, setXpNotifications,
        showCodePageManager, setShowCodePageManager,
        is3DMode, setIs3DMode,
        showAI3DCreator, setShowAI3DCreator,
        showMusicGenerator, setShowMusicGenerator,
        showSpriteExtractor, setShowSpriteExtractor,
        showTutorial, setShowTutorial,
        showSpritePrompt, setShowSpritePrompt,
        spritePromptText, setSpritePromptText,
        handleConfirmSprite,
        showStats, setShowStats,
        showQuestEditor, setShowQuestEditor,
        showEquipment, setShowEquipment,
        showCrafting, setShowCrafting,
        showSkillTree, setShowSkillTree,
        showShopOverlay, setShowShopOverlay,
        showShortcuts, setShowShortcuts,
        hackerMode, activeTycoonGame, setActiveTycoonGame,
        showStudioManager, setShowStudioManager,
        showStudioDetail, setShowStudioDetail,
        showAddToStudio, setShowAddToStudio,
        setLeftPanelWidth,
        captureScreenshot,
        handleGameInput,
        inputStateRef,
    };
}
