import React, { useEffect, useState } from 'react';

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const SplashScreen: React.FC = () => {
  const [phase, setPhase] = useState<'heartbeat' | 'dock' | 'done'>('heartbeat');
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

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
    }, 1150);

    const t2 = window.setTimeout(() => {
      setPhase('done');
    }, 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === 'done') return null;

  const isDocking = phase === 'dock';

  const logoStyle: React.CSSProperties =
    isDocking && targetRect
      ? {
          position: 'fixed',
          left: `${targetRect.left}px`,
          top: `${targetRect.top}px`,
          width: `${targetRect.width}px`,
          height: `${targetRect.height}px`,
          transform: 'translate(0, 0) scale(1)',
          transition: 'all 620ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {
          position: 'fixed',
          left: '50%',
          top: '50%',
          width: '104px',
          height: '104px',
          transform: 'translate(-50%, -50%)',
          transition: 'all 620ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[99999] pointer-events-none"
      style={{
        backgroundColor: '#ffffff',
        opacity: isDocking ? 0 : 1,
        transition: 'opacity 520ms ease-out 180ms',
      }}
    >
      <style>{`
        @keyframes azexHeartbeat {
          0%   { opacity: 0; transform: scale(0.75); }
          18%  { opacity: 1; transform: scale(1.14); }
          32%  { opacity: 1; transform: scale(0.95); }
          48%  { opacity: 1; transform: scale(1.10); }
          68%  { opacity: 1; transform: scale(0.98); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes azexPulseRing {
          0%   { opacity: 0.45; transform: scale(0.8); }
          100% { opacity: 0; transform: scale(1.9); }
        }
      `}</style>

      <div style={logoStyle} className="flex items-center justify-center">
        {!isDocking && (
          <span
            className="absolute inset-0 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(0,181,141,0.22) 0%, rgba(0,36,62,0.06) 60%, transparent 75%)',
              animation: 'azexPulseRing 1.1s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
        )}

        {/* Heartbeat icon mark */}
        <img
          src="/logo-icon.png"
          alt=""
          className="w-full h-full object-contain absolute inset-0"
          style={{
            opacity: isDocking ? 0 : 1,
            animation: isDocking ? 'none' : 'azexHeartbeat 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            transition: 'opacity 260ms ease-out',
          }}
        />

        {/* Navbar wordmark that settles into the topbar left position */}
        <img
          src="/logo-navbar.png"
          alt="AZEXBUY"
          className="w-full h-full object-contain absolute inset-0"
          style={{
            opacity: isDocking ? 1 : 0,
            transition: 'opacity 320ms ease-in 80ms',
          }}
        />
      </div>
    </div>
  );
};
