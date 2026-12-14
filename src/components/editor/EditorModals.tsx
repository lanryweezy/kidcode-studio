import React, { Suspense, useState, useEffect } from 'react';
import { AppMode } from '../../types';
import { X } from 'lucide-react';
import { useToast } from '../ui/Toast';
import { SkeletonCard } from '../ui/Skeleton';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { equipItem, useItem, unlockSkill, craftItem, Equipment } from '../../services/rpgSystemsExtended';
import { getCharacterStats } from '../../services/rpgEngine';
import { playSoundEffect } from '../../services/soundService';
import { useStore } from '../../store/useStore';
import ErrorBoundary from '../ErrorBoundary';
import type { useEditorController } from '../../hooks/useEditorController';

const NPCModal = React.lazy(() => import('../NPCModal'));
const GameOverModal = React.lazy(() => import('../GameOverModal'));
const ParticleEditor = React.lazy(() => import('../ParticleEditor'));
const HelpModal = React.lazy(() => import('../HelpModal'));
const ProjectStatsModal = React.lazy(() => import('../ProjectStatsModal'));
const QuestStoryEditor = React.lazy(() => import('../game/QuestStoryEditor').then(m => ({ default: m.QuestStoryEditor })));
const PixelEditor = React.lazy(() => import('../PixelEditor'));
const SoundEditor = React.lazy(() => import('../SoundEditor'));
const VariableMonitor = React.lazy(() => import('../VariableMonitor'));
const ProfileModal = React.lazy(() => import('../EnhancedProfileModal'));
const PricingModal = React.lazy(() => import('../PricingModal'));
const MissionOverlay = React.lazy(() => import('../MissionOverlay'));
const MusicStudio = React.lazy(() => import('../MusicStudio'));
const SoundRecorder = React.lazy(() => import('../SoundRecorder'));
const CodePageManager = React.lazy(() => import('../CodePageManager'));
const AI3DCreator = React.lazy(() => import('../AI3DCreator'));
const MusicGenerator = React.lazy(() => import('../MusicGenerator'));
const SpriteExtractor = React.lazy(() => import('../SpriteExtractor'));
const AssetManagerModal = React.lazy(() => import('../AssetManagerModal'));
const TutorialLauncher = React.lazy(() => import('../TutorialSystem'));
const FirstWinCelebration = React.lazy(() => import('../FirstWinCelebration'));
const XPNotification = React.lazy(() => import('../XPNotification'));
const EquipmentPanel = React.lazy(() => import('../game/EquipmentPanel').then(m => ({ default: m.default || m.EquipmentPanel })));
const CraftingPanel = React.lazy(() => import('../game/CraftingPanel').then(m => ({ default: m.default || m.CraftingPanel })));
const SkillTreePanel = React.lazy(() => import('../game/SkillTreePanel').then(m => ({ default: m.default || m.SkillTreePanel })));
const ShopOverlay = React.lazy(() => import('../game/ShopOverlay').then(m => ({ default: m.default || m.ShopOverlay })));
const AdminPanel = React.lazy(() => import('../AdminPanel'));
const TeacherDashboard = React.lazy(() => import('../TeacherDashboard'));
const StudioManager = React.lazy(() => import('../StudioManager'));
const StudioDetail = React.lazy(() => import('../StudioDetail'));
const AddToStudio = React.lazy(() => import('../AddToStudio'));
const MarketplaceModal = React.lazy(() => import('../MarketplaceModal'));
const SvgVectorEditor = React.lazy(() => import('../SvgVectorEditor'));
const SettingsModal = React.lazy(() => import('../SettingsModal'));

type ControllerProps = ReturnType<typeof useEditorController>;

type EditorModalsProps = ControllerProps;

