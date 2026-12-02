import React, { useEffect, useRef } from 'react';
import { Locale } from '../types';
import {
  AZERBAIJAN_PATH,
  EURASIA_COUNTRY_PATHS,
  MAP_COORDS,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../data/eurasiaMapData';

interface ExportCorridorAnimationProps {
  locale: Locale;
}

type Vec2 = [number, number];

// Quadratic Bezier evaluation + tangent
function quadPoint(p0: Vec2, p1: Vec2, p2: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}

function quadTangent(p0: Vec2, p1: Vec2, p2: Vec2, t: number): number {
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return Math.atan2(dy, dx);
}

// Multi-segment polyline interpolation with uniform speed
function samplePolyline(pts: Vec2[], t: number): { pos: Vec2; angle: number } {
  if (pts.length < 2) return { pos: pts[0] || [0, 0], angle: 0 };
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dy);
    segLens.push(len);
    total += len;
  }
  let target = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 0 ? target / segLens[i] : 0;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * localT;
      const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * localT;
      const angle = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
      return { pos: [x, y], angle };
    }
    target -= segLens[i];
  }
  return { pos: pts[pts.length - 1], angle: 0 };
}

export const ExportCorridorAnimation: React.FC<ExportCorridorAnimationProps> = ({ locale }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Pre-compile all real geographic Path2Ds for crisp 60fps performance
    const countryPaths = EURASIA_COUNTRY_PATHS.map((d) => new Path2D(d));
    const azPath = new Path2D(AZERBAIJAN_PATH);

    const labels = {
      baku: locale === 'TR' ? 'BAKÜ · AZERBAYCAN' : locale === 'RU' ? 'БАКУ · АЗЕРБАЙДЖАН' : 'BAKI · AZƏRBAYCAN',
      london: locale === 'TR' ? 'Londra · Birleşik Krallık' : locale === 'RU' ? 'Лондон · ЕС / UK' : 'London · UK',
      frankfurt: locale === 'TR' ? 'Frankfurt · AB' : locale === 'RU' ? 'Франкфурт · ЕС' : 'Frankfurt · EU',
      mersin: locale === 'TR' ? 'Mersin · Türkiye' : locale === 'RU' ? 'Мерсин · Турция' : locale === 'AZ' ? 'Mersin · Türkiyə' : 'Mersin · Turkey',
      dubai: locale === 'TR' ? 'Dubai · Körfez' : locale === 'RU' ? 'Дубай · ОАЭ' : locale === 'AZ' ? 'Dubay · Körfəz' : 'Dubai · UAE',
      almaty: locale === 'TR' ? 'Almatı · Orta Asya' : locale === 'RU' ? 'Алматы · Ц. Азия' : locale === 'AZ' ? 'Almatı · M. Asiya' : 'Almaty · C. Asia',
      shanghai: locale === 'TR' ? 'Şanghay · Çin' : locale === 'RU' ? 'Шанхай · Китай' : locale === 'AZ' ? 'Şanxay · Çin' : 'Shanghai · China',
      moscow: locale === 'TR' ? 'Moskova · Kuzey' : locale === 'RU' ? 'Москва · Север' : locale === 'AZ' ? 'Moskva · Şimal' : 'Moscow · North',
      mumbai: locale === 'TR' ? 'Mumbai · Hindistan' : locale === 'RU' ? 'Мумбаи · Индия' : locale === 'AZ' ? 'Mumbay · Hindistan' : 'Mumbai · India',
    };

    const baku = MAP_COORDS.baku;

    // Air Great-Circle Arcs (start, control, end)
    const airRoutes: Array<{
      id: string;
      p0: Vec2;
      p1: Vec2;
      p2: Vec2;
      color: string;
      glow: string;
      dur: number;
      phase: number;
    }> = [
      {
        id: 'london',
        p0: baku,
        p1: [495, 195],
        p2: MAP_COORDS.london,
        color: '#0075D5',
        glow: 'rgba(0, 117, 213, 0.35)',
        dur: 6.2,
        phase: 0.05,
      },
      {
        id: 'frankfurt',
        p0: baku,
        p1: [535, 225],
        p2: MAP_COORDS.frankfurt,
        color: '#0075D5',
        glow: 'rgba(0, 117, 213, 0.35)',
        dur: 5.4,
        phase: 0.52,
      },
      {
        id: 'dubai',
        p0: baku,
        p1: [748, 398],
        p2: MAP_COORDS.dubai,
        color: '#d97706',
        glow: 'rgba(217, 119, 6, 0.35)',
        dur: 4.5,
        phase: 0.25,
      },
      {
        id: 'shanghai',
        p0: baku,
        p1: [965, 265],
        p2: MAP_COORDS.shanghai,
        color: '#4f46e5',
        glow: 'rgba(79, 70, 229, 0.35)',
        dur: 7.4,
        phase: 0.15,
      },
      {
        id: 'mumbai',
        p0: baku,
        p1: [812, 395],
        p2: MAP_COORDS.mumbai,
        color: '#ea580c',
        glow: 'rgba(234, 88, 12, 0.32)',
        dur: 5.8,
        phase: 0.68,
      },
    ];

    // Rail & Multimodal Land Routes
    const railRoutes: Array<{
      pts: Vec2[];
      color: string;
      dur: number;
      phase: number;
    }> = [
      // BTK Rail -> Mersin
      {
        pts: [baku, MAP_COORDS.tbilisi, [612, 336], MAP_COORDS.mersin],
        color: '#00B58D',
        dur: 5.6,
        phase: 0.1,
      },
      // Middle Corridor Rail -> Vienna -> Frankfurt
      {
        pts: [MAP_COORDS.constanta, MAP_COORDS.vienna, MAP_COORDS.frankfurt, MAP_COORDS.rotterdam],
        color: '#0284c7',
        dur: 6.4,
        phase: 0.35,
      },
      // Trans-Caspian Eastern Rail -> Tashkent -> Almaty -> Shanghai
      {
        pts: [MAP_COORDS.aktau, MAP_COORDS.tashkent, MAP_COORDS.almaty, [1045, 360], MAP_COORDS.shanghai],
        color: '#6366f1',
        dur: 8.2,
        phase: 0.42,
      },
      // Northern Freight -> Moscow
      {
        pts: [baku, [665, 260], MAP_COORDS.moscow],
        color: '#0d9488',
        dur: 5.5,
        phase: 0.72,
      },
    ];

    // Maritime / Caspian & Black Sea Ro-Ro Vessel Routes
    const seaRoutes: Array<{
      pts: Vec2[];
      color: string;
      dur: number;
      phase: number;
    }> = [
      // Caspian Ferry: Baku -> Aktau
      {
        pts: [baku, [704, 318], MAP_COORDS.aktau],
        color: '#00B58D',
        dur: 4.0,
        phase: 0.0,
      },
      // Caspian Ferry: Baku -> Turkmenbashi
      {
        pts: [baku, [710, 336], MAP_COORDS.turkmenbashi],
        color: '#0ea5e9',
        dur: 3.6,
        phase: 0.5,
      },
      // Black Sea Feeder: Poti -> Constanta
      {
        pts: [MAP_COORDS.poti, [590, 305], MAP_COORDS.constanta],
        color: '#0284c7',
        dur: 4.8,
        phase: 0.28,
      },
    ];

    const destinations: Array<{
      pos: Vec2;
      label: string;
      color: string;
      offset: Vec2;
      align: 'center' | 'left' | 'right';
    }> = [
      { pos: MAP_COORDS.london, label: labels.london, color: '#0075D5', offset: [-8, -22], align: 'center' },
      { pos: MAP_COORDS.frankfurt, label: labels.frankfurt, color: '#0075D5', offset: [0, 22], align: 'center' },
      { pos: MAP_COORDS.mersin, label: labels.mersin, color: '#00B58D', offset: [-12, 24], align: 'center' },
      { pos: MAP_COORDS.dubai, label: labels.dubai, color: '#d97706', offset: [16, 4], align: 'left' },
      { pos: MAP_COORDS.almaty, label: labels.almaty, color: '#6366f1', offset: [0, -20], align: 'center' },
      { pos: MAP_COORDS.shanghai, label: labels.shanghai, color: '#4f46e5', offset: [-10, -22], align: 'center' },
      { pos: MAP_COORDS.moscow, label: labels.moscow, color: '#0d9488', offset: [0, -20], align: 'center' },
      { pos: MAP_COORDS.mumbai, label: labels.mumbai, color: '#ea580c', offset: [14, 4], align: 'left' },
    ];

    let rafId = 0;
    const startTime = performance.now();

    const drawPlane = (x: number, y: number, angle: number, altitude: number, color: string) => {
      // Soft ground shadow (gives 3D flight depth)
      ctx.save();
      ctx.translate(x + altitude * 0.45, y + altitude * 0.75);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Aircraft body
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const s = 1 + altitude * 0.008;
      ctx.scale(s, s);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(4, -2.2);
      ctx.lineTo(-2, -10.5);
      ctx.lineTo(-4.8, -10.5);
      ctx.lineTo(-1.2, -2.2);
      ctx.lineTo(-7.5, -1.8);
      ctx.lineTo(-10.5, -5.2);
      ctx.lineTo(-12, -5.2);
      ctx.lineTo(-10.2, 0);
      ctx.lineTo(-12, 5.2);
      ctx.lineTo(-10.5, 5.2);
      ctx.lineTo(-7.5, 1.8);
      ctx.lineTo(-1.2, 2.2);
      ctx.lineTo(-4.8, 10.5);
      ctx.lineTo(-2, 10.5);
      ctx.lineTo(4, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    };

    const drawShip = (x: number, y: number, angle: number, color: string, timeSec: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Animated V-shaped ocean wake behind ship
      for (let w = 0; w < 3; w++) {
        const p = ((timeSec * 0.9 + w * 0.33) % 1);
        ctx.strokeStyle = `rgba(14, 165, 233, ${(1 - p) * 0.32})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-6 - p * 12, -2 - p * 6);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-6 - p * 12, 2 + p * 6);
        ctx.stroke();
      }

      // Hull
      ctx.fillStyle = '#00243E';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(4, -3.6);
      ctx.lineTo(-8, -3.6);
      ctx.lineTo(-8, 3.6);
      ctx.lineTo(4, 3.6);
      ctx.closePath();
      ctx.fill();

      // Container deck blocks
      ctx.fillStyle = color;
      ctx.fillRect(-5.5, -2.2, 4, 4.4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-0.5, -2.2, 3.5, 4.4);
      ctx.restore();
    };

    const drawTrain = (x: number, y: number, angle: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // 3 articulated sleek cargo cars
      const cars = [-11, -3, 5];
      cars.forEach((cx, idx) => {
        ctx.fillStyle = idx === 2 ? '#00243E' : color;
        ctx.beginPath();
        ctx.roundRect(cx, -2.5, 6.5, 5, 1.5);
        ctx.fill();
      });
      ctx.restore();
    };

    const drawPill = (x: number, y: number, text: string, accent: string, align: 'center' | 'left' | 'right') => {
      ctx.save();
      ctx.font = '600 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const metrics = ctx.measureText(text);
      const padX = 9;
      const h = 21;
      const w = metrics.width + padX * 2 + 8;
      let rx = x - w / 2;
      if (align === 'left') rx = x;
      if (align === 'right') rx = x - w;
      const ry = y - h / 2;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.roundRect(rx, ry, w, h, 10.5);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.stroke();

      // Colored dot
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(rx + 9, ry + h / 2, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, rx + 15, ry + h / 2 + 0.5);
      ctx.restore();
    };

    const render = (now: number) => {
      const timeSec = (now - startTime) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const scaleX = targetW / MAP_WIDTH;
      const scaleY = targetH / MAP_HEIGHT;

      ctx.save();
      ctx.scale(scaleX, scaleY);

      // 1. Pure White Broadcast Canvas
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

      // Ultra-subtle cinematic camera drift (zoom 1.015 .. 1.045)
      const camZoom = 1.02 + 0.015 * Math.sin(timeSec * 0.28);
      const camPanX = Math.sin(timeSec * 0.21) * 10;
      const camPanY = Math.cos(timeSec * 0.17) * 5;

      ctx.save();
      ctx.translate(MAP_WIDTH / 2 + camPanX, MAP_HEIGHT / 2 + camPanY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-MAP_WIDTH / 2, -MAP_HEIGHT / 2);

      // 2. Subtle architectural lat/lon graticule on white
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 0.7;
      for (let gx = 120; gx < MAP_WIDTH; gx += 120) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, MAP_HEIGHT);
        ctx.stroke();
      }
      for (let gy = 100; gy < MAP_HEIGHT; gy += 100) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(MAP_WIDTH, gy);
        ctx.stroke();
      }

      // 3. Real Natural Earth Continents & Countries (Crisp alabaster on pure white)
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.035)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#eff4f8';
      for (let i = 0; i < countryPaths.length; i++) {
        ctx.fill(countryPaths[i]);
      }
      ctx.restore();

      ctx.strokeStyle = '#dbe4ee';
      ctx.lineWidth = 0.85;
      for (let i = 0; i < countryPaths.length; i++) {
        ctx.stroke(countryPaths[i]);
      }

      // 4. Highlight Azerbaijan with breathing emerald sovereignty pulse
      const azPulse = 0.18 + 0.08 * Math.sin(timeSec * 2.2);
      ctx.save();
      ctx.fillStyle = `rgba(0, 181, 141, ${azPulse})`;
      ctx.fill(azPath);
      ctx.strokeStyle = '#00B58D';
      ctx.lineWidth = 1.8;
      ctx.stroke(azPath);
      ctx.restore();

      // 5. Sea / Maritime Corridors + Ships
      seaRoutes.forEach((route) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        route.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
        ctx.stroke();
        ctx.restore();

        const t = ((timeSec / route.dur + route.phase) % 1);
        const { pos, angle } = samplePolyline(route.pts, t);
        drawShip(pos[0], pos[1], angle, route.color, timeSec);
      });

      // 6. Rail & Multimodal Land Corridors + Trains
      railRoutes.forEach((route) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        route.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
        ctx.stroke();

        // Flowing pulse dash along rail
        ctx.strokeStyle = route.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 22]);
        ctx.lineDashOffset = -timeSec * 42;
        ctx.stroke();
        ctx.restore();

        const t = ((timeSec / route.dur + route.phase) % 1);
        const { pos, angle } = samplePolyline(route.pts, t);
        drawTrain(pos[0], pos[1], angle, route.color);
      });

      // 7. Air Great-Circle Corridors + Contrails + Wide-body Cargo Aircraft
      airRoutes.forEach((route) => {
        // Base dashed flight track
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(route.p0[0], route.p0[1]);
        ctx.quadraticCurveTo(route.p1[0], route.p1[1], route.p2[0], route.p2[1]);
        ctx.stroke();
        ctx.restore();

        const t = ((timeSec / route.dur + route.phase) % 1);
        const pos = quadPoint(route.p0, route.p1, route.p2, t);
        const angle = quadTangent(route.p0, route.p1, route.p2, t);
        const altitude = Math.sin(t * Math.PI) * 18;

        // Luminous gradient contrail ribbon behind aircraft
        const steps = 18;
        const tailLen = 0.22;
        for (let s = 0; s < steps; s++) {
          const tA = Math.max(0, t - (s / steps) * tailLen);
          const tB = Math.max(0, t - ((s + 1) / steps) * tailLen);
          const pA = quadPoint(route.p0, route.p1, route.p2, tA);
          const pB = quadPoint(route.p0, route.p1, route.p2, tB);
          const alpha = (1 - s / steps) * 0.72;
          ctx.strokeStyle = route.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = (1 - s / steps) * 3.2 + 0.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pA[0], pA[1]);
          ctx.lineTo(pB[0], pB[1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Arrival shockwave burst near destination
        if (t > 0.88) {
          const p = (t - 0.88) / 0.12;
          ctx.save();
          ctx.strokeStyle = route.color;
          ctx.globalAlpha = (1 - p) * 0.65;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(route.p2[0], route.p2[1], 6 + p * 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        drawPlane(pos[0], pos[1], angle, altitude, route.color);
      });

      // 8. Destination Nodes + Clean Floating City Badges
      destinations.forEach((dest) => {
        // Soft aura
        ctx.fillStyle = dest.color;
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(dest.pos[0], dest.pos[1], 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Crisp node dot
        ctx.fillStyle = dest.color;
        ctx.beginPath();
        ctx.arc(dest.pos[0], dest.pos[1], 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        drawPill(dest.pos[0] + dest.offset[0], dest.pos[1] + dest.offset[1], dest.label, dest.color, dest.align);
      });

      // 9. Baku Origin Beacon + Radar Waves
      for (let r = 0; r < 3; r++) {
        const waveT = ((timeSec * 0.42 + r * 0.33) % 1);
        ctx.save();
        ctx.strokeStyle = r % 2 === 0 ? '#00B58D' : '#0075D5';
        ctx.globalAlpha = (1 - waveT) * 0.65;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(baku[0], baku[1], 10 + waveT * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Baku Main Pin
      ctx.fillStyle = '#00243E';
      ctx.beginPath();
      ctx.arc(baku[0], baku[1], 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#00B58D';
      ctx.beginPath();
      ctx.arc(baku[0], baku[1], 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Clean Navy Origin Pill over Baku
      ctx.save();
      ctx.font = '800 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const bText = labels.baku;
      const bw = ctx.measureText(bText).width + 32;
      const bx = baku[0] - bw / 2;
      const by = baku[1] - 42;
      ctx.shadowColor = 'rgba(0, 36, 62, 0.16)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#00243E';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 25, 12.5);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#00B58D';
      ctx.beginPath();
      ctx.arc(bx + 13, by + 12.5, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(bText, bx + 22, by + 13);

      ctx.restore(); // end camera transform

      // 10. Seamless White Edge Vignette (so map melts effortlessly into white background — zero borders)
      const fadeSize = 68;
      const leftGrad = ctx.createLinearGradient(0, 0, fadeSize, 0);
      leftGrad.addColorStop(0, 'rgba(255,255,255,1)');
      leftGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, fadeSize, MAP_HEIGHT);

      const rightGrad = ctx.createLinearGradient(MAP_WIDTH - fadeSize, 0, MAP_WIDTH, 0);
      rightGrad.addColorStop(0, 'rgba(255,255,255,0)');
      rightGrad.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(MAP_WIDTH - fadeSize, 0, fadeSize, MAP_HEIGHT);

      const topGrad = ctx.createLinearGradient(0, 0, 0, fadeSize * 0.75);
      topGrad.addColorStop(0, 'rgba(255,255,255,1)');
      topGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, MAP_WIDTH, fadeSize * 0.75);

      const botGrad = ctx.createLinearGradient(0, MAP_HEIGHT - fadeSize * 0.8, 0, MAP_HEIGHT);
      botGrad.addColorStop(0, 'rgba(255,255,255,0)');
      botGrad.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, MAP_HEIGHT - fadeSize * 0.8, MAP_WIDTH, fadeSize * 0.8);

      ctx.restore(); // end scale

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [locale]);

  return (
    <div className="relative w-full bg-white overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        className="w-full aspect-[1440/700] block bg-white"
        aria-label="Azerbaijan Global Cargo Export Map Animation"
      />
    </div>
  );
};
