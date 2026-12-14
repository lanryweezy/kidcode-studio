import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { X, Upload, Box, Trash2, Search, Sparkles, Image as ImageIcon } from 'lucide-react';
import { playSoundEffect } from '../services/soundService';
import { SVG_SPRITE_LIBRARY, sanitizeSvg, svgToDataUri } from '../services/svgSpriteLibrary';

const AssetManagerModal: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const showAssetManager = useStore((s) => s.showAssetManager);
  const setShowAssetManager = useStore((s) => s.setShowAssetManager);
  const assets = useStore((s) => s.assets);
  const addAsset = useStore((s) => s.addAsset);
  const removeAsset = useStore((s) => s.removeAsset);
  const updateSpriteState = useStore((s) => s.updateSpriteState);

  const [tab, setTab] = useState<'library' | 'uploads'>('library');
  const [filter, setFilter] = useState<'all' | 'image' | 'model'>('all');
  const [search, setSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const closeModal = () => {
    setShowAssetManager(false);
    onClose?.();
  };

  useEffect(() => {
    if (!showAssetManager) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showAssetManager]);

  if (!showAssetManager) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.svg')) {
      const reader = new FileReader();
      reader.onload = () => {
        const safe = sanitizeSvg(String(reader.result || ''));
        if (!safe) return;
        addAsset({
          name: file.name,
          type: 'image',
          url: svgToDataUri(safe),
        });
        setTab('uploads');
        playSoundEffect('powerup');
      };
      reader.readAsText(file);
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      const type = file.name.endsWith('.glb') || file.name.endsWith('.gltf') ? 'model' : 'image';
      addAsset({ name: file.name, type, url });
      setTab('uploads');
      playSoundEffect('powerup');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const filteredAssets = assets.filter((a) => {
    const matchesSearch = a.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || a.type === filter;
    return matchesSearch && matchesFilter;
  });

  const filteredLibrary = SVG_SPRITE_LIBRARY.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase()) ||
      s.keywords.some((kw) => kw.includes(search.toLowerCase()))
  );

  const selectAsset = (asset: (typeof assets)[0]) => {
    if (asset.type === 'image') {
      updateSpriteState({ texture: asset.url, frames: [], currentAnimation: null, emoji: '' });
    } else {
      updateSpriteState({ is3D: true, modelUrl: asset.url } as any);
    }
    playSoundEffect('click');
    closeModal();
  };

  const selectLibrarySprite = (dataUri: string) => {
    updateSpriteState({ texture: dataUri, frames: [], currentAnimation: null, emoji: '' });
    playSoundEffect('click');
    closeModal();
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Asset & Vector Sprite Library"
      onClick={closeModal}
    >
      <div
        className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border-2 border-violet-500 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-violet-600 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles size={26} />
            <div>
              <h2 className="text-2xl font-black tracking-tight">Asset &amp; SVG Sprite Library</h2>
              <p className="text-xs font-bold opacity-85 uppercase tracking-wider">
                Pick crisp vector sprites or upload your own PNG, SVG &amp; 3D files
              </p>
            </div>
          </div>
          <button onClick={closeModal} aria-label="Close asset library" className="p-2 hover:bg-white/20 rounded-full transition-colors">
            <X size={22} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="flex bg-white border border-slate-200 rounded-xl p-1 shrink-0">
            <button
              onClick={() => setTab('library')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === 'library' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Vector Library ({SVG_SPRITE_LIBRARY.length})
            </button>
            <button
              onClick={() => setTab('uploads')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                tab === 'uploads' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              My Assets ({assets.length})
            </button>
          </div>

          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sprites, heroes, items, uploads..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>

          {tab === 'uploads' && (
            <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              {(['all', 'image', 'model'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg font-bold text-xs uppercase ${
                    filter === f ? 'bg-violet-600 text-white' : 'text-slate-500'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-2 shrink-0"
          >
            <Upload size={15} /> Upload SVG / PNG / GLB
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.svg,.glb,.gltf" onChange={handleFileUpload} />
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6 bg-white custom-scrollbar">
          {tab === 'library' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredLibrary.map((sprite) => (
                <button
                  key={sprite.id}
                  onClick={() => selectLibrarySprite(sprite.dataUri)}
                  className="group bg-slate-50 rounded-2xl border border-slate-200 hover:border-violet-500 hover:shadow-md transition-all p-3 flex flex-col items-center text-center"
                >
                  <div className="w-20 h-20 flex items-center justify-center mb-2">
                    <img src={sprite.dataUri} alt={sprite.name} className="w-16 h-16 object-contain group-hover:scale-110 transition-transform" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">{sprite.name}</span>
                  <span className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">{sprite.category}</span>
                </button>
              ))}
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-slate-400">
              <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-500 flex items-center justify-center mb-3">
                <ImageIcon size={32} />
              </div>
              <p className="text-lg font-bold text-slate-700 text-center">No uploaded assets yet</p>
              <p className="text-xs text-slate-500 mt-1 text-center max-w-sm">
                Upload your own transparent PNGs, SVG vectors, or GLB 3D models, or save sprites from the SVG Studio.
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-2"
              >
                <Upload size={14} /> Upload First Asset
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => selectAsset(asset)}
                  className="group relative bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden cursor-pointer hover:border-violet-500 hover:shadow-md transition-all"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAsset(asset.id);
                    }}
                    aria-label={`Delete ${asset.name}`}
                    className="absolute top-2 right-2 z-10 p-1.5 rounded-lg bg-white/90 text-slate-500 hover:text-rose-600 hover:bg-rose-50 shadow-sm"
                  >
                    <Trash2 size={13} />
                  </button>
                  <div className="aspect-square flex items-center justify-center p-4 bg-white">
                    {asset.type === 'image' ? (
                      <img src={asset.url} className="max-w-full max-h-full object-contain" alt={asset.name} loading="lazy" />
                    ) : (
                      <Box size={40} className="text-violet-500" />
                    )}
                  </div>
                  <div className="p-2.5 border-t border-slate-100 bg-white">
                    <p className="text-xs font-bold text-slate-700 truncate">{asset.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{asset.type}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 flex justify-between items-center border-t border-slate-200 text-xs text-slate-500">
          <span className="font-semibold flex items-center gap-1.5">
            <Box size={14} /> Saved Project Assets: {assets.length}
          </span>
          <span className="font-semibold text-violet-600">Tip: SVG sprites stay sharp at any zoom level.</span>
        </div>
      </div>
    </div>
  );
};

export default AssetManagerModal;
