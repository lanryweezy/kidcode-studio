import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  MousePointer2,
  Square,
  Circle,
  Triangle,
  Star,
  Pencil,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  Download,
  Upload,
  Check,
  ArrowUp,
  ArrowDown,
  Grid3x3,
  Layers,
  Sparkles,
} from 'lucide-react';
import { SVG_SPRITE_LIBRARY, sanitizeSvg, svgToDataUri } from '../services/svgSpriteLibrary';

export type VectorTool = 'select' | 'rect' | 'circle' | 'triangle' | 'star' | 'pen';

interface VectorShape {
  id: string;
  type: 'rect' | 'circle' | 'triangle' | 'star' | 'path';
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  points?: Array<{ x: number; y: number }>;
}

interface SvgVectorEditorProps {
  onSave: (dataUri: string, rawSvg: string, name?: string) => void;
  onClose: () => void;
}

const CANVAS_SIZE = 256;

const QUICK_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#fde047',
  '#22c55e', '#10b981', '#06b6d4', '#3b82f6',
  '#6366f1', '#8b5cf6', '#ec4899', '#ffffff',
  '#94a3b8', '#334155', '#0f172a', 'none',
];

function buildStarPoints(cx: number, cy: number, rx: number, ry: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radX = i % 2 === 0 ? rx : rx * 0.45;
    const radY = i % 2 === 0 ? ry : ry * 0.45;
    pts.push(`${(cx + Math.cos(angle) * radX).toFixed(1)},${(cy + Math.sin(angle) * radY).toFixed(1)}`);
  }
  return pts.join(' ');
}

function shapeToSvgMarkup(shape: VectorShape): string {
  const op = shape.opacity < 1 ? ` opacity="${shape.opacity.toFixed(2)}"` : '';
  const strokeAttr = shape.strokeWidth > 0 && shape.stroke !== 'none'
    ? ` stroke="${shape.stroke}" stroke-width="${shape.strokeWidth}" stroke-linejoin="round" stroke-linecap="round"`
    : '';

  if (shape.type === 'rect') {
    return `<rect x="${shape.x.toFixed(1)}" y="${shape.y.toFixed(1)}" width="${Math.max(2, shape.w).toFixed(1)}" height="${Math.max(2, shape.h).toFixed(1)}" rx="8" fill="${shape.fill}"${strokeAttr}${op}/>`;
  }
  if (shape.type === 'circle') {
    const cx = shape.x + shape.w / 2;
    const cy = shape.y + shape.h / 2;
    return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${Math.max(2, shape.w / 2).toFixed(1)}" ry="${Math.max(2, shape.h / 2).toFixed(1)}" fill="${shape.fill}"${strokeAttr}${op}/>`;
  }
  if (shape.type === 'triangle') {
    const p1 = `${(shape.x + shape.w / 2).toFixed(1)},${shape.y.toFixed(1)}`;
    const p2 = `${shape.x.toFixed(1)},${(shape.y + shape.h).toFixed(1)}`;
    const p3 = `${(shape.x + shape.w).toFixed(1)},${(shape.y + shape.h).toFixed(1)}`;
    return `<polygon points="${p1} ${p2} ${p3}" fill="${shape.fill}"${strokeAttr}${op}/>`;
  }
  if (shape.type === 'star') {
    const pts = buildStarPoints(shape.x + shape.w / 2, shape.y + shape.h / 2, shape.w / 2, shape.h / 2);
    return `<polygon points="${pts}" fill="${shape.fill}"${strokeAttr}${op}/>`;
  }
  if (shape.type === 'path' && shape.points && shape.points.length > 1) {
    const d = shape.points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    return `<path d="${d}" fill="none" stroke="${shape.stroke === 'none' ? shape.fill : shape.stroke}" stroke-width="${Math.max(2, shape.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"${op}/>`;
  }
  return '';
}

