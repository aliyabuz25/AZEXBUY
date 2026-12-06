import React, { useEffect, useState } from 'react';

export type SplashPhase = 'fade' | 'dock' | 'reveal' | 'done';

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const SplashScreen: React.FC<{ onPhaseChange?: (phase: SplashPhase) => void }> = ({ onPhaseChange }) => {
  const [phase, setPhase] = useState<SplashPhase>('fade');
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  useEffect(() => {
    const measureTarget = () => {
      const el = document.querySelector('[data-purpose="brand-logo"] img') as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setTargetRect({ left: r.left, top: r.top, width: r.width, height: r.height });
        }
      }
    };

    const t1 = window.setTimeout(() => {
      measureTarget();
      setPhase('dock');
    }, 850);

    const t2 = window.setTimeout(() => {
      setPhase('reveal');
    }, 1480);

    const t3 = window.setTimeout(() => {
      setPhase('done');
    }, 2100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  if (phase === 'done') return null;

  const isDocking = phase === 'dock' || phase === 'reveal';
  const isRevealing = phase === 'reveal';

  // Dock icon cleanly onto the left square portion of the navbar logo
  const iconStyle: React.CSSProperties =
    isDocking && targetRect
      ? {
          position: 'fixed',
          left: `${targetRect.left}px`,
          top: `${targetRect.top}px`,
          width: `${targetRect.height}px`,
          height: `${targetRect.height}px`,
          transform: 'translate(0, 0)',
          transition: 'all 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {
          position: 'fixed',
          left: '50%',
          top: '50%',
          width: '96px',
          height: '96px',
          transform: 'translate(-50%, -50%)',
          transition: 'all 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[99999] pointer-events-none overflow-hidden"
      style={{
        backgroundColor: '#ffffff',
        opacity: isDocking ? 0 : 1,
        transition: 'opacity 480ms ease-out 140ms',
      }}
    >
      <style>{`
        @keyframes azexFadeIn {
          0%   { opacity: 0; transform: scale(0.96); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0,36,62,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,36,62,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          opacity: isDocking ? 0 : 1,
          transition: 'opacity 300ms ease-out',
        }}
      />

      {/* Top navy-to-emerald brand hairline */}
      <div
        className="absolute top-0 left-0 right-0 h-[3px]"
        style={{
          background: 'linear-gradient(90deg, #00243E 0%, #00B58D 100%)',
          opacity: isDocking ? 0 : 1,
          transition: 'opacity 300ms ease-out',
        }}
      />

      {/* Centered Logo Icon -> Docks into Navbar Left Edge */}
      <div style={iconStyle} className="flex items-center justify-center">
        <img
          src="/logo-icon.png"
          alt=""
          className="w-full h-full object-contain"
          style={{
            opacity: isRevealing ? 0 : 1,
            animation: isDocking ? 'none' : 'azexFadeIn 700ms ease-out forwards',
            transition: 'opacity 220ms ease-out',
          }}
        />
      </div>
    </div>
  );
};
