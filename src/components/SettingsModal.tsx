import React, { useState, useEffect } from 'react';
import {
  Download,
  Upload,
  Keyboard,
  Eye,
  Loader2,
  Check,
  FileJson,
  Trash2,
  ShieldCheck,
  Sparkles,
  Layers,
  ExternalLink,
} from 'lucide-react';
import { exportAllData, deleteAllData } from '../services/gdprService';
import { useStore } from '../store/useStore';

interface SettingsModalProps {
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  highContrast,
  setHighContrast,
  onExport,
  onImport,
}) => {
  const aiEnabled = useStore((s) => s.aiEnabled);
  const setAiEnabled = useStore((s) => s.setAiEnabled);
  const beginnerMode = useStore((s) => s.beginnerMode);
  const setBeginnerMode = useStore((s) => s.setBeginnerMode);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportAllSuccess, setExportAllSuccess] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!showDeleteConfirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDeleteConfirm(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showDeleteConfirm]);

  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    await new Promise((r) => setTimeout(r, 250));
    onExport();
    setIsExporting(false);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 2000);
  };

  const handleImport = async (file: File) => {
    setIsImporting(true);
    setImportSuccess(false);
    await new Promise((r) => setTimeout(r, 250));
    onImport(file);
    setIsImporting(false);
    setImportSuccess(true);
    setTimeout(() => setImportSuccess(false), 2000);
  };

  const handleExportAll = async () => {
    setIsExportingAll(true);
    setExportAllSuccess(false);
    try {
      await exportAllData();
      setExportAllSuccess(true);
      setTimeout(() => setExportAllSuccess(false), 2000);
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleDeleteAll = async () => {
    setIsDeleting(true);
    setDeleteSuccess(false);
    try {
      await deleteAllData();
      setDeleteSuccess(true);
      setShowDeleteConfirm(false);
      setTimeout(() => setDeleteSuccess(false), 2000);
    } finally {
      setIsDeleting(false);
    }
  };

  const shortcuts = [
    { key: 'Ctrl + Z', desc: 'Undo' },
    { key: 'Ctrl + Y', desc: 'Redo' },
    { key: 'Ctrl + S', desc: 'Save Project' },
    { key: 'Click / Drag', desc: 'Add or Reorder Block' },
    { key: 'Right Click', desc: 'Block Options' },
  ];

  return (
    <div className="h-full flex flex-col bg-white transition-colors">
      <div className="p-4 bg-slate-50 border-b border-slate-200">
        <h3 className="font-bold text-slate-800 text-lg">Settings &amp; Safety</h3>
        <p className="text-xs text-slate-500">Parental controls, accessibility, and local data</p>
      </div>

      <div className="p-5 space-y-5 overflow-y-auto custom-scrollbar flex-1">
        {/* Parental Controls */}
        <section className="bg-violet-50/60 rounded-2xl border border-violet-200/70 p-4 space-y-4">
          <h4 className="text-xs font-bold text-violet-700 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck size={14} /> Parental Controls &amp; Kid Mode
          </h4>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-violet-100 text-violet-700">
                <Sparkles size={18} />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-800">AI Coding Helper</div>
                <div className="text-xs text-slate-500">
                  Turn off to disable all AI chat, sprite, and music requests.
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={aiEnabled}
              aria-label={aiEnabled ? 'Disable AI features' : 'Enable AI features'}
              onClick={() => setAiEnabled(!aiEnabled)}
              className={`w-12 h-6 rounded-full relative shrink-0 transition-colors duration-200 ${
                aiEnabled ? 'bg-violet-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200 shadow-sm ${
                  aiEnabled ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-violet-200/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                <Layers size={18} />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-800">Kid-Friendly Starter Blocks</div>
                <div className="text-xs text-slate-500">
                  Show focused core blocks first (toggle off for full pro library).
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={beginnerMode}
              aria-label={beginnerMode ? 'Show all blocks' : 'Enable beginner block mode'}
              onClick={() => setBeginnerMode(!beginnerMode)}
              className={`w-12 h-6 rounded-full relative shrink-0 transition-colors duration-200 ${
                beginnerMode ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200 shadow-sm ${
                  beginnerMode ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Accessibility */}
        <section className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Accessibility</h4>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                <Eye size={18} />
              </div>
              <div>
                <div className="font-bold text-sm text-slate-800">High Contrast</div>
                <div className="text-xs text-slate-500">Increases border and text visibility</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={() => setHighContrast(!highContrast)}
              className={`w-12 h-6 rounded-full relative shrink-0 transition-colors duration-200 ${
                highContrast ? 'bg-amber-500' : 'bg-slate-300'
              }`}
              aria-label={highContrast ? 'Disable high contrast mode' : 'Enable high contrast mode'}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200 shadow-sm ${
                  highContrast ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Data Management */}
        <section className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Project Backup</h4>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex flex-col items-center justify-center gap-2 p-3.5 bg-white border border-slate-200 hover:border-violet-300 rounded-xl transition-all group hover:shadow-sm disabled:opacity-50"
            >
              {isExporting ? (
                <Loader2 size={20} className="text-violet-500 animate-spin" />
              ) : exportSuccess ? (
                <Check size={20} className="text-emerald-500" />
              ) : (
                <Download size={20} className="text-slate-500 group-hover:text-violet-600" />
              )}
              <span className="text-xs font-bold text-slate-700">
                {isExporting ? 'Exporting...' : exportSuccess ? 'Saved!' : 'Export JSON'}
              </span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="flex flex-col items-center justify-center gap-2 p-3.5 bg-white border border-slate-200 hover:border-emerald-300 rounded-xl transition-all group hover:shadow-sm disabled:opacity-50"
            >
              {isImporting ? (
                <Loader2 size={20} className="text-emerald-500 animate-spin" />
              ) : importSuccess ? (
                <Check size={20} className="text-emerald-500" />
              ) : (
                <Upload size={20} className="text-slate-500 group-hover:text-emerald-600" />
              )}
              <span className="text-xs font-bold text-slate-700">
                {isImporting ? 'Importing...' : importSuccess ? 'Loaded!' : 'Import JSON'}
              </span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".json"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleImport(e.target.files[0]);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </section>

        {/* Privacy & Data Rights */}
        <section className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Privacy &amp; Data Rights
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleExportAll}
              disabled={isExportingAll}
              className="flex flex-col items-center justify-center gap-2 p-3.5 bg-white border border-slate-200 hover:border-blue-300 rounded-xl transition-all group hover:shadow-sm disabled:opacity-50"
            >
              {isExportingAll ? (
                <Loader2 size={20} className="text-blue-500 animate-spin" />
              ) : exportAllSuccess ? (
                <Check size={20} className="text-emerald-500" />
              ) : (
                <FileJson size={20} className="text-slate-500 group-hover:text-blue-600" />
              )}
              <span className="text-xs font-bold text-slate-700">
                {isExportingAll ? 'Exporting...' : exportAllSuccess ? 'Downloaded!' : 'Export All Data'}
              </span>
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isDeleting}
              className="flex flex-col items-center justify-center gap-2 p-3.5 bg-white border border-slate-200 hover:border-red-300 rounded-xl transition-all group hover:shadow-sm disabled:opacity-50"
            >
              {isDeleting ? (
                <Loader2 size={20} className="text-red-500 animate-spin" />
              ) : deleteSuccess ? (
                <Check size={20} className="text-emerald-500" />
              ) : (
                <Trash2 size={20} className="text-slate-500 group-hover:text-red-600" />
              )}
              <span className="text-xs font-bold text-slate-700">
                {isDeleting ? 'Deleting...' : deleteSuccess ? 'Deleted!' : 'Delete All Data'}
              </span>
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-3 text-center">
            Projects and settings are stored locally on this device only.
          </p>
        </section>

        {showDeleteConfirm && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-[80] p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <div
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <h4 className="font-bold text-slate-800 text-lg mb-2">Delete All Local Data?</h4>
              <p className="text-slate-500 text-sm mb-4">
                This will permanently remove all saved projects, preferences, and progress from this browser.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAll}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Delete Everything'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Legal Links */}
        <section className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Legal</h4>
          <div className="space-y-2">
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 hover:border-violet-300 transition-colors group"
            >
              <span className="text-xs font-bold text-slate-700 group-hover:text-violet-600">Privacy Policy</span>
              <ExternalLink size={14} className="text-slate-400" />
            </a>
            <a
              href="/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 hover:border-violet-300 transition-colors group"
            >
              <span className="text-xs font-bold text-slate-700 group-hover:text-violet-600">Terms of Service</span>
              <ExternalLink size={14} className="text-slate-400" />
            </a>
          </div>
        </section>

        {/* Shortcuts */}
        <section className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Keyboard size={14} /> Keyboard Shortcuts
          </h4>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            {shortcuts.map((s, i) => (
              <div key={i} className="flex justify-between items-center px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-600">{s.desc}</span>
                <kbd className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono font-bold text-slate-600">
                  {s.key}
                </kbd>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default SettingsModal;