const EditorModals: React.FC<EditorModalsProps> = React.memo((props) => {
    const { toast } = useToast();
    const [showAdmin, setShowAdmin] = useState(false);
    const [showTeacherDashboard, setShowTeacherDashboard] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'A') {
                e.preventDefault();
                setShowAdmin(true);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    const {
        showProfile, setShowProfile, userProfile, setUserProfile, setProject,
        showPricing, setShowPricing, handleUpgrade,
        showPixelEditor, setShowPixelEditor, spriteState, updateSpriteState,
        showSoundEditor, setShowSoundEditor,
        showMusicStudio, setShowMusicStudio,
        showSoundRecorder, setShowSoundRecorder,
        showAssetManager, setShowAssetManager,
        showVariables, setShowVariables, mode, appState,
        showMissions, setShowMissions, activeMission,
        showFirstWinCelebration, setShowFirstWinCelebration, currentProject,
        xpNotifications, setXpNotifications,
        showCodePageManager, setShowCodePageManager, commands,
        handleScreenChange, handleCreateScreen, handleDeleteScreen,
        showAI3DCreator, setShowAI3DCreator, handle3DAssetGenerated,
        showMusicGenerator, setShowMusicGenerator,
        showSpriteExtractor, setShowSpriteExtractor,
        showTutorial, setShowTutorial,
        showSpritePrompt, setShowSpritePrompt,
        spritePromptText, setSpritePromptText,
        handleConfirmSprite, localIsGeneratingSprite,
        showStats, setShowStats,
        showQuestEditor, setShowQuestEditor,
        showEquipment, setShowEquipment,
        showCrafting, setShowCrafting,
        showSkillTree, setShowSkillTree,
        showShopOverlay, setShowShopOverlay,
        showStudioManager, setShowStudioManager,
        showStudioDetail, setShowStudioDetail,
        showAddToStudio, setShowAddToStudio,
        restartCode,
    } = props;

    const showMarketplace = useStore((s) => s.showMarketplace);
    const setShowMarketplace = useStore((s) => s.setShowMarketplace);
    const showVectorEditor = useStore((s) => s.showVectorEditor);
    const setShowVectorEditor = useStore((s) => s.setShowVectorEditor);
    const showSettings = useStore((s) => s.showSettings);
    const setShowSettings = useStore((s) => s.setShowSettings);
    const highContrast = useStore((s) => s.highContrast);
    const setHighContrast = useStore((s) => s.setHighContrast);
    const npcChat = useStore((s) => s.npcChat);
    const gameState = useStore((s) => s.gameState);
    const showParticleEditor = useStore((s) => s.showParticleEditor);
    const showHelp = useStore((s) => s.showHelp);

    return (
        <>
            <ErrorBoundary>
                <Suspense fallback={
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm">
                        <div className="w-10 h-10 border-4 border-slate-200 rounded-full border-t-violet-500 animate-spin" />
                    </div>
                }>
                    {showProfile && <ProfileModal user={userProfile} onClose={() => setShowProfile(false)} onUpdateUser={setUserProfile} onLoadProject={(p) => { setProject(p); setShowProfile(false); }} />}
                    {showPricing && <PricingModal currentPlan={userProfile?.plan || 'free'} onClose={() => setShowPricing(false)} onUpgrade={handleUpgrade} />}
                    {showMarketplace && <MarketplaceModal onClose={() => setShowMarketplace(false)} />}
                    {showVectorEditor && (
                        <SvgVectorEditor
                            onClose={() => setShowVectorEditor(false)}
                            onSave={(dataUri, _rawSvg, name) => {
                                updateSpriteState({ texture: dataUri, frames: [], currentAnimation: null, emoji: '' });
                                useStore.getState().addAsset({ name: name || 'Vector Sprite', type: 'image', url: dataUri });
                                playSoundEffect('powerup');
                                toast('success', `Saved "${name || 'Vector Sprite'}" to your stage and assets!`);
                                setShowVectorEditor(false);
                            }}
                        />
                    )}
                    {showSettings && (
                        <Modal open={showSettings} onClose={() => setShowSettings(false)} title="Settings & Parental Controls" size="lg">
                            <div className="h-[68vh] -m-6">
                                <SettingsModal
                                    highContrast={highContrast}
                                    setHighContrast={setHighContrast}
                                    onExport={() => {
                                        const st = useStore.getState();
                                        const blob = new Blob([JSON.stringify({ name: st.currentProject?.name || 'KidCode Project', mode: st.mode, data: { commands: st.commands } }, null, 2)], { type: 'application/json' });
                                        const url = URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'kidcode-project.json';
                                        a.click();
                                        URL.revokeObjectURL(url);
                                    }}
                                    onImport={(file) => {
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                            try {
                                                const parsed = JSON.parse(String(reader.result || '{}'));
                                                if (parsed?.data && parsed?.mode) {
                                                    setProject(parsed);
                                                    setShowSettings(false);
                                                    toast('success', 'Project imported!');
                                                }
                                            } catch {
                                                toast('error', 'Invalid project JSON file.');
                                            }
                                        };
                                        reader.readAsText(file);
                                    }}
                                />
                            </div>
                        </Modal>
                    )}
                    {showPixelEditor && (
                        <PixelEditor
                            onClose={() => setShowPixelEditor(false)}
                            onSave={(img, frames) => {
                                const validFrames = frames && frames.length > 1 ? frames : [];
                                updateSpriteState({ texture: img, frames: validFrames, currentAnimation: null, emoji: '' });
                                useStore.getState().addAsset({ name: 'Pixel Sprite', type: 'image', url: img });
                                playSoundEffect('powerup');
                                toast('success', validFrames.length > 1 ? `Saved ${validFrames.length}-frame animated sprite!` : 'Saved pixel sprite!');
                                setShowPixelEditor(false);
                            }}
                            initialTexture={spriteState.texture}
                        />
                    )}
                    {showSoundEditor && <SoundEditor onClose={() => setShowSoundEditor(false)} />}
                    {showMusicStudio && <MusicStudio onClose={() => setShowMusicStudio(false)} />}
                    {showSoundRecorder && <SoundRecorder onClose={() => setShowSoundRecorder(false)} />}
                    {showAssetManager && <AssetManagerModal onClose={() => setShowAssetManager(false)} />}
                    {showVariables && <VariableMonitor variables={mode === AppMode.APP ? appState.variables : spriteState.variables} isVisible={showVariables} onClose={() => setShowVariables(false)} />}
                    {showMissions && <MissionOverlay activeMission={activeMission} mode={mode} onSelectMission={(m) => { useStore.getState().setActiveMission(m); }} onClose={() => setShowMissions(false)} />}
                    {showFirstWinCelebration && (
                        <FirstWinCelebration
                            projectName={currentProject?.name || 'Project'}
                            xpEarned={50}
                            onClose={() => setShowFirstWinCelebration(false)}
                        />
                    )}
                    {xpNotifications.map((notification) => (
                        <XPNotification
                            key={notification.id}
                            notification={notification}
                            onComplete={() => setXpNotifications(prev => prev.filter((item) => item.id !== notification.id))}
                        />
                    ))}
                    {showCodePageManager && (
                        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-sm z-[100] overflow-y-auto">
                            <CodePageManager
                                commands={commands}
                                appState={appState}
                                activeScreen={appState.activeScreen}
                                onScreenChange={handleScreenChange}
                                onCreateScreen={handleCreateScreen}
                                onDeleteScreen={handleDeleteScreen}
                            />
                            <button
                                onClick={() => setShowCodePageManager(false)}
                                className="absolute top-4 right-4 p-3 bg-white hover:bg-red-500 hover:text-white rounded-full shadow-2xl transition-all z-50"
                            >
                                <X size={24} />
                            </button>
                        </div>
                    )}
                    {showAI3DCreator && (
                        <AI3DCreator
                            onAssetGenerated={handle3DAssetGenerated}
                            onClose={() => setShowAI3DCreator(false)}
                        />
                    )}
                    {showMusicGenerator && (
                        <MusicGenerator
                            onMusicGenerated={(music: any) => {
                                playSoundEffect('powerup');
                                toast('success', `Music track "${music?.name || 'Synth Track'}" ready for your game!`);
                            }}
                            onClose={() => setShowMusicGenerator(false)}
                        />
                    )}
                    {showSpriteExtractor && (
                        <SpriteExtractor
                            onSpriteExtracted={(frames: string[]) => {
                                if (Array.isArray(frames) && frames.length > 0) {
                                    updateSpriteState({ texture: frames[0], frames, currentAnimation: null, emoji: '' });
                                    toast('success', `Imported ${frames.length} sprite frames!`);
                                }
                            }}
                            onClose={() => setShowSpriteExtractor(false)}
                        />
                    )}
                    {showTutorial && <TutorialLauncher onClose={() => setShowTutorial(false)} />}
                    <Modal open={showSpritePrompt} onClose={() => setShowSpritePrompt(false)} title="Generate a Sprite" size="sm">
                        <div className="space-y-4">
                            <p className="text-slate-600 text-sm">Describe what your sprite should look like!</p>
                            <input
                                type="text"
                                value={spritePromptText}
                                onChange={(e) => setSpritePromptText(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmSprite(); }}
                                placeholder="e.g. a blue robot with big eyes"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 font-bold"
                                autoFocus
                            />
                            <div className="flex gap-2 justify-end">
                                <Button variant="ghost" size="sm" onClick={() => setShowSpritePrompt(false)}>Never mind</Button>
                                <Button variant="primary" size="sm" onClick={handleConfirmSprite} loading={localIsGeneratingSprite}>Generate</Button>
                            </div>
                        </div>
                    </Modal>
                </Suspense>
            </ErrorBoundary>
            {npcChat && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <NPCModal />
                    </Suspense>
                </ErrorBoundary>
            )}
            {(gameState === 'won' || gameState === 'over') && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <GameOverModal onRestart={restartCode} />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showParticleEditor && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <ParticleEditor />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showHelp && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <HelpModal />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showStats && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <ProjectStatsModal onClose={() => setShowStats(false)} />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showQuestEditor && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <QuestStoryEditor onClose={() => setShowQuestEditor(false)} onSave={(nodes) => { toast('success', `Quest saved with ${nodes.length} nodes!`); setShowQuestEditor(false); }} />
                    </Suspense>
                </ErrorBoundary>
            )}

            {showEquipment && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <EquipmentPanel
                            equipment={(spriteState.variables.equipment as Equipment) || { weapon: null, armor: null, accessory: null, cosmetic: null }}
                            inventory={spriteState.inventory}
                            stats={getCharacterStats(spriteState)}
                            onEquip={(item, slot) => {
                                updateSpriteState(equipItem(spriteState, item, slot));
                                playSoundEffect('powerup');
                            }}
                            onUnequip={(slot) => {
                                const equipment = (spriteState.variables.equipment as Equipment) || { weapon: null, armor: null, accessory: null, cosmetic: null };
                                const item = equipment[slot];
                                if (item) {
                                    updateSpriteState(equipItem(spriteState, item, slot));
                                    playSoundEffect('click');
                                }
                            }}
                            onClose={() => setShowEquipment(false)}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showCrafting && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <CraftingPanel
                            inventory={spriteState.inventory}
                            onCraft={(recipe) => {
                                const result = craftItem(spriteState, recipe);
                                if (result.success) {
                                    updateSpriteState(result.state);
                                    playSoundEffect('powerup');
                                }
                            }}
                            onClose={() => setShowCrafting(false)}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showSkillTree && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <SkillTreePanel
                            state={spriteState}
                            onUnlock={(skillId) => {
                                const result = unlockSkill(spriteState, skillId);
                                if (result.success) {
                                    updateSpriteState(result.state);
                                    playSoundEffect('powerup');
                                }
                            }}
                            onClose={() => setShowSkillTree(false)}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showShopOverlay && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <ShopOverlay
                            gold={(spriteState.variables.gold as number) || 0}
                            onBuy={(itemId, price) => {
                                const result = useItem({ ...spriteState, variables: { ...spriteState.variables, gold: ((spriteState.variables.gold as number) || 0) - price } }, itemId);
                                if (result.state) {
                                    updateSpriteState(result.state);
                                    playSoundEffect('coin');
                                }
                            }}
                            onClose={() => setShowShopOverlay(false)}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showAdmin && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <AdminPanel open={showAdmin} onClose={() => setShowAdmin(false)} />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showTeacherDashboard && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <TeacherDashboard open={showTeacherDashboard} onClose={() => setShowTeacherDashboard(false)} />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showStudioManager && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <StudioManager
                            onClose={() => setShowStudioManager(false)}
                            onSelectStudio={(s) => { setShowStudioManager(false); setShowStudioDetail(s.id); }}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showStudioDetail && (
                <ErrorBoundary>
                    <Suspense fallback={<SkeletonCard />}>
                        <StudioDetail studioId={showStudioDetail} onClose={() => setShowStudioDetail(null)} />
                    </Suspense>
                </ErrorBoundary>
            )}
            {showAddToStudio && (
                <ErrorBoundary>
                    <Suspense fallback={null}>
                        <AddToStudio projectId={showAddToStudio} onClose={() => setShowAddToStudio(null)} />
                    </Suspense>
                </ErrorBoundary>
            )}
        </>
    );
});

EditorModals.displayName = 'EditorModals';
export default EditorModals;
