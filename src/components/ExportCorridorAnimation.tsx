import React from 'react';
import { Locale } from '../types';

interface ExportCorridorAnimationProps {
  locale: Locale;
}

export const ExportCorridorAnimation: React.FC<ExportCorridorAnimationProps> = ({ locale }) => {
  const labels = {
    baku: locale === 'TR' ? 'BAKÜ · AZERBAYCAN' : locale === 'RU' ? 'БАКУ · АЗЕРБАЙДЖАН' : 'BAKI · AZƏRBAYCAN',
    europe: locale === 'TR' ? 'Avrupa (AB)' : locale === 'RU' ? 'Европа (ЕС)' : locale === 'AZ' ? 'Avropa (Aİ)' : 'Europe (EU)',
    turkey: locale === 'TR' ? 'Türkiye · Akdeniz' : locale === 'RU' ? 'Турция · Средиземноморье' : locale === 'AZ' ? 'Türkiyə · Aralıq dənizi' : 'Turkey · Mediterranean',
    gulf: locale === 'TR' ? 'Körfez · Dubai' : locale === 'RU' ? 'Залив · Дубай' : locale === 'AZ' ? 'Körfəz · Dubay' : 'Gulf · Dubai',
    asia: locale === 'TR' ? 'Orta Asya · Çin' : locale === 'RU' ? 'Центральная Азия · Китай' : locale === 'AZ' ? 'Mərkəzi Asiya · Çin' : 'Central Asia · China',
    live: locale === 'TR' ? 'Canlı İhracat Akışı' : locale === 'RU' ? 'Активный экспортный поток' : locale === 'AZ' ? 'Canlı İxrac Axını' : 'Live Export Flow',
  };

  return (
    <div className="relative w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden select-none">
      {/* Subtle top-right live indicator */}
      <div className="absolute top-3.5 right-4 z-10 flex items-center gap-2 bg-white/95 backdrop-blur-xs border border-slate-200/80 px-3 py-1 rounded-full shadow-2xs">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="text-[11px] font-bold text-slate-700 tracking-tight">{labels.live}</span>
      </div>

      {/* Pure White AAA Vector Motion Canvas */}
      <svg
        viewBox="0 0 1200 560"
        className="w-full h-auto block bg-white"
        role="img"
        aria-label="Azerbaijan Global Cargo Export Animation"
      >
        <defs>
          {/* Subtle dot grid pattern on pure white */}
          <pattern id="az-white-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.15" fill="#e2e8f0" />
          </pattern>

          {/* Route gradients */}
          <linearGradient id="grad-eu" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#00B58D" />
            <stop offset="100%" stopColor="#0075D5" />
          </linearGradient>
          <linearGradient id="grad-tr" x1="100%" y1="50%" x2="0%" y2="50%">
            <stop offset="0%" stopColor="#00B58D" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
          <linearGradient id="grad-gulf" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#00B58D" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id="grad-asia" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#00B58D" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>

          {/* Soft glow filter for moving cargo packets */}
          <filter id="cargo-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Route paths for animateMotion */}
          <path id="path-europe" d="M 600 285 Q 430 140 185 135" fill="none" />
          <path id="path-turkey" d="M 600 285 Q 445 315 275 320" fill="none" />
          <path id="path-gulf" d="M 600 285 Q 635 390 665 465" fill="none" />
          <path id="path-asia" d="M 600 285 Q 810 215 1030 235" fill="none" />
        </defs>

        {/* Clean White Canvas + Subtle Architectural Dot Grid */}
        <rect width="1200" height="560" fill="#ffffff" />
        <rect width="1200" height="560" fill="url(#az-white-grid)" opacity="0.65" />

        {/* Minimalist Stylized Landmass Silhouettes (Ultra-light Slate) */}
        <g fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1.2">
          {/* Europe */}
          <path d="M 70 90 Q 170 60 280 85 Q 350 110 385 170 Q 320 215 240 205 Q 145 215 90 175 Z" />
          {/* Turkey / Mediterranean */}
          <path d="M 220 290 Q 310 275 415 288 Q 455 310 430 350 Q 330 365 235 345 Z" />
          {/* Caucasus / Azerbaijan Region */}
          <path d="M 545 245 Q 605 235 655 268 Q 648 318 585 325 Q 538 308 545 245 Z" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1.5" />
          {/* Gulf / MENA */}
          <path d="M 575 415 Q 655 395 735 430 Q 755 485 685 515 Q 595 510 565 465 Z" />
          {/* Central Asia / China */}
          <path d="M 745 175 Q 890 140 1080 170 Q 1140 235 1105 315 Q 960 335 810 305 Q 740 265 745 175 Z" />
        </g>

        {/* Subtle Base Route Tracks */}
        <use href="#path-europe" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 6" />
        <use href="#path-turkey" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 6" />
        <use href="#path-gulf" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 6" />
        <use href="#path-asia" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 6" />

        {/* Animated Flowing Gradient Trails */}
        <use href="#path-europe" stroke="url(#grad-eu)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="10 14">
          <animate attributeName="stroke-dashoffset" from="48" to="0" dur="2.2s" repeatCount="indefinite" />
        </use>
        <use href="#path-turkey" stroke="url(#grad-tr)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="10 14">
          <animate attributeName="stroke-dashoffset" from="48" to="0" dur="2.0s" repeatCount="indefinite" />
        </use>
        <use href="#path-gulf" stroke="url(#grad-gulf)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="10 14">
          <animate attributeName="stroke-dashoffset" from="48" to="0" dur="1.8s" repeatCount="indefinite" />
        </use>
        <use href="#path-asia" stroke="url(#grad-asia)" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="10 14">
          <animate attributeName="stroke-dashoffset" from="48" to="0" dur="2.4s" repeatCount="indefinite" />
        </use>

        {/* ── MOVING CARGO UNITS (Planes, Containers, Freight) ── */}

        {/* 1. Europe Cargo Plane */}
        <g filter="url(#cargo-glow)">
          <circle r="11" fill="#0075D5" opacity="0.16" />
          <path d="M -8 -2 L 2 -2 L 6 -8 L 8 -8 L 6 -2 L 10 -2 L 12 0 L 10 2 L 6 2 L 8 8 L 6 8 L 2 2 L -8 2 L -10 5 L -11 5 L -10 0 L -11 -5 L -10 -5 Z" fill="#0075D5" />
          <animateMotion dur="4.6s" repeatCount="indefinite" rotate="auto">
            <mpath href="#path-europe" />
          </animateMotion>
        </g>
        {/* Secondary Cargo Packet on Europe Route */}
        <circle r="4.5" fill="#00B58D" filter="url(#cargo-glow)">
          <animateMotion dur="4.6s" begin="2.3s" repeatCount="indefinite">
            <mpath href="#path-europe" />
          </animateMotion>
        </circle>

        {/* 2. Turkey / Mediterranean Freight Container */}
        <g filter="url(#cargo-glow)">
          <rect x="-10" y="-6" width="20" height="12" rx="3" fill="#0ea5e9" />
          <line x1="-4" y1="-6" x2="-4" y2="6" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          <line x1="2" y1="-6" x2="2" y2="6" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          <animateMotion dur="3.8s" repeatCount="indefinite" rotate="auto">
            <mpath href="#path-turkey" />
          </animateMotion>
        </g>
        <circle r="4" fill="#00B58D">
          <animateMotion dur="3.8s" begin="1.9s" repeatCount="indefinite">
            <mpath href="#path-turkey" />
          </animateMotion>
        </circle>

        {/* 3. Gulf / Dubai Express Cargo Plane */}
        <g filter="url(#cargo-glow)">
          <circle r="10" fill="#f59e0b" opacity="0.18" />
          <path d="M -7 -1.8 L 2 -1.8 L 5.5 -7 L 7.5 -7 L 5.5 -1.8 L 9 -1.8 L 11 0 L 9 1.8 L 5.5 1.8 L 7.5 7 L 5.5 7 L 2 1.8 L -7 1.8 L -9 4.5 L -10 4.5 L -9 0 L -10 -4.5 L -9 -4.5 Z" fill="#d97706" />
          <animateMotion dur="3.4s" repeatCount="indefinite" rotate="auto">
            <mpath href="#path-gulf" />
          </animateMotion>
        </g>

        {/* 4. Central Asia / China Multimodal Cargo */}
        <g filter="url(#cargo-glow)">
          <rect x="-11" y="-6" width="22" height="12" rx="3" fill="#6366f1" />
          <line x1="-5" y1="-6" x2="-5" y2="6" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          <line x1="3" y1="-6" x2="3" y2="6" stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          <animateMotion dur="4.8s" repeatCount="indefinite" rotate="auto">
            <mpath href="#path-asia" />
          </animateMotion>
        </g>
        <circle r="4.5" fill="#00B58D" filter="url(#cargo-glow)">
          <animateMotion dur="4.8s" begin="2.4s" repeatCount="indefinite">
            <mpath href="#path-asia" />
          </animateMotion>
        </circle>

        {/* ── DESTINATION NODES ── */}
        {/* Europe Node */}
        <g transform="translate(185, 135)">
          <circle r="14" fill="#0075D5" opacity="0.12">
            <animate attributeName="r" values="10;18;10" dur="2.8s" repeatCount="indefinite" />
          </circle>
          <circle r="6" fill="#0075D5" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="-56" y="-42" width="112" height="24" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="0" y="-26" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{labels.europe}</text>
        </g>

        {/* Turkey / Mediterranean Node */}
        <g transform="translate(275, 320)">
          <circle r="13" fill="#0ea5e9" opacity="0.14">
            <animate attributeName="r" values="9;16;9" dur="2.6s" repeatCount="indefinite" />
          </circle>
          <circle r="6" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="-78" y="16" width="156" height="24" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="0" y="32" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{labels.turkey}</text>
        </g>

        {/* Gulf / Dubai Node */}
        <g transform="translate(665, 465)">
          <circle r="13" fill="#f59e0b" opacity="0.16">
            <animate attributeName="r" values="9;16;9" dur="2.5s" repeatCount="indefinite" />
          </circle>
          <circle r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="16" y="-12" width="118" height="24" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="75" y="4" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{labels.gulf}</text>
        </g>

        {/* Central Asia / China Node */}
        <g transform="translate(1030, 235)">
          <circle r="14" fill="#6366f1" opacity="0.14">
            <animate attributeName="r" values="10;18;10" dur="3s" repeatCount="indefinite" />
          </circle>
          <circle r="6" fill="#6366f1" stroke="#ffffff" strokeWidth="2.5" />
          <rect x="-72" y="-42" width="144" height="24" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="0" y="-26" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{labels.asia}</text>
        </g>

        {/* ── CENTRAL ORIGIN HUB: BAKU, AZERBAIJAN ── */}
        <g transform="translate(600, 285)">
          {/* Expanding radar rings */}
          <circle r="16" fill="none" stroke="#00B58D" strokeWidth="2" opacity="0.6">
            <animate attributeName="r" values="14;44" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.65;0" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <circle r="16" fill="none" stroke="#0075D5" strokeWidth="1.5" opacity="0.5">
            <animate attributeName="r" values="14;44" dur="2.4s" begin="1.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.55;0" dur="2.4s" begin="1.2s" repeatCount="indefinite" />
          </circle>
          {/* Origin Pin */}
          <circle r="12" fill="#00243E" stroke="#ffffff" strokeWidth="3" />
          <circle r="5" fill="#00B58D" />

          {/* Clean White Origin Badge */}
          <g transform="translate(0, -48)">
            <rect x="-86" y="-14" width="172" height="28" rx="14" fill="#00243E" />
            <circle cx="-68" cy="0" r="4" fill="#00B58D" />
            <text x="6" y="4" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" letterSpacing="0.5">
              {labels.baku}
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};
