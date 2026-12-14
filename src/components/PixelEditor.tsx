import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Eraser,
  Check,
  PaintBucket,
  Pencil,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Play,
  Pause,
  Layers,
  Undo2,
  Redo2,
  FlipHorizontal2,
  Download,
} from 'lucide-react';
import { svgToDataUri } from '../services/svgSpriteLibrary';

interface PixelEditorProps {
  initialTexture?: string | null;
  onSave: (textureData: string, frames?: string[]) => void;
  onClose: () => void;
}

const PALETTE = [
  '#0f172a', '#ffffff', '#94a3b8', '#475569',
  '#ef4444', '#f97316', '#f59e0b', '#fde047',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
];

function createEmptyGrid(size: number): string[] {
  return Array(size * size).fill('transparent');
}

function pixelsToDataUrl(pixels: string[], size: number): string {
  const cell = 10;
  const canvas = document.createElement('canvas');
  canvas.width = size * cell;
  canvas.height = size * cell;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  pixels.forEach((color, i) => {
    if (color === 'transparent') return;
    const x = (i % size) * cell;
    const y = Math.floor(i / size) * cell;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, cell, cell);
  });
  return canvas.toDataURL('image/png');
}

function pixelsToSvg(pixels: string[], size: number): string {
  const rects: string[] = [];
  pixels.forEach((color, i) => {
    if (color === 'transparent') return;
    const x = i % size;
    const y = Math.floor(i / size);
    rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" width="128" height="128">${rects.join('')}</svg>`;
}

const PixelEditor: React.FC<PixelEditorProps> = ({ initialTexture, onSave, onClose }) => {
  const [gridSize, setGridSize] = useState<12 | 16>(12);
  const [frameGrids, setFrameGrids] = useState<string[][]>([createEmptyGrid(12)]);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('#7c3aed');
  const [tool, setTool] = useState<'pencil' | 'eraser' | 'fill'>('pencil');
  const [mirrorX, setMirrorX] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [onionSkin, setOnionSkin] = useState(false);
  const [undoStack, setUndoStack] = useState<string[][]>([]);
  const [redoStack, setRedoStack] = useState<string[][]>([]);
  const isDrawingRef = useRef(false);

  const pixels = frameGrids[currentFrameIdx] || createEmptyGrid(gridSize);

  // Load initial texture cleanly scaled to gridSize
  useEffect(() => {
    if (!initialTexture) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = gridSize * 10;
      canvas.height = gridSize * 10;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const loaded: string[] = [];
      for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
          const p = ctx.getImageData(x * 10 + 5, y * 10 + 5, 1, 1).data;
          if (p[3] < 64) {
            loaded.push('transparent');
          } else {
            const hex = `#${((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1)}`;
            loaded.push(hex);
          }
        }
      }
      setFrameGrids([loaded]);
      setCurrentFrameIdx(0);
    };
    img.src = initialTexture;
  }, [initialTexture, gridSize]);

  // Playback timer — reads frameGrids cleanly without mutating pixels
  useEffect(() => {
    if (!isPlaying || frameGrids.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentFrameIdx((prev) => (prev + 1) % frameGrids.length);
    }, 200);
    return () => clearInterval(interval);
  }, [isPlaying, frameGrids.length]);

  const updateCurrentGrid = useCallback(
    (nextGrid: string[], recordUndo = true) => {
      if (recordUndo) {
        setUndoStack((prev) => [...prev.slice(-25), pixels]);
        setRedoStack([]);
      }
      setFrameGrids((prev) => {
        const copy = [...prev];
        copy[currentFrameIdx] = nextGrid;
        return copy;
      });
    },
    [currentFrameIdx, pixels]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setRedoStack((r) => [pixels, ...r]);
      setFrameGrids((grids) => {
        const copy = [...grids];
        copy[currentFrameIdx] = previous;
        return copy;
      });
      return prev.slice(0, -1);
    });
  }, [currentFrameIdx, pixels]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setUndoStack((u) => [...u, pixels]);
      setFrameGrids((grids) => {
        const copy = [...grids];
        copy[currentFrameIdx] = next;
        return copy;
      });
      return rest;
    });
  }, [currentFrameIdx, pixels]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    const onPointerUp = () => {
      isDrawingRef.current = false;
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose, handleUndo, handleRedo]);

  const applyPaintAt = (index: number, isFirstStrokeCell: boolean) => {
    const nextColor = tool === 'eraser' ? 'transparent' : selectedColor;
    if (tool === 'fill') {
      const targetColor = pixels[index];
      if (targetColor === nextColor) return;
      const newPixels = [...pixels];
      const stack = [index];
      const visited = new Set<number>();
      while (stack.length > 0) {
        const i = stack.pop()!;
        if (visited.has(i) || newPixels[i] !== targetColor) continue;
        visited.add(i);
        newPixels[i] = nextColor;
        const x = i % gridSize;
        const y = Math.floor(i / gridSize);
        if (x > 0) stack.push(i - 1);
        if (x < gridSize - 1) stack.push(i + 1);
        if (y > 0) stack.push(i - gridSize);
        if (y < gridSize - 1) stack.push(i + gridSize);
      }
      updateCurrentGrid(newPixels, true);
      return;
    }

    const newPixels = [...pixels];
    newPixels[index] = nextColor;
    if (mirrorX) {
      const x = index % gridSize;
      const y = Math.floor(index / gridSize);
      const mx = gridSize - 1 - x;
      newPixels[y * gridSize + mx] = nextColor;
    }
    updateCurrentGrid(newPixels, isFirstStrokeCell);
  };

  const framePreviews = frameGrids.map((g) => pixelsToDataUrl(g, gridSize));

  const handleSaveAll = () => {
    const freshUrls = frameGrids.map((g) => pixelsToDataUrl(g, gridSize));
    if (freshUrls.length === 1) {
      // Single-frame pixel sprite exported as crisp scalable SVG data URI!
      const svgUri = svgToDataUri(pixelsToSvg(frameGrids[0], gridSize));
      onSave(svgUri, [svgUri]);
    } else {
      onSave(freshUrls[0], freshUrls);
    }
    onClose();
  };

  const handleDownloadSvg = () => {
    const svg = pixelsToSvg(pixels, gridSize);
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixel-sprite-frame-${currentFrameIdx + 1}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addNewFrame = () => {
    setIsPlaying(false);
    setFrameGrids((prev) => [...prev, createEmptyGrid(gridSize)]);
    setCurrentFrameIdx(frameGrids.length);
  };

  const duplicateFrame = () => {
    setIsPlaying(false);
    const copy = [...pixels];
    const next = [...frameGrids];
    next.splice(currentFrameIdx + 1, 0, copy);
    setFrameGrids(next);
    setCurrentFrameIdx(currentFrameIdx + 1);
  };

  const deleteFrame = () => {
    if (frameGrids.length <= 1) return;
    setIsPlaying(false);
    const next = frameGrids.filter((_, i) => i !== currentFrameIdx);
    setFrameGrids(next);
    setCurrentFrameIdx(Math.max(0, currentFrameIdx - 1));
  };

  const handleGridSizeChange = (newSize: 12 | 16) => {
    if (newSize === gridSize) return;
    setIsPlaying(false);
    setGridSize(newSize);
    setFrameGrids([createEmptyGrid(newSize)]);
    setCurrentFrameIdx(0);
    setUndoStack([]);
    setRedoStack([]);
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pixel Sprite Animator"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-5 sm:p-6 w-full max-w-2xl flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center gap-3">
          <div>
            <h3 className="text-xl font-black text-slate-900">Pixel Sprite Animator</h3>
            <p className="text-xs text-slate-500">Draw pixel art frames &amp; export crisp SVG or animations</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs font-bold">
              {([12, 16] as const).map((sz) => (
                <button
                  key={sz}
                  onClick={() => handleGridSizeChange(sz)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    gridSize === sz ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {sz}x{sz}
                </button>
              ))}
            </div>
            <button onClick={onClose} aria-label="Close pixel editor" className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tools Bar */}
        <div className="flex flex-wrap gap-1.5 justify-center items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
          <button onClick={() => setTool('pencil')} className={`p-2 rounded-lg ${tool === 'pencil' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-white'}`} title="Pencil"><Pencil size={17} /></button>
          <button onClick={() => setTool('fill')} className={`p-2 rounded-lg ${tool === 'fill' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-white'}`} title="Fill Bucket"><PaintBucket size={17} /></button>
          <button onClick={() => setTool('eraser')} className={`p-2 rounded-lg ${tool === 'eraser' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-white'}`} title="Eraser"><Eraser size={17} /></button>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <button onClick={() => setMirrorX(!mirrorX)} className={`p-2 rounded-lg ${mirrorX ? 'bg-emerald-100 text-emerald-700' : 'text-slate-600 hover:bg-white'}`} title="Mirror Symmetry"><FlipHorizontal2 size={17} /></button>
          <button onClick={() => setOnionSkin(!onionSkin)} className={`p-2 rounded-lg ${onionSkin ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-white'}`} title="Onion Skin"><Layers size={17} /></button>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <button onClick={handleUndo} disabled={undoStack.length === 0} className="p-2 rounded-lg text-slate-600 hover:bg-white disabled:opacity-35" title="Undo"><Undo2 size={17} /></button>
          <button onClick={handleRedo} disabled={redoStack.length === 0} className="p-2 rounded-lg text-slate-600 hover:bg-white disabled:opacity-35" title="Redo"><Redo2 size={17} /></button>
          <button onClick={() => updateCurrentGrid(createEmptyGrid(gridSize), true)} className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg" title="Clear Frame"><RotateCcw size={17} /></button>
          <button onClick={handleDownloadSvg} className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-violet-300 text-xs font-bold inline-flex items-center gap-1" title="Download SVG">
            <Download size={14} /> .SVG
          </button>
        </div>

        {/* Canvas + Palette */}
        <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start justify-center">
          <div
            className="border-2 border-slate-300 rounded-xl overflow-hidden shadow-inner relative select-none touch-none"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          >
            <div
              className="grid gap-0 relative z-10"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                width: 288,
                height: 288,
              }}
            >
              {pixels.map((color, i) => (
                <div
                  key={i}
                  onPointerDown={() => {
                    isDrawingRef.current = true;
                    applyPaintAt(i, true);
                  }}
                  onPointerEnter={() => {
                    if (isDrawingRef.current) applyPaintAt(i, false);
                  }}
                  className="cursor-crosshair border-[0.5px] border-black/5"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            {onionSkin && currentFrameIdx > 0 && framePreviews[currentFrameIdx - 1] && (
              <img
                src={framePreviews[currentFrameIdx - 1]}
                alt="Previous frame guide"
                className="absolute inset-0 w-full h-full opacity-30 pointer-events-none z-0 filter grayscale"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
          </div>

          <div className="flex flex-col gap-4 flex-1 w-full">
            <div className="border border-slate-200 rounded-2xl p-3 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <img
                  src={framePreviews[currentFrameIdx]}
                  alt="Live sprite preview"
                  className="w-16 h-16 object-contain bg-white border border-slate-200 rounded-xl"
                  style={{ imageRendering: 'pixelated' }}
                />
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Live Preview</span>
                  <span className="text-xs font-bold text-slate-700">
                    Frame {currentFrameIdx + 1} / {frameGrids.length}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={frameGrids.length <= 1}
                aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                className={`p-2.5 rounded-xl disabled:opacity-40 ${
                  isPlaying ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">Colors</span>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
                  <span>Custom:</span>
                  <input
                    type="color"
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                    className="w-7 h-6 rounded border border-slate-300 cursor-pointer"
                  />
                </label>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`w-8 h-8 rounded-lg border-2 transition-transform ${
                      selectedColor === c ? 'border-violet-600 scale-110 shadow-sm' : 'border-slate-200 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Frames Filmstrip */}
        <div className="flex items-center gap-2 overflow-x-auto p-2.5 bg-slate-100 rounded-2xl">
          {framePreviews.map((frame, idx) => (
            <button
              key={idx}
              onClick={() => {
                setIsPlaying(false);
                setCurrentFrameIdx(idx);
              }}
              className={`relative shrink-0 w-12 h-12 border-2 rounded-xl bg-white overflow-hidden transition-all ${
                idx === currentFrameIdx ? 'border-violet-600 ring-2 ring-violet-200' : 'border-slate-300'
              }`}
            >
              <img src={frame} alt={`Frame ${idx + 1}`} className="w-full h-full object-contain" style={{ imageRendering: 'pixelated' }} />
              <span className="absolute bottom-0 right-0 bg-slate-800 text-white text-[9px] px-1 rounded-tl font-bold">{idx + 1}</span>
            </button>
          ))}
          <button
            onClick={addNewFrame}
            aria-label="Add new animation frame"
            className="shrink-0 w-12 h-12 flex items-center justify-center border-2 border-dashed border-slate-300 rounded-xl text-slate-500 hover:text-violet-600 hover:border-violet-400 hover:bg-violet-50 transition-all"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap gap-2">
          <button onClick={duplicateFrame} className="px-3.5 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 text-xs flex items-center gap-1.5">
            <Copy size={14} /> Duplicate Frame
          </button>
          <button onClick={deleteFrame} disabled={frameGrids.length <= 1} className="px-3.5 py-2.5 bg-slate-100 text-rose-600 font-bold rounded-xl hover:bg-rose-50 disabled:opacity-40 text-xs flex items-center gap-1.5">
            <Trash2 size={14} /> Delete Frame
          </button>
          <button onClick={handleSaveAll} className="ml-auto px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md">
            <Check size={16} /> Save to Stage
          </button>
        </div>
      </div>
    </div>
  );
};

export default PixelEditor;
