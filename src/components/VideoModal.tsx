import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({ isOpen, onClose }) => {
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setVideoError(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KidCode Studio Demo Video"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl bg-slate-950 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close demo video"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center bg-black/60 text-white rounded-full hover:bg-white/20 transition-colors"
        >
          <X size={22} />
        </button>
        <div className="aspect-video w-full flex items-center justify-center bg-slate-950">
          {videoError ? (
            <div className="text-center p-8 text-slate-300 space-y-3">
              <AlertCircle size={40} className="mx-auto text-violet-400" />
              <p className="font-bold text-lg text-white">Demo video unavailable right now</p>
              <p className="text-sm text-slate-400">
                Try the interactive block playground on the page or launch the studio directly.
              </p>
            </div>
          ) : (
            <video
              src="/kidcode-feeling.mp4"
              poster="/og-preview.png"
              controls
              autoPlay
              muted
              playsInline
              onError={() => setVideoError(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </div>
    </div>
  );
};
