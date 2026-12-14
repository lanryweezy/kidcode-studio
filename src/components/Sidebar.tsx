
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from 'react-i18next';
import { AppMode, BlockDefinition, CommandType, ComponentType } from '../types';
import { AVAILABLE_BLOCKS, CIRCUIT_PALETTE, CHARACTER_PALETTE, MODE_CONFIG } from '../constants';
import SidebarDock from './SidebarDock';
import AIChat from './AIChat';
import ComponentThumbnail from './ComponentThumbnail';
import { Skeleton } from './ui/Skeleton';
import {
    Search, ChevronDown, ChevronRight, Layout, Plus, Palette, Square,
    ToggleLeft, SlidersHorizontal, PanelTop, Trash2, Ghost, Paintbrush,
    Loader2, Sparkles, MessageSquare, Terminal, Pencil, Image, Code2, Download, FileCode, Music, Mic, Box, Film, Headphones, Scissors, PenTool, FolderOpen, Flame
} from 'lucide-react';
import { useToast } from './ui/Toast';
import { exportToPython, exportToJavaScript } from '../services/codeExporter';
import AnimationSequencer from './AnimationSequencer';
import MissionProgress from './MissionProgress';
import SettingsModal from './SettingsModal';
import { useBlockDrag } from '../hooks/useBlockDrag';
import { playSoundEffect } from '../services/soundService';
import { SVG_SPRITE_LIBRARY } from '../services/svgSpriteLibrary';

const useDebounce = <T,>(value: T, delay: number): T => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debouncedValue;
};

const BEGINNER_CATEGORIES: Record<AppMode, string[]> = {
    [AppMode.GAME]: ['Control', 'Motion', 'Looks', 'Actions', 'Sound', 'Events', 'Data'],
    [AppMode.APP]: ['Navigation', 'Design', 'Widgets', 'Actions', 'Data', 'Math', 'Control'],
    [AppMode.HARDWARE]: ['Control', 'Output', 'Display', 'Sound', 'Input', 'Data'],
    [AppMode.MINECRAFT]: ['World', 'Entities', 'Items', 'Effects', 'Control'],
    [AppMode.CAD]: ['Shapes', 'Operations', 'Control'],
};

