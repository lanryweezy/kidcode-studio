import React, { useEffect, useMemo } from 'react';
import { Trophy, Star, Sparkles, X, Rocket, Share2 } from 'lucide-react';

interface FirstWinCelebrationProps {
  projectName: string;
  xpEarned: number;
  onClose: () => void;
}

const CONFETTI_COLORS = ['#fbbf24', '#a855f7', '#3b82f6', '#ef4444', '#22c55e', '#ec4899', '#f97316'];

export const FirstWinCelebration: React.FC<FirstWinCelebrationProps> = ({
  projectName,
  xpEarned,
  onClose
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 4.2 + 2) % 98}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 5) * 0.35}s`,
        duration: `${3 + (i % 3) * 0.7}s`,
      })),
    []
  );

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-label="First Project Milestone"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700 rounded-3xl p-1 shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-500">
        <div className="bg-slate-900 rounded-[22px] p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute top-10 left-10 w-20 h-20 bg-yellow-400/20 rounded-full blur-xl animate-pulse" />
            <div className="absolute bottom-10 right-10 w-32 h-32 bg-purple-400/20 rounded-full blur-xl animate-pulse delay-300" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-blue-400/10 rounded-full blur-2xl" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close celebration"
            className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full transition-colors z-10"
          >
            <X size={20} className="text-white/60 hover:text-white" />
          </button>

          <div className="relative z-10 text-center">
            <div className="mb-6 relative inline-block">
              <div className="absolute inset-0 bg-yellow-400/30 rounded-full blur-2xl animate-pulse" />
              <div className="relative bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full p-6 shadow-xl animate-bounce">
                <Trophy size={48} className="text-white" />
              </div>
              <div className="absolute -top-2 -right-2 bg-green-500 rounded-full p-1.5 shadow-lg">
                <Sparkles size={16} className="text-white" />
              </div>
            </div>

            <h2 className="text-3xl font-black text-white mb-2 tracking-tight">
              CONGRATULATIONS!
            </h2>

            <p className="text-slate-300 text-lg mb-6 font-medium">
              You just ran your first project!
            </p>

            <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-2xl p-4 mb-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Star size={24} className="text-yellow-400 fill-yellow-400" />
                <span className="text-2xl font-black text-yellow-400">+{xpEarned} XP</span>
                <Star size={24} className="text-yellow-400 fill-yellow-400" />
              </div>
              <p className="text-slate-400 text-sm">
                Keep building to level up and unlock rewards!
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-slate-900 font-bold py-4 px-6 rounded-xl transition-all transform hover:scale-[1.02] shadow-lg flex items-center justify-center gap-2"
              >
                <Rocket size={18} /> CONTINUE BUILDING
              </button>

              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.share({
                      title: 'My KidCode Project',
                      text: `I just built "${projectName}" on KidCode Studio!`,
                      url: window.location.href,
                    }).catch(() => {});
                  }}
                  className="w-full bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Share2 size={16} /> Share with Friends
                </button>
              )}
            </div>

            <p className="text-slate-500 text-xs mt-4">
              Complete more projects to unlock badges and level up!
            </p>
          </div>
        </div>
      </div>

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {confettiPieces.map((piece, i) => (
          <div
            key={i}
            className="absolute w-3 h-3 rounded-full animate-in slide-in-from-top duration-1000"
            style={{
              left: piece.left,
              top: '-20px',
              backgroundColor: piece.color,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              animationIterationCount: 'infinite',
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default FirstWinCelebration;
