import React, { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { Sparkles, X, Play, Settings2 } from 'lucide-react';

const ParticleEditor: React.FC = () => {
  const { showParticleEditor, setShowParticleEditor, particleSettings, setParticleSettings } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<any[]>([]);

  useEffect(() => {
    if (!showParticleEditor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowParticleEditor(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showParticleEditor, setShowParticleEditor]);

  useEffect(() => {
    if (!showParticleEditor || !canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    let raf: number;

    const render = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, 300, 300);

      for (let i = particles.current.length - 1; i >= 0; i--) {
        const p = particles.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity || 0.06;
        p.life -= 0.02;
        if (p.life <= 0) {
          particles.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size * p.life), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(raf);
  }, [showParticleEditor]);

  const triggerPreview = () => {
    const { color, speed, size, count, type } = particleSettings;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.3 + Math.random() * 0.7) * speed;
      particles.current.push({
        x: 150,
        y: 150,
        vx: Math.cos(angle) * mag,
        vy: type === 'sparkle' ? Math.sin(angle) * mag - 1.5 : Math.sin(angle) * mag,
        gravity: type === 'poof' ? -0.04 : 0.08,
        size: Math.random() * size + 1.5,
        color,
        life: 1.0,
      });
    }
  };

  if (!showParticleEditor) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Particle FX Studio"
      onClick={() => setShowParticleEditor(false)}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border-2 border-orange-500 overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Side */}
        <div className="flex-1 bg-slate-100 p-6 sm:p-8 flex flex-col items-center justify-center relative">
          <canvas ref={canvasRef} width={300} height={300} className="bg-slate-900 rounded-3xl shadow-inner border-2 border-slate-300" />
          <button
            onClick={triggerPreview}
            className="mt-5 flex items-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl shadow-lg transition-transform active:scale-95"
          >
            <Play size={18} fill="currentColor" /> Test Effect
          </button>
          <div className="absolute top-4 left-6 flex items-center gap-2 text-slate-500 font-bold uppercase text-xs tracking-wider">
            <Sparkles size={15} /> Live FX Preview
          </div>
        </div>

        {/* Controls Side */}
        <div className="w-full md:w-80 bg-white p-6 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Settings2 size={20} className="text-orange-500" /> FX Studio
            </h3>
            <button
              onClick={() => setShowParticleEditor(false)}
              aria-label="Close FX Studio"
              className="p-2 hover:bg-slate-100 rounded-full text-slate-500"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-5 flex-1">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Effect Style</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['explosion', 'sparkle', 'poof'] as const).map((style) => (
                  <button
                    key={style}
                    onClick={() => setParticleSettings({ type: style })}
                    className={`py-2 rounded-xl text-xs font-bold capitalize border transition-colors ${
                      particleSettings.type === style
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">Particle Color</label>
              <input
                type="color"
                value={particleSettings.color}
                onChange={(e) => setParticleSettings({ color: e.target.value })}
                className="w-full h-10 rounded-xl cursor-pointer border border-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">
                Burst Speed ({particleSettings.speed})
              </label>
              <input
                type="range"
                min="1"
                max="20"
                value={particleSettings.speed}
                onChange={(e) => setParticleSettings({ speed: parseInt(e.target.value, 10) })}
                className="w-full accent-orange-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">
                Particle Size ({particleSettings.size})
              </label>
              <input
                type="range"
                min="1"
                max="15"
                value={particleSettings.size}
                onChange={(e) => setParticleSettings({ size: parseInt(e.target.value, 10) })}
                className="w-full accent-orange-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">
                Quantity ({particleSettings.count})
              </label>
              <input
                type="range"
                min="5"
                max="100"
                value={particleSettings.count}
                onChange={(e) => setParticleSettings({ count: parseInt(e.target.value, 10) })}
                className="w-full accent-orange-500"
              />
            </div>
          </div>

          <button
            onClick={() => setShowParticleEditor(false)}
            className="mt-6 w-full py-3 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-black transition-colors"
          >
            Save FX Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default ParticleEditor;