const DraggableBlockItem: React.FC<{ def: any; onQuickAdd?: (def: any) => void; style?: React.CSSProperties; className?: string }> = React.memo(({ def, onQuickAdd, style, className }) => {
    const itemRef = useRef<HTMLDivElement>(null);
    const { handlePointerDown, handleTouchMove, handleTouchEnd } = useBlockDrag({
        blockDef: def,
        isDraggable: true,
        sourceRef: itemRef,
    });

    return (
        <div
            ref={itemRef}
            className={`group flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white cursor-grab active:cursor-grabbing hover:border-violet-300 hover:shadow-sm transition-all ${className || ''}`}
            style={style}
            onPointerDown={handlePointerDown}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 ${def.color} shadow-sm`}>{React.createElement(def.icon as React.ComponentType<any>, { size: 14 })}</div>
            <div className="flex-1 min-w-0">
                <span className="font-semibold text-xs text-slate-700 block truncate">{def.label}</span>
                {def.description && <span className="text-[10px] text-slate-400 leading-snug line-clamp-1 block">{def.description}</span>}
            </div>
            {onQuickAdd && (
                <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onQuickAdd(def);
                    }}
                    title={`Add ${def.label} block`}
                    aria-label={`Add ${def.label} block`}
                    className="w-6 h-6 rounded-md bg-slate-100 hover:bg-violet-600 text-slate-500 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                >
                    <Plus size={13} />
                </button>
            )}
        </div>
    );
});

const SidebarTabContent: React.FC<any> = ({
    activeTab, mode, designTab, setDesignTab,
    localSearch, setLocalSearch, blockSearch, isSearchDebouncing,
    isBlockListLoading, groupedBlocks, groupedComponents,
    circuitSearch, setCircuitSearch, expandedCategories, setExpandedCategories,
    pythonCode, jsCode, toast,
    spriteState, updateSpriteState, handleGenerateSprite, isGeneratingSprite,
    handleAppendCode, handleReplaceCode, handleQuickAddBlock, handleQuickAddPart,
    setShowPixelEditor, setShowVectorEditor, setShowParticleEditor, setShowMusicStudio,
    setShowSoundRecorder, setShowAssetManager, setShowAI3DCreator,
    setShowMusicGenerator, setShowSpriteExtractor,
    highContrast, setHighContrast, beginnerMode, setBeginnerMode,
    handleExportProjectJson, handleImportProjectJson,
}) => {
    const { t } = useTranslation();
    if (activeTab === 'settings') {
        return (
            <div className="flex-1 flex flex-col min-h-0 tab-fade-in">
                <SettingsModal
                    highContrast={highContrast}
                    setHighContrast={setHighContrast}
                    onExport={handleExportProjectJson}
                    onImport={handleImportProjectJson}
                />
            </div>
        );
    }
    if (activeTab === 'export') {
        return (
                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar scroll-touch bg-slate-50 min-h-0 tab-fade-in">
                <div className="flex items-center gap-2 mb-6">
                    <div className="w-7 h-7 bg-violet-100 text-violet-600 rounded-lg flex items-center justify-center">
                        <Code2 size={16} />
                    </div>
                    <h3 className="font-bold text-slate-800 text-sm">{t('sidebar.codeExport')}</h3>
                </div>
                <div className="space-y-6">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                <FileCode size={12} className="text-blue-500" /> Python
                            </span>
                            <button onClick={() => { navigator.clipboard.writeText(pythonCode); toast('success', t('sidebar.pythonCopied')); }} className="text-[10px] font-bold text-violet-500 hover:text-violet-600 px-2 py-1 rounded-md bg-white border border-slate-200">COPY</button>
                        </div>
                        <pre className="p-4 bg-slate-950 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed">{pythonCode}</pre>
                    </div>
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                <FileCode size={12} className="text-yellow-500" /> JavaScript
                            </span>
                            <button onClick={() => { navigator.clipboard.writeText(jsCode); toast('success', t('sidebar.jsCopied')); }} className="text-[10px] font-bold text-violet-500 hover:text-violet-600 px-2 py-1 rounded-md bg-white border border-slate-200">COPY</button>
                        </div>
                        <pre className="p-4 bg-slate-950 text-blue-400 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed">{jsCode}</pre>
                    </div>
                </div>
            </div>
        );
    }
    if (activeTab === 'ai') {
        return <div className="flex-1 flex flex-col min-h-0 tab-fade-in"><AIChat currentMode={mode} onAppendCode={handleAppendCode} onReplaceCode={handleReplaceCode} /></div>;
    }
    if (activeTab === 'design' && mode === AppMode.APP) {
        const quickAppWidgets: Array<{ name: string; type: CommandType; params: Record<string, any> }> = [
            { name: 'Text', type: CommandType.ADD_TEXT_BLOCK, params: { text: 'Welcome to my app!', color: '#1e293b' } },
            { name: 'Button', type: CommandType.ADD_BUTTON, params: { text: 'Tap Me', message: 'Great job!' } },
            { name: 'Input', type: CommandType.ADD_INPUT, params: { text: 'Type your name...', varName: 'userInput' } },
            { name: 'Image', type: CommandType.ADD_IMAGE, params: { text: SVG_SPRITE_LIBRARY[0].dataUri } },
            { name: 'Switch', type: CommandType.ADD_SWITCH, params: { text: 'Enable Option', varName: 'toggle1' } },
            { name: 'Progress', type: CommandType.ADD_PROGRESS, params: { text: 'Goal Progress', value: 65 } },
        ];
        return (
            <div className="flex flex-col h-full bg-slate-50 tab-fade-in">
                <div className="p-4 bg-white border-b border-slate-200">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><Layout className="text-blue-500" size={16} /> {t('sidebar.appDesigner')}</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar scroll-touch space-y-4">
                    <button
                        onClick={() => {
                            const screenNum = Object.keys(useStore.getState().appState.screens || {}).length + 1;
                            const nextScreen = `screen${screenNum}`;
                            handleAppendCode([{ id: crypto.randomUUID(), type: CommandType.CREATE_SCREEN, params: { text: nextScreen } }]);
                            toast('success', `Added ${nextScreen} block!`);
                        }}
                        className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                        <Plus size={16} /> {t('sidebar.addNewScreen')}
                    </button>
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <h4 className="font-semibold text-slate-600 text-xs uppercase mb-3">{t('sidebar.uiComponents')} (Tap to Add)</h4>
                        <div className="grid grid-cols-2 gap-2">
                            {quickAppWidgets.map((w) => (
                                <button
                                    key={w.name}
                                    onClick={() => {
                                        handleAppendCode([{ id: crypto.randomUUID(), type: w.type, params: w.params }]);
                                        playSoundEffect('click');
                                        toast('success', `Added ${w.name} widget block!`);
                                    }}
                                    className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-violet-50 hover:border-violet-300 transition-colors text-left"
                                >
                                    <Square className="text-violet-500 shrink-0" size={14} />
                                    <span className="text-xs font-semibold text-slate-700">{w.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <button
                        onClick={() => setShowAssetManager(true)}
                        className="w-full py-2.5 bg-white border border-slate-200 hover:border-violet-300 text-slate-700 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                        <FolderOpen size={15} className="text-violet-600" /> Manage Images &amp; SVG Assets
                    </button>
                </div>
            </div>
        );
    }
    if (activeTab === 'design' && mode === AppMode.GAME) {
        return (
            <div className="flex flex-col h-full bg-slate-50 tab-fade-in">
                <div className="p-4 bg-white border-b border-slate-200">
                    <div className="flex p-1 bg-slate-100 rounded-lg">
                        <button onClick={() => setDesignTab('sprite')} className={`flex-1 py-1.5 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-colors ${designTab === 'sprite' ? 'bg-white shadow-sm text-violet-600' : 'text-slate-500'}`}><Ghost size={16} /> Sprite</button>
                        <button onClick={() => setDesignTab('animations')} className={`flex-1 py-1.5 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-colors ${designTab === 'animations' ? 'bg-white shadow-sm text-violet-600' : 'text-slate-500'}`}><Film size={16} /> Anims</button>
                    </div>
                </div>
                {designTab === 'sprite' ? (
                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar scroll-touch space-y-4">
                        <div className="aspect-square bg-white rounded-2xl border border-slate-200 flex items-center justify-center relative overflow-hidden">
                            {spriteState.texture ? (
                                <img src={spriteState.texture} className="max-w-[78%] max-h-[78%] object-contain" alt="Active Sprite" loading="lazy" />
                            ) : (
                                <img src={SVG_SPRITE_LIBRARY[0].dataUri} className="max-w-[72%] max-h-[72%] object-contain" alt="Default Rocket Sprite" />
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={() => setShowVectorEditor(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-violet-600 text-white font-semibold text-xs rounded-xl hover:bg-violet-700 transition-colors">
                                <PenTool size={14} /> SVG Studio
                            </button>
                            <button onClick={() => setShowPixelEditor(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <Paintbrush size={14} /> Pixel Art
                            </button>
                            <button onClick={handleGenerateSprite} disabled={isGeneratingSprite} className="flex items-center justify-center gap-1.5 p-2.5 bg-indigo-600 text-white font-semibold text-xs rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50">
                                {isGeneratingSprite ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />}
                                AI Sprite
                            </button>
                            <button onClick={() => setShowSpriteExtractor(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <Scissors size={14} /> Slicer
                            </button>
                            <button onClick={() => setShowAssetManager(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <FolderOpen size={14} /> Assets
                            </button>
                            <button onClick={() => setShowParticleEditor(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <Flame size={14} /> FX Particles
                            </button>
                            <button onClick={() => setShowAI3DCreator(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <Box size={14} /> 3D Voxels
                            </button>
                            <button onClick={() => setShowMusicGenerator(true)} className="flex items-center justify-center gap-1.5 p-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors">
                                <Music size={14} /> Music AI
                            </button>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                                Quick Vector Sprites
                            </h4>
                            <div className="grid grid-cols-4 gap-1.5">
                                {SVG_SPRITE_LIBRARY.slice(0, 12).map((sp) => (
                                    <button
                                        key={sp.id}
                                        onClick={() => {
                                            updateSpriteState({ texture: sp.dataUri, frames: [], currentAnimation: null, emoji: '' });
                                            playSoundEffect('click');
                                        }}
                                        title={sp.name}
                                        className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-violet-400 hover:bg-violet-50 transition-colors flex items-center justify-center"
                                    >
                                        <img src={sp.dataUri} alt={sp.name} className="w-8 h-8 object-contain" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <AnimationSequencer />
                )}
            </div>
        );
    }
    if (activeTab === 'components' && mode === AppMode.HARDWARE) {
        return (
            <div className="flex-1 flex flex-col min-h-0 tab-fade-in">
                <div className="p-3 border-b border-slate-200 bg-white">
                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="text" placeholder={t('sidebar.searchParts')} value={circuitSearch} onChange={(e) => setCircuitSearch(e.target.value)} className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-lg text-sm outline-none border border-slate-200 focus:border-violet-400 sculpted-inset" />
                    </div>
                </div>
                        <div className="flex-1 overflow-y-auto p-3 space-y-1 scroll-touch">
                    {(Object.entries(groupedComponents) as [string, any[]][]).map(([category, components]) => {
                        const filtered = components.filter((c: any) => c.label.toLowerCase().includes(circuitSearch.toLowerCase()));
                        if (filtered.length === 0) return null;
                        const isExpanded = expandedCategories[category] !== false;
                        return (
                            <div key={category} className="mb-2">
                                <button onClick={() => setExpandedCategories({ ...expandedCategories, [category]: !isExpanded })} className="section-heading flex items-center justify-between w-full text-xs font-bold uppercase text-slate-400 mb-2">
                                    {category}
                                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                                <div className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100 mb-4' : 'grid-rows-[0fr] opacity-0'}`}>
                                    <div className="overflow-hidden">
                                        <div className="space-y-1.5 py-1">
                                            {filtered.map((comp: any) => (
                                                <div
                                                    key={comp.type}
                                                    draggable
                                                    onClick={() => handleQuickAddPart?.(comp)}
                                                    onDragStart={(e) => { e.dataTransfer.setData('application/json', JSON.stringify(comp)); }}
                                                    className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-violet-300 transition-all"
                                                >
                                                    <ComponentThumbnail type={comp.type} />
                                                    <div className="flex flex-col min-w-0 flex-1">
                                                        <span className="font-semibold text-xs text-slate-700 truncate">{comp.label}</span>
                                                        <span className="text-[10px] text-slate-400 leading-snug line-clamp-1">{comp.description}</span>
                                                    </div>
                                                    <Plus size={14} className="text-slate-400 shrink-0" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }
    return (
        <div id="sidebar-blocks" className="flex-1 flex flex-col min-h-0 tab-fade-in">
            <div className="p-4 border-b border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-700 text-sm">{t('sidebar.blockLibrary')}</h3>
                    <button
                        type="button"
                        onClick={() => setBeginnerMode(!beginnerMode)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors ${
                            beginnerMode
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
                        }`}
                        title="Toggle between focused starter blocks and all advanced blocks"
                    >
                        {beginnerMode ? 'Kid Mode' : 'All Blocks'}
                    </button>
                </div>
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="text" placeholder={t('sidebar.searchBlocks')} value={localSearch} onChange={(e) => setLocalSearch(e.target.value)} className="w-full bg-slate-50 pl-9 pr-3 py-2 rounded-lg text-sm outline-none border border-slate-200 focus:border-violet-400 sculpted-inset" />
                    {isSearchDebouncing && (
                        <div className="absolute right-2 top-2">
                            <div className="w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1 scroll-touch custom-scrollbar">
                {isBlockListLoading ? (
                    <div className="space-y-2">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} height="48px" rounded="rounded-xl" />
                        ))}
                    </div>
                ) : (
                    <>
                        {!blockSearch && (AVAILABLE_BLOCKS[mode as AppMode] || []).length > 0 && (
                            <div className="mb-3 pb-3 border-b border-slate-200">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 flex items-center gap-1.5">
                                        <Sparkles size={12} /> {t('home.starterBlocks')}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-medium">Click + or drag</span>
                                </div>
                                <div className="space-y-1.5">
                                    {(AVAILABLE_BLOCKS[mode as AppMode] || []).slice(0, 4).map((def: any) => (
                                        <DraggableBlockItem
                                            key={`starter-${def.type}`}
                                            def={def}
                                            onQuickAdd={handleQuickAddBlock}
                                            className="border-violet-100 bg-violet-50/40"
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                        {(Object.entries(groupedBlocks) as [string, any[]][]).map(([category, blocks]) => {
                            if (beginnerMode && !blockSearch && !(BEGINNER_CATEGORIES[mode as AppMode] || []).includes(category)) {
                                return null;
                            }
                            const filtered = blocks.filter((b: any) =>
                                b.label.toLowerCase().includes(blockSearch.toLowerCase()) ||
                                (b.description && b.description.toLowerCase().includes(blockSearch.toLowerCase()))
                            );
                            if (filtered.length === 0) return null;
                            const isExpanded = expandedCategories[category] !== false;
                            return (
                                <div key={category} className="mb-2 border-b border-slate-100 pb-2 last:border-b-0">
                                    <button onClick={() => setExpandedCategories({ ...expandedCategories, [category]: !isExpanded })} className="section-heading flex items-center justify-between w-full text-xs font-bold uppercase text-slate-400 mb-2 hover:text-slate-600 transition-colors group">
                                        <span className="flex items-center gap-2">
                                            {category}
                                            <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{filtered.length}</span>
                                        </span>
                                        <span className={`transition-transform duration-200 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}><ChevronDown size={14} /></span>
                                    </button>
                                    <div className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100 mb-3' : 'grid-rows-[0fr] opacity-0'}`}>
                                        <div className="overflow-hidden">
                                            <div className="space-y-1.5 py-1">
                                                {filtered.map((def: any) => (
                                                    <DraggableBlockItem
                                                        key={def.type}
                                                        def={def}
                                                        onQuickAdd={handleQuickAddBlock}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </>
                )}
                {blockSearch && (Object.entries(groupedBlocks) as [string, any[]][]).every(([_, blocks]) =>
                    blocks.filter((b: any) =>
                        b.label.toLowerCase().includes(blockSearch.toLowerCase()) ||
                        (b.description && b.description.toLowerCase().includes(blockSearch.toLowerCase()))
                    ).length === 0
                ) && (
                    <div className="text-center py-8 px-4">
                        <Search size={28} className="mx-auto text-slate-300 mb-3" />
                        <p className="text-sm text-slate-500 font-semibold mb-1">{t('sidebar.noBlocksFound', { query: blockSearch })}</p>
                        <button onClick={() => setLocalSearch('')} className="text-xs font-bold text-violet-500 hover:text-violet-600 underline underline-offset-2">{t('sidebar.clearSearch')}</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const Sidebar: React.FC<any> = ({
    handleAppendCode,
    handleReplaceCode,
    handleGenerateSprite,
    isGeneratingSprite,
    isMobileDrawerOpen = false,
    onCloseMobileDrawer,
}) => {
    const { toast } = useToast();
    const [designTab, setDesignTab] = useState<'sprite' | 'animations'>('sprite');
    const [isBlockListLoading, setIsBlockListLoading] = useState(true);
    const [localSearch, setLocalSearch] = useState('');
    const debouncedSearch = useDebounce(localSearch, 300);
    const isSearchDebouncing = localSearch !== debouncedSearch;
    const [isCollapsed, setIsCollapsed] = useState(window.innerWidth < 768);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const drawerRef = useRef<HTMLDivElement>(null);
    const drawerTouchStart = useRef(0);

    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth < 768);
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    useEffect(() => {
        if (isMobileDrawerOpen && isMobile) {
            document.body.style.overflow = 'hidden';
        } else if (isMobile) {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isMobileDrawerOpen, isMobile]);

    const handleDrawerBackdropClick = useCallback((e: React.MouseEvent) => {
        if (e.target === e.currentTarget) onCloseMobileDrawer?.();
    }, [onCloseMobileDrawer]);

    const handleDrawerTouchStart = useCallback((e: React.TouchEvent) => {
        drawerTouchStart.current = e.touches[0].clientX;
    }, []);

    const handleDrawerTouchEnd = useCallback((e: React.TouchEvent) => {
        if (e.changedTouches[0].clientX - drawerTouchStart.current < -50) {
            onCloseMobileDrawer?.();
        }
    }, [onCloseMobileDrawer]);

    const {
        mode,
        activeTab, setActiveTab,
        setShowHome,
        setShowProfile,
        leftPanelWidth, setLeftPanelWidth,
        appState, updateAppState,
        spriteState, updateSpriteState,
        commands,
        setShowPixelEditor,
        setShowVectorEditor,
        setShowParticleEditor,
        setShowMusicStudio,
        setShowSoundRecorder,
        setShowAssetManager,
        setShowAI3DCreator,
        setShowMusicGenerator,
        setShowSpriteExtractor,
        circuitSearch, setCircuitSearch,
        blockSearch, setBlockSearch,
        expandedCategories, setExpandedCategories,
        setShowStats,
        activeMission, setActiveMission,
        highContrast, setHighContrast,
        beginnerMode, setBeginnerMode,
        circuitComponents, setCircuitComponents,
        setProject,
    } = useStore();

    const handleQuickAddBlock = useCallback((def: BlockDefinition) => {
        handleAppendCode([{
            id: crypto.randomUUID(),
            type: def.type,
            params: { ...def.defaultParams },
        }]);
        playSoundEffect('click');
    }, [handleAppendCode]);

    const handleQuickAddPart = useCallback((comp: any) => {
        const count = circuitComponents.length;
        const col = count % 3;
        const row = Math.floor(count / 3);
        const newPart = {
            id: crypto.randomUUID(),
            type: comp.type,
            label: comp.label,
            x: 65 + col * 80,
            y: 65 + (row % 3) * 80,
            pin: Math.min(13, count % 14),
            rotation: 0,
        };
        setCircuitComponents([...circuitComponents, newPart as any]);
        playSoundEffect('click');
        toast('success', `Placed ${comp.label} on workbench!`);
    }, [circuitComponents, setCircuitComponents, toast]);

    const handleExportProjectJson = useCallback(() => {
        const state = useStore.getState();
        const payload = state.currentProject
            ? {
                ...state.currentProject,
                data: {
                    commands: state.commands,
                    hardwareState: state.hardwareState,
                    spriteState: state.spriteState,
                    appState: state.appState,
                    circuitComponents: state.circuitComponents,
                    wires: state.wires,
                    pcbColor: state.pcbColor,
                    assets: state.assets,
                },
            }
            : { name: 'KidCode Project', mode: state.mode, data: { commands: state.commands } };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(payload.name || 'kidcode-project').replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }, []);

    const handleImportProjectJson = useCallback((file: File) => {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || '{}'));
                if (parsed && parsed.data && parsed.mode) {
                    setProject(parsed);
                    toast('success', `Imported "${parsed.name || 'Project'}"!`);
                } else {
                    toast('error', 'That file is not a valid KidCode project JSON.');
                }
            } catch {
                toast('error', 'Could not read project file.');
            }
        };
        reader.readAsText(file);
    }, [setProject, toast]);

    useEffect(() => {
        const timer = setTimeout(() => setIsBlockListLoading(false), 200);
        return () => clearTimeout(timer);
    }, [mode]);

    useEffect(() => {
        setBlockSearch(debouncedSearch);
    }, [debouncedSearch, setBlockSearch]);

    useEffect(() => {
        setLocalSearch(blockSearch);
    }, []);


    const pythonCode = exportToPython(commands, mode);
    const jsCode = exportToJavaScript(commands, mode);

    const groupedBlocks = (AVAILABLE_BLOCKS[mode] as BlockDefinition[]).reduce((acc, block) => {
        const cat = block.category || 'Other';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(block);
        return acc;
    }, {} as Record<string, BlockDefinition[]>);

    const groupedComponents = CIRCUIT_PALETTE.reduce((acc, comp) => {
        const cat = comp.category || 'Other';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(comp);
        return acc;
    }, {} as Record<string, any[]>);

    return (
        <div className="flex h-full relative">
            {isMobile && (
                <>
                    <div
                        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm ${isMobileDrawerOpen ? 'backdrop-enter' : 'hidden'}`}
                        onClick={handleDrawerBackdropClick}
                    />
                    <div
                        ref={drawerRef}
                        className={`fixed top-14 left-0 bottom-0 z-50 flex sculpted gpu-accelerated ${isMobileDrawerOpen ? 'drawer-enter' : 'hidden'}`}
                        onTouchStart={handleDrawerTouchStart}
                        onTouchEnd={handleDrawerTouchEnd}
                    >
                        <SidebarDock
                            mode={mode}
                            activeTab={activeTab}
                            onTabChange={setActiveTab}
                            onHome={() => { setShowHome(true); onCloseMobileDrawer?.(); }}
                            onOpenProfile={() => { setShowProfile(true); onCloseMobileDrawer?.(); }}
                            onShowStats={() => { setShowStats(true); onCloseMobileDrawer?.(); }}
                        />
                        <div className="w-72 glass border-r border-slate-200 flex flex-col h-full relative z-20 min-h-0">
                            <SidebarTabContent
                                activeTab={activeTab} mode={mode} designTab={designTab} setDesignTab={setDesignTab}
                                localSearch={localSearch} setLocalSearch={setLocalSearch} blockSearch={blockSearch}
                                isSearchDebouncing={isSearchDebouncing} isBlockListLoading={isBlockListLoading}
                                groupedBlocks={groupedBlocks} groupedComponents={groupedComponents}
                                circuitSearch={circuitSearch} setCircuitSearch={setCircuitSearch}
                                expandedCategories={expandedCategories} setExpandedCategories={setExpandedCategories}
                                pythonCode={pythonCode} jsCode={jsCode} toast={toast}
                                spriteState={spriteState} updateSpriteState={updateSpriteState} handleGenerateSprite={handleGenerateSprite}
                                isGeneratingSprite={isGeneratingSprite} handleAppendCode={handleAppendCode}
                                handleReplaceCode={handleReplaceCode} handleQuickAddBlock={handleQuickAddBlock}
                                handleQuickAddPart={handleQuickAddPart} setShowPixelEditor={setShowPixelEditor}
                                setShowVectorEditor={setShowVectorEditor}
                                setShowParticleEditor={setShowParticleEditor} setShowMusicStudio={setShowMusicStudio}
                                setShowSoundRecorder={setShowSoundRecorder} setShowAssetManager={setShowAssetManager}
                                setShowAI3DCreator={setShowAI3DCreator} setShowMusicGenerator={setShowMusicGenerator}
                                setShowSpriteExtractor={setShowSpriteExtractor}
                                appState={appState} updateAppState={updateAppState}
                                highContrast={highContrast} setHighContrast={setHighContrast}
                                beginnerMode={beginnerMode} setBeginnerMode={setBeginnerMode}
                                handleExportProjectJson={handleExportProjectJson}
                                handleImportProjectJson={handleImportProjectJson}
                            />
                        </div>
                    </div>
                </>
            )}

            {!isMobile && (
                <>
                    <SidebarDock
                        mode={mode}
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        onHome={() => setShowHome(true)}
                        onOpenProfile={() => setShowProfile(true)}
                        onShowStats={() => setShowStats(true)}
                    />

                    {activeMission && (
                        <div className="p-3 border-b border-slate-200">
                            <MissionProgress
                                mission={activeMission}
                                progress={50}
                                tasks={[
                                    { description: 'Add 5 blocks', completed: true },
                                    { description: 'Run your code', completed: false },
                                    { description: 'Save project', completed: false }
                                ]}
                                onDismiss={() => setActiveMission(null)}
                            />
                        </div>
                    )}

                    <button
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-violet-500 rounded-full flex items-center justify-center text-white text-xs z-10 hover:bg-violet-600 transition-colors shadow-sm"
                        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {isCollapsed ? '›' : '‹'}
                    </button>

                    <div className={`${isCollapsed ? 'w-16' : 'w-72'} glass border-r border-slate-200 flex flex-col h-full transition-all duration-300 ease-in-out relative z-20 min-h-0 sculpted`}>
                        {isCollapsed ? (
                            <div className="flex flex-col items-center gap-2 p-2">
                                <button onClick={() => { setActiveTab('code'); setLocalSearch(''); setIsCollapsed(false); }} className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" title="Blocks">
                                    <Palette size={18} className="text-slate-600" />
                                </button>
                                <button onClick={() => { setActiveTab('design'); setDesignTab('sprite'); setIsCollapsed(false); }} className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" title="Design">
                                    <Paintbrush size={18} className="text-slate-600" />
                                </button>
                                <button onClick={() => { setActiveTab('export'); setIsCollapsed(false); }} className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" title="Export">
                                    <Code2 size={18} className="text-slate-600" />
                                </button>
                                <button onClick={() => { setActiveTab('ai'); setIsCollapsed(false); }} className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors" title="AI Assistant">
                                    <Sparkles size={18} className="text-slate-600" />
                                </button>
                            </div>
                        ) : (
                            <SidebarTabContent
                                activeTab={activeTab} mode={mode} designTab={designTab} setDesignTab={setDesignTab}
                                localSearch={localSearch} setLocalSearch={setLocalSearch} blockSearch={blockSearch}
                                isSearchDebouncing={isSearchDebouncing} isBlockListLoading={isBlockListLoading}
                                groupedBlocks={groupedBlocks} groupedComponents={groupedComponents}
                                circuitSearch={circuitSearch} setCircuitSearch={setCircuitSearch}
                                expandedCategories={expandedCategories} setExpandedCategories={setExpandedCategories}
                                pythonCode={pythonCode} jsCode={jsCode} toast={toast}
                                spriteState={spriteState} updateSpriteState={updateSpriteState} handleGenerateSprite={handleGenerateSprite}
                                isGeneratingSprite={isGeneratingSprite} handleAppendCode={handleAppendCode}
                                handleReplaceCode={handleReplaceCode} handleQuickAddBlock={handleQuickAddBlock}
                                handleQuickAddPart={handleQuickAddPart} setShowPixelEditor={setShowPixelEditor}
                                setShowVectorEditor={setShowVectorEditor}
                                setShowParticleEditor={setShowParticleEditor} setShowMusicStudio={setShowMusicStudio}
                                setShowSoundRecorder={setShowSoundRecorder} setShowAssetManager={setShowAssetManager}
                                setShowAI3DCreator={setShowAI3DCreator} setShowMusicGenerator={setShowMusicGenerator}
                                setShowSpriteExtractor={setShowSpriteExtractor}
                                appState={appState} updateAppState={updateAppState}
                                highContrast={highContrast} setHighContrast={setHighContrast}
                                beginnerMode={beginnerMode} setBeginnerMode={setBeginnerMode}
                                handleExportProjectJson={handleExportProjectJson}
                                handleImportProjectJson={handleImportProjectJson}
                            />
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default React.memo(Sidebar);