const SvgVectorEditor: React.FC<SvgVectorEditorProps> = ({ onSave, onClose }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [spriteName, setSpriteName] = useState('My Vector Sprite');
  const [tool, setTool] = useState<VectorTool>('rect');
  const [fillColor, setFillColor] = useState('#7c3aed');
  const [strokeColor, setStrokeColor] = useState('#1e293b');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [showGrid, setShowGrid] = useState(true);
  const [snapGrid, setSnapGrid] = useState(false);

  const [shapes, setShapes] = useState<VectorShape[]>([
    {
      id: 'init-body',
      type: 'rect',
      x: 68,
      y: 72,
      w: 120,
      h: 112,
      fill: '#7c3aed',
      stroke: '#1e293b',
      strokeWidth: 5,
      opacity: 1,
    },
    {
      id: 'init-eye-l',
      type: 'circle',
      x: 92,
      y: 102,
      w: 24,
      h: 24,
      fill: '#ffffff',
      stroke: '#1e293b',
      strokeWidth: 4,
      opacity: 1,
    },
    {
      id: 'init-eye-r',
      type: 'circle',
      x: 140,
      y: 102,
      w: 24,
      h: 24,
      fill: '#ffffff',
      stroke: '#1e293b',
      strokeWidth: 4,
      opacity: 1,
    },
    {
      id: 'init-star',
      type: 'star',
      x: 108,
      y: 28,
      w: 40,
      h: 40,
      fill: '#fde047',
      stroke: '#b45309',
      strokeWidth: 3,
      opacity: 1,
    },
  ]);
  const [importedBgSvg, setImportedBgSvg] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>('init-body');
  const [history, setHistory] = useState<VectorShape[][]>([]);
  const [redoStack, setRedoStack] = useState<VectorShape[][]>([]);

  const [draftShape, setDraftShape] = useState<VectorShape | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const pushHistory = useCallback((current: VectorShape[]) => {
    setHistory((prev) => [...prev.slice(-30), current]);
    setRedoStack([]);
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [shapes, ...r]);
      setShapes(last);
      return prev.slice(0, -1);
    });
  }, [shapes]);

  const redo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setHistory((h) => [...h, shapes]);
      setShapes(next);
      return rest;
    });
  }, [shapes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !(e.target instanceof HTMLInputElement)) {
        pushHistory(shapes);
        setShapes((prev) => prev.filter((s) => s.id !== selectedId));
        setSelectedId(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, undo, redo, selectedId, shapes, pushHistory]);

  const toCanvasPoint = (e: React.PointerEvent<SVGSVGElement>): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
    let y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
    if (snapGrid) {
      x = Math.round(x / 16) * 16;
      y = Math.round(y / 16) * 16;
    }
    return {
      x: Math.max(0, Math.min(CANVAS_SIZE, x)),
      y: Math.max(0, Math.min(CANVAS_SIZE, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasPoint(e);

    if (tool === 'select') {
      // Hit test from top layer downward
      for (let i = shapes.length - 1; i >= 0; i--) {
        const s = shapes[i];
        if (pt.x >= s.x && pt.x <= s.x + s.w && pt.y >= s.y && pt.y <= s.y + s.h) {
          setSelectedId(s.id);
          dragStartRef.current = { x: pt.x, y: pt.y, origX: s.x, origY: s.y };
          pushHistory(shapes);
          return;
        }
      }
      setSelectedId(null);
      return;
    }

    if (tool === 'pen') {
      setDraftShape({
        id: crypto.randomUUID(),
        type: 'path',
        x: pt.x,
        y: pt.y,
        w: 1,
        h: 1,
        fill: 'none',
        stroke: strokeColor === 'none' ? fillColor : strokeColor,
        strokeWidth: Math.max(3, strokeWidth),
        opacity: 1,
        points: [pt],
      });
      return;
    }

    setDraftShape({
      id: crypto.randomUUID(),
      type: tool,
      x: pt.x,
      y: pt.y,
      w: 4,
      h: 4,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth,
      opacity: 1,
    });
    dragStartRef.current = { x: pt.x, y: pt.y, origX: pt.x, origY: pt.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toCanvasPoint(e);

    if (tool === 'select' && dragStartRef.current && selectedId) {
      const dx = pt.x - dragStartRef.current.x;
      const dy = pt.y - dragStartRef.current.y;
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== selectedId) return s;
          if (s.type === 'path' && s.points) {
            const deltaX = dragStartRef.current!.origX + dx - s.x;
            const deltaY = dragStartRef.current!.origY + dy - s.y;
            return {
              ...s,
              x: s.x + deltaX,
              y: s.y + deltaY,
              points: s.points.map((p) => ({ x: p.x + deltaX, y: p.y + deltaY })),
            };
          }
          return {
            ...s,
            x: Math.max(0, Math.min(CANVAS_SIZE - s.w, dragStartRef.current!.origX + dx)),
            y: Math.max(0, Math.min(CANVAS_SIZE - s.h, dragStartRef.current!.origY + dy)),
          };
        })
      );
      return;
    }

    if (!draftShape) return;

    if (draftShape.type === 'path') {
      const nextPoints = [...(draftShape.points || []), pt];
      const xs = nextPoints.map((p) => p.x);
      const ys = nextPoints.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      setDraftShape({
        ...draftShape,
        x: minX,
        y: minY,
        w: Math.max(8, Math.max(...xs) - minX),
        h: Math.max(8, Math.max(...ys) - minY),
        points: nextPoints,
      });
      return;
    }

    if (dragStartRef.current) {
      const startX = dragStartRef.current.x;
      const startY = dragStartRef.current.y;
      setDraftShape({
        ...draftShape,
        x: Math.min(startX, pt.x),
        y: Math.min(startY, pt.y),
        w: Math.max(8, Math.abs(pt.x - startX)),
        h: Math.max(8, Math.abs(pt.y - startY)),
      });
    }
  };

  const handlePointerUp = () => {
    if (draftShape) {
      pushHistory(shapes);
      setShapes((prev) => [...prev, draftShape]);
      setSelectedId(draftShape.id);
      setDraftShape(null);
    }
    dragStartRef.current = null;
  };

  const buildSvgString = (): string => {
    const innerShapes = shapes.map(shapeToSvgMarkup).join('\n  ');
    const bgInner = importedBgSvg
      ? importedBgSvg
          .replace(/^[\s\S]*?<svg[^>]*>/i, '')
          .replace(/<\/svg>[\s\S]*$/i, '')
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}">\n  ${bgInner ? `<g transform="scale(4)">${bgInner}</g>\n  ` : ''}${innerShapes}\n</svg>`;
  };

  const handleSaveToProject = () => {
    const rawSvg = buildSvgString();
    const dataUri = svgToDataUri(rawSvg);
    onSave(dataUri, rawSvg, spriteName.trim() || 'Vector Sprite');
    onClose();
  };

  const handleDownloadSvg = () => {
    const rawSvg = buildSvgString();
    const blob = new Blob([rawSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(spriteName || 'sprite').replace(/\s+/g, '_').toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSvgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const safe = sanitizeSvg(String(reader.result || ''));
      if (safe) {
        pushHistory(shapes);
        setImportedBgSvg(safe);
        setShapes([]);
        setSpriteName(file.name.replace(/\.svg$/i, ''));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedShape = shapes.find((s) => s.id === selectedId) || null;

  const updateSelected = (patch: Partial<VectorShape>) => {
    if (!selectedId) return;
    setShapes((prev) => prev.map((s) => (s.id === selectedId ? { ...s, ...patch } : s)));
  };

  const moveLayer = (dir: -1 | 1) => {
    if (!selectedId) return;
    const idx = shapes.findIndex((s) => s.id === selectedId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= shapes.length) return;
    pushHistory(shapes);
    const copy = [...shapes];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    setShapes(copy);
  };

  const duplicateSelected = () => {
    if (!selectedShape) return;
    pushHistory(shapes);
    const copy: VectorShape = {
      ...selectedShape,
      id: crypto.randomUUID(),
      x: Math.min(CANVAS_SIZE - selectedShape.w, selectedShape.x + 12),
      y: Math.min(CANVAS_SIZE - selectedShape.h, selectedShape.y + 12),
      points: selectedShape.points?.map((p) => ({ x: p.x + 12, y: p.y + 12 })),
    };
    setShapes((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  };

  const renderShapeNode = (shape: VectorShape) => {
    const isSel = shape.id === selectedId;
    if (shape.type === 'rect') {
      return (
        <rect
          key={shape.id}
          x={shape.x}
          y={shape.y}
          width={shape.w}
          height={shape.h}
          rx={8}
          fill={shape.fill}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
          className={isSel ? 'cursor-move' : ''}
        />
      );
    }
    if (shape.type === 'circle') {
      return (
        <ellipse
          key={shape.id}
          cx={shape.x + shape.w / 2}
          cy={shape.y + shape.h / 2}
          rx={shape.w / 2}
          ry={shape.h / 2}
          fill={shape.fill}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={shape.opacity}
        />
      );
    }
    if (shape.type === 'triangle') {
      const pts = `${shape.x + shape.w / 2},${shape.y} ${shape.x},${shape.y + shape.h} ${shape.x + shape.w},${shape.y + shape.h}`;
      return (
        <polygon
          key={shape.id}
          points={pts}
          fill={shape.fill}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeLinejoin="round"
          opacity={shape.opacity}
        />
      );
    }
    if (shape.type === 'star') {
      const pts = buildStarPoints(shape.x + shape.w / 2, shape.y + shape.h / 2, shape.w / 2, shape.h / 2);
      return (
        <polygon
          key={shape.id}
          points={pts}
          fill={shape.fill}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeLinejoin="round"
          opacity={shape.opacity}
        />
      );
    }
    if (shape.type === 'path' && shape.points && shape.points.length > 1) {
      const d = shape.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
      return (
        <path
          key={shape.id}
          d={d}
          fill="none"
          stroke={shape.stroke === 'none' ? shape.fill : shape.stroke}
          strokeWidth={Math.max(2, shape.strokeWidth)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={shape.opacity}
        />
      );
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="SVG Vector Art Studio"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <input
                value={spriteName}
                onChange={(e) => setSpriteName(e.target.value)}
                aria-label="Sprite name"
                className="font-black text-slate-900 text-base bg-transparent border-b border-transparent focus:border-violet-400 outline-none"
              />
              <p className="text-[11px] text-slate-500">Crisp SVG Vector Studio &bull; Scales sharply at any size</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={undo} disabled={history.length === 0} title="Undo" className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40">
              <Undo2 size={16} />
            </button>
            <button onClick={redo} disabled={redoStack.length === 0} title="Redo" className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40">
              <Redo2 size={16} />
            </button>
            <button
              onClick={() => setShowGrid((g) => !g)}
              title="Toggle Grid"
              className={`p-2 rounded-lg border text-xs font-bold ${showGrid ? 'bg-violet-50 border-violet-300 text-violet-700' : 'bg-white border-slate-200 text-slate-600'}`}
            >
              <Grid3x3 size={16} />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Upload size={14} /> Import SVG
            </button>
            <input ref={fileInputRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleImportSvgFile} />
            <button
              onClick={handleDownloadSvg}
              className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download size={14} /> .SVG
            </button>
            <button
              onClick={handleSaveToProject}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Check size={15} /> Use Sprite
            </button>
            <button onClick={onClose} aria-label="Close SVG editor" className="p-2 rounded-lg hover:bg-slate-200 text-slate-500">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-y-auto">
          {/* Left Tools & Starter Stamps */}
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 space-y-5 bg-slate-50/70">
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Drawing Tools</h4>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'select', label: 'Move', icon: MousePointer2 },
                  { id: 'rect', label: 'Box', icon: Square },
                  { id: 'circle', label: 'Circle', icon: Circle },
                  { id: 'triangle', label: 'Triangle', icon: Triangle },
                  { id: 'star', label: 'Star', icon: Star },
                  { id: 'pen', label: 'Draw', icon: Pencil },
                ] as const).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setTool(item.id)}
                      className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-[11px] font-bold transition-all ${
                        tool === item.id
                          ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300'
                      }`}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input type="checkbox" checked={snapGrid} onChange={(e) => setSnapGrid(e.target.checked)} />
                Snap to 16px Grid
              </label>
            </div>

            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Fill Color</h4>
              <div className="grid grid-cols-8 gap-1 mb-2">
                {QUICK_COLORS.map((c) => (
                  <button
                    key={`fill-${c}`}
                    onClick={() => {
                      setFillColor(c);
                      if (selectedShape) updateSelected({ fill: c });
                    }}
                    title={c}
                    className={`w-6 h-6 rounded-md border ${fillColor === c ? 'ring-2 ring-violet-600 border-white' : 'border-slate-300'}`}
                    style={{ background: c === 'none' ? 'repeating-linear-gradient(45deg,#fff,#fff 3px,#ef4444 3px,#ef4444 4px)' : c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Custom:</span>
                <input
                  type="color"
                  value={fillColor === 'none' ? '#7c3aed' : fillColor}
                  onChange={(e) => {
                    setFillColor(e.target.value);
                    if (selectedShape) updateSelected({ fill: e.target.value });
                  }}
                  className="w-8 h-6 rounded cursor-pointer border border-slate-300"
                />
                <span className="text-slate-500 font-semibold ml-2">Outline:</span>
                <input
                  type="color"
                  value={strokeColor === 'none' ? '#1e293b' : strokeColor}
                  onChange={(e) => {
                    setStrokeColor(e.target.value);
                    if (selectedShape) updateSelected({ stroke: e.target.value });
                  }}
                  className="w-8 h-6 rounded cursor-pointer border border-slate-300"
                />
              </div>
              <div className="mt-2">
                <label className="text-[11px] font-semibold text-slate-500 flex justify-between">
                  <span>Outline Thickness</span>
                  <span>{strokeWidth}px</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={14}
                  value={strokeWidth}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setStrokeWidth(val);
                    if (selectedShape) updateSelected({ strokeWidth: val });
                  }}
                  className="w-full accent-violet-600"
                />
              </div>
            </div>

            {/* Starter SVG Stamps */}
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Starter Vector Base</h4>
              <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {SVG_SPRITE_LIBRARY.slice(0, 12).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      pushHistory(shapes);
                      setImportedBgSvg(s.svg);
                      setShapes([]);
                      setSpriteName(s.name);
                    }}
                    title={`Load ${s.name} base`}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 hover:border-violet-400 flex items-center justify-center"
                  >
                    <img src={s.dataUri} alt={s.name} className="w-8 h-8 object-contain" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Center SVG Canvas */}
          <div className="lg:col-span-6 p-6 flex flex-col items-center justify-center bg-slate-100/70">
            <div className="relative bg-white rounded-2xl shadow-lg border-2 border-slate-300 p-2">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="w-[290px] h-[290px] sm:w-[360px] sm:h-[360px] touch-none select-none cursor-crosshair rounded-xl"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                {showGrid && (
                  <defs>
                    <pattern id="vec-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                      <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#cbd5e1" strokeWidth="0.6" />
                    </pattern>
                  </defs>
                )}
                {showGrid && <rect width={CANVAS_SIZE} height={CANVAS_SIZE} fill="url(#vec-grid)" pointerEvents="none" />}

                {importedBgSvg && (
                  <g
                    transform="scale(4)"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeSvg(importedBgSvg)
                        .replace(/^[\s\S]*?<svg[^>]*>/i, '')
                        .replace(/<\/svg>[\s\S]*$/i, ''),
                    }}
                  />
                )}

                {shapes.map(renderShapeNode)}
                {draftShape && renderShapeNode(draftShape)}

                {selectedShape && (
                  <rect
                    x={selectedShape.x - 3}
                    y={selectedShape.y - 3}
                    width={selectedShape.w + 6}
                    height={selectedShape.h + 6}
                    fill="none"
                    stroke="#7c3aed"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    pointerEvents="none"
                  />
                )}
              </svg>
            </div>
            <p className="text-xs text-slate-500 mt-3 font-medium">
              Drag on the canvas to draw shapes, or switch to Move to arrange layers.
            </p>
          </div>

          {/* Right Properties & Layers */}
          <div className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-slate-200 p-4 space-y-4 bg-slate-50/70">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers size={13} /> Layers ({shapes.length})
              </h4>
              <button
                onClick={() => {
                  pushHistory(shapes);
                  setShapes([]);
                  setImportedBgSvg(null);
                  setSelectedId(null);
                }}
                className="text-[11px] font-bold text-rose-600 hover:underline"
              >
                Clear All
              </button>
            </div>

            {selectedShape && (
              <div className="p-3 bg-white rounded-xl border border-violet-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 capitalize">Selected {selectedShape.type}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveLayer(1)} title="Bring Forward" className="p-1 rounded hover:bg-slate-100 text-slate-600"><ArrowUp size={13} /></button>
                    <button onClick={() => moveLayer(-1)} title="Send Backward" className="p-1 rounded hover:bg-slate-100 text-slate-600"><ArrowDown size={13} /></button>
                    <button onClick={duplicateSelected} title="Duplicate" className="p-1 rounded hover:bg-slate-100 text-slate-600"><Copy size={13} /></button>
                    <button
                      onClick={() => {
                        pushHistory(shapes);
                        setShapes((prev) => prev.filter((s) => s.id !== selectedShape.id));
                        setSelectedId(null);
                      }}
                      title="Delete Shape"
                      className="p-1 rounded hover:bg-rose-50 text-rose-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="block">
                    <span className="text-[10px] font-bold text-slate-500">Width</span>
                    <input
                      type="number"
                      min={8}
                      max={256}
                      value={Math.round(selectedShape.w)}
                      onChange={(e) => updateSelected({ w: Math.max(8, Math.min(256, Number(e.target.value) || 8)) })}
                      className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-bold text-slate-500">Height</span>
                    <input
                      type="number"
                      min={8}
                      max={256}
                      value={Math.round(selectedShape.h)}
                      onChange={(e) => updateSelected({ h: Math.max(8, Math.min(256, Number(e.target.value) || 8)) })}
                      className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {[...shapes].reverse().map((s, revIdx) => {
                const layerNum = shapes.length - revIdx;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedId(s.id);
                      setTool('select');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      selectedId === s.id
                        ? 'bg-violet-50 border-violet-400 text-violet-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 capitalize">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-300 shrink-0"
                        style={{ backgroundColor: s.fill === 'none' ? s.stroke : s.fill }}
                      />
                      {s.type} #{layerNum}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {Math.round(s.w)}x{Math.round(s.h)}
                    </span>
                  </button>
                );
              })}
              {shapes.length === 0 && !importedBgSvg && (
                <p className="text-xs text-slate-400 text-center py-6">
                  Pick a shape tool and draw on the canvas!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SvgVectorEditor;
