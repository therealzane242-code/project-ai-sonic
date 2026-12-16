import React, { useEffect } from 'react';
import { ChevronRight, Heart, SkipForward } from 'lucide-react';
import { dreamAudio } from '../game/audio';
import type { CutsceneScript } from '../game/types';

interface CutsceneOverlayProps {
  script: CutsceneScript;
  beatIndex: number;
  onNext: () => void;
  onClose: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  script,
  beatIndex,
  onNext,
  onClose,
}) => {
  const beat = script.beats[beatIndex] ?? script.beats[0];
  const isLast = beatIndex >= script.beats.length - 1;
  const isSweet = beat.mood === 'sweet';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dreamAudio.playCutsceneBlip();
        onClose();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        dreamAudio.playCutsceneBlip();
        if (isLast) {
          onClose();
        } else {
          onNext();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isLast, onClose, onNext]);

  const handleSkip = () => {
    dreamAudio.playCutsceneBlip();
    onClose();
  };

  const handleAdvance = () => {
    dreamAudio.playCutsceneBlip();
    if (isLast) {
      onClose();
    } else {
      onNext();
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between">
      {/* Top Cinema Letterbox Bar */}
      <div className="flex items-center justify-between bg-[#050814] px-6 py-4 border-b border-white/10">
        <div>
          <div className="text-xs font-medium text-sky-300">{script.subtitle}</div>
          <div className="font-display text-lg font-bold text-white">{script.title}</div>
        </div>
        <button
          type="button"
          onClick={handleSkip}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
        >
          <SkipForward className="h-3.5 w-3.5" />
          <span>Skip Cutscene [ESC]</span>
        </button>
      </div>

      {/* Floating Pink Hearts celebration during Sonica's kiss beat */}
      {isSweet && (
        <div className="pointer-events-none flex flex-1 items-center justify-center gap-6">
          <Heart className="h-10 w-10 fill-pink-400 text-pink-300 animate-bounce" />
          <Heart className="h-14 w-14 fill-rose-400 text-pink-200 animate-bounce" />
          <Heart className="h-10 w-10 fill-pink-400 text-pink-300 animate-bounce" />
        </div>
      )}

      {/* Bottom Cinema Dialogue Box */}
      <div className="bg-[#050814] border-t border-white/12 px-6 py-5">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <span
              className="font-display text-base font-bold tracking-wide"
              style={{ color: beat.speakerColor }}
            >
              {beat.speaker}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {beatIndex + 1} / {script.beats.length}
            </span>
          </div>

          <p className="mt-2 min-h-[3.25rem] text-base leading-relaxed text-slate-100">
            {beat.text}
          </p>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              Press Space / Enter to continue · Esc to skip
            </span>
            <button
              type="button"
              onClick={handleAdvance}
              className={`flex items-center gap-1.5 rounded-lg px-5 py-2 text-sm font-bold transition-colors whitespace-nowrap ${
                isSweet
                  ? 'bg-pink-500 text-slate-950 hover:bg-pink-400'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              <span>{isLast ? 'Continue' : 'Next'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
