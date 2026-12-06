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
    }, 1200);

    const t2 = window.setTimeout(() => {
      setPhase('done');
    }, 1900);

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
          transform: 'translate(0, 0)',
          transition: 'all 640ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {
          position: 'fixed',
          left: '50%',
          top: '46%',
          width: '92px',
          height: '92px',
          transform: 'translate(-50%, -50%)',
          transition: 'all 640ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[99999] pointer-events-none overflow-hidden"
      style={{
        backgroundColor: '#ffffff',
        opacity: isDocking ? 0 : 1,
        transition: 'opacity 520ms ease-out 200ms',
      }}
    >
      <style>{`
        @keyframes azexHeartbeat {
          0%   { opacity: 0; transform: scale(0.82); }
          18%  { opacity: 1; transform: scale(1.12); }
          32%  { opacity: 1; transform: scale(0.96); }
          48%  { opacity: 1; transform: scale(1.08); }
          68%  { opacity: 1; transform: scale(0.99); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes azexRingWave {
          0%   { opacity: 0.45; transform: scale(0.85); }
          100% { opacity: 0; transform: scale(1.85); }
        }
        @keyframes azexBarFill {
          0%   { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
        @keyframes azexCaptionIn {
          0%   { opacity: 0; transform: translate(-50%, 6px); }
          100% { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>

      {/* Subtle architectural grid matching AZEXBUY corporate aesthetic */}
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

      {/* Centered Logo Mark -> Docks smoothly into Navbar Brand Logo */}
      <div style={logoStyle} className="flex items-center justify-center">
        {!isDocking && (
          <>
            <span
              className="absolute -inset-3 rounded-full"
              style={{
                border: '1.5px solid rgba(0, 181, 141, 0.35)',
                animation: 'azexRingWave 1.15s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              }}
            />
            <span
              className="absolute -inset-1 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(0,181,141,0.14) 0%, rgba(0,36,62,0.04) 60%, transparent 75%)',
              }}
            />
          </>
        )}

        <img
          src="/logo-icon.png"
          alt=""
          className="w-full h-full object-contain absolute inset-0"
          style={{
            opacity: isDocking ? 0 : 1,
            animation: isDocking ? 'none' : 'azexHeartbeat 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            transition: 'opacity 240ms ease-out',
          }}
        />

        <img
          src="/logo-navbar.png"
          alt="AZEXBUY"
          className="w-full h-full object-contain absolute inset-0"
          style={{
            opacity: isDocking ? 1 : 0,
            transition: 'opacity 300ms ease-in 80ms',
          }}
        />
      </div>

      {/* Corporate Brand Tagline & Emerald Progress Line below logo */}
      <div
        className="fixed left-1/2 flex flex-col items-center gap-2.5"
        style={{
          top: 'calc(46% + 68px)',
          transform: 'translate(-50%, 0)',
          opacity: isDocking ? 0 : 1,
          animation: isDocking ? 'none' : 'azexCaptionIn 420ms ease-out 180ms both',
          transition: 'opacity 220ms ease-out',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-extrabold tracking-[0.22em] text-[#00243E]">AZEXBUY</span>
        </div>
        <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-slate-400">
          Azerbaijan Export &amp; Global Trade Gateway
        </span>
        <div className="w-32 h-[2px] rounded-full bg-slate-100 overflow-hidden mt-0.5">
          <div
            className="h-full w-full origin-left rounded-full"
            style={{
              background: 'linear-gradient(90deg, #00243E 0%, #00B58D 100%)',
              animation: 'azexBarFill 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          />
        </div>
      </div>
    </div>
  );
};
