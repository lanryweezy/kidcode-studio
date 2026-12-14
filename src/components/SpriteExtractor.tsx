import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { X, Scissors, Grid, Check, Upload, Image as ImageIcon } from 'lucide-react';
import { playSoundEffect } from '../services/soundService';

const SpriteExtractor: React.FC<{ onSpriteExtracted: (frames: string[]) => void; onClose: () => void }> = ({
  onSpriteExtracted,
  onClose,
}) => {
  const { updateSpriteState } = useStore();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [gridSize, setGridSize] = useState({ w: 32, h: 32 });
  const [frames, setFrames] = useState<string[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Draw the uploaded sprite sheet onto the preview canvas whenever image changes
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = image.naturalWidth || image.width;
    canvas.height = image.naturalHeight || image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }, [image]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setFrames([]);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const safeW = Math.max(4, Math.min(512, Math.floor(gridSize.w) || 32));
  const safeH = Math.max(4, Math.min(512, Math.floor(gridSize.h) || 32));

  const sliceFrames = () => {
    if (!image) return;
    const imgW = image.naturalWidth || image.width;
    const imgH = image.naturalHeight || image.height;
    const cols = Math.min(64, Math.max(1, Math.floor(imgW / safeW)));
    const rows = Math.min(64, Math.max(1, Math.floor(imgH / safeH)));
    const newFrames: string[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = safeW;
        offCanvas.height = safeH;
        const offCtx = offCanvas.getContext('2d');
        if (offCtx) {
          offCtx.drawImage(image, c * safeW, r * safeH, safeW, safeH, 0, 0, safeW, safeH);
          newFrames.push(offCanvas.toDataURL('image/png'));
        }
      }
    }
    setFrames(newFrames);
    playSoundEffect('click');
  };

  const handleSave = () => {
    if (frames.length === 0) return;
    updateSpriteState({ texture: frames[0], frames, currentAnimation: null, emoji: '' });
    onSpriteExtracted(frames);
    onClose();
    playSoundEffect('powerup');
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Sprite Sheet Slicer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border-2 border-cyan-500 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 bg-cyan-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Scissors size={28} />
            <div>
              <h2 className="text-2xl font-black tracking-tight">Sprite Sheet Slicer</h2>
              <p className="text-xs font-bold opacity-85 uppercase tracking-wider">Turn PNG or SVG sheets into animation frames</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close sprite slicer" className="p-2 hover:bg-white/20 rounded-full transition-colors">
            <X size={22} />
          </button>
        </div>

        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
          <div className="w-full md:w-64 bg-slate-50 p-5 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col gap-5 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3.5 bg-white border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-cyan-500 hover:text-cyan-600 transition-colors"
            >
              <Upload size={22} />
              <span className="text-xs font-bold uppercase">Upload Sprite Sheet</span>
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.svg" onChange={handleFileUpload} />

            {image && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase block mb-1.5">Frame Width (px)</label>
                  <input
                    type="number"
                    min={4}
                    max={512}
                    value={gridSize.w}
                    onChange={(e) => setGridSize({ ...gridSize, w: Math.max(4, Number(e.target.value) || 4) })}
                    className="w-full p-2 rounded-lg bg-white border border-slate-300 outline-none font-mono text-center text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase block mb-1.5">Frame Height (px)</label>
                  <input
                    type="number"
                    min={4}
                    max={512}
                    value={gridSize.h}
                    onChange={(e) => setGridSize({ ...gridSize, h: Math.max(4, Number(e.target.value) || 4) })}
                    className="w-full p-2 rounded-lg bg-white border border-slate-300 outline-none font-mono text-center text-sm"
                  />
                </div>
                <button
                  onClick={sliceFrames}
                  className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2"
                >
                  <Grid size={17} /> Slice Frames
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-slate-100 p-6 flex flex-col items-center justify-center overflow-auto min-h-[300px]">
            {!image ? (
              <div className="text-slate-500 flex flex-col items-center gap-3 text-center">
                <ImageIcon size={52} className="opacity-25" />
                <p className="font-bold text-slate-700">Upload a sprite sheet to start</p>
                <p className="text-xs text-slate-500 max-w-xs">
                  Works with PNG, WebP, or SVG grids. Set frame width and height, then slice into animation frames.
                </p>
              </div>
            ) : (
              <div className="relative max-w-full max-h-full overflow-auto border-2 border-slate-300 rounded-xl shadow-inner bg-white">
                <canvas
                  ref={canvasRef}
                  width={image.naturalWidth || image.width}
                  height={image.naturalHeight || image.height}
                  className="block"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(6, 182, 212, 0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(6, 182, 212, 0.7) 1px, transparent 1px)',
                    backgroundSize: `${safeW}px ${safeH}px`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {frames.length > 0 && (
          <div className="bg-slate-50 border-t border-slate-200 p-4 flex gap-3 overflow-x-auto items-center">
            {frames.map((frame, i) => (
              <div key={i} className="w-14 h-14 bg-white rounded-xl border border-slate-200 shrink-0 p-1 flex items-center justify-center">
                <img src={frame} alt={`Sprite frame ${i + 1}`} className="max-w-full max-h-full object-contain" />
              </div>
            ))}
            <div className="w-px h-10 bg-slate-300 mx-1 shrink-0" />
            <button
              onClick={handleSave}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md flex items-center gap-2 shrink-0"
            >
              <Check size={18} /> Use {frames.length} Frames
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpriteExtractor;
