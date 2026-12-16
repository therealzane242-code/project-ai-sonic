import * as THREE from 'three';
import type { EraTheme } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createCheckerTrackTexture(
  era: EraTheme,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  const palettes: Record<EraTheme, { a: string; b: string; stripe: string; border: string }> = {
    'movie-aftermath': {
      a: '#D49A5B',
      b: '#B57B40',
      stripe: '#26C6DA',
      border: '#34D399',
    },
    'frontiers-starfall': {
      a: '#334155',
      b: '#1E293B',
      stripe: '#34D399',
      border: '#38BDF8',
    },
    'shadow-ark': {
      a: '#18181B',
      b: '#27272A',
      stripe: '#EF4444',
      border: '#F59E0B',
    },
    'chronos-2026': {
      a: '#1E1B4B',
      b: '#312E81',
      stripe: '#F59E0B',
      border: '#F472B6',
    },
  };

  const pal = palettes[era];
  const cell = 64;
  for (let y = 0; y < 512; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      const even = (x / cell + y / cell) % 2 === 0;
      ctx.fillStyle = even ? pal.a : pal.b;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 512; i += 16) {
    ctx.fillRect(0, i, 512, 2);
  }

  ctx.fillStyle = pal.border;
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);

  ctx.fillStyle = pal.stripe;
  ctx.fillRect(248, 0, 16, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTopTexture(era: EraTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const bgMap: Record<EraTheme, [string, string]> = {
    'movie-aftermath': ['#10B981', '#059669'],
    'frontiers-starfall': ['#047857', '#065F46'],
    'shadow-ark': ['#3F3F46', '#27272A'],
    'chronos-2026': ['#4338CA', '#3730A3'],
  };
  const [c1, c2] = bgMap[era];
  const cell = 64;
  for (let y = 0; y < 512; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      ctx.fillStyle = (x / cell + y / cell) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, y, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createDashPadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 512);

  const colors = ['#06B6D4', '#FBBF24', '#22D3EE'];
  for (let i = 0; i < 4; i++) {
    const y = i * 128 + 20;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(232, y + 65);
    ctx.lineTo(205, y + 95);
    ctx.lineTo(128, y + 48);
    ctx.lineTo(51, y + 95);
    ctx.lineTo(24, y + 65);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 502);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyDomeTexture(topHex: string, bottomHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.65, bottomHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
