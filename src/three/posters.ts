import * as THREE from 'three'
import type { Project } from '../content'

const W = 1600
const H = 960

const SANS = '"Inter Tight Variable", sans-serif'
const SERIF = '"Instrument Serif", serif'
const MONO = '"Geist Mono Variable", monospace'

function pattern(ctx: CanvasRenderingContext2D, p: Project) {
  ctx.save()
  ctx.strokeStyle = p.accent
  ctx.fillStyle = p.accent
  switch (p.pattern) {
    case 'waves':
      ctx.lineWidth = 5
      for (let j = 0; j < 9; j++) {
        ctx.globalAlpha = 0.25 + j * 0.08
        ctx.beginPath()
        for (let x = -20; x <= W + 20; x += 20) {
          const y = H * 0.56 + j * 46 + Math.sin(x * 0.006 + j * 0.7) * (40 + j * 5)
          x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      break
    case 'dots':
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 9; x++) {
          const r = 6 + ((x * 7 + y * 3) % 5) * 9
          ctx.globalAlpha = 0.9
          ctx.beginPath()
          ctx.arc(W - 120 - x * 84, 150 + y * 84, r, 0, Math.PI * 2)
          ctx.fill()
        }
      break
    case 'ui':
      ctx.globalAlpha = 1
      ctx.fillStyle = p.fg
      ctx.beginPath()
      ctx.roundRect(W * 0.52, H * 0.2, W * 0.4, H * 0.6, 28)
      ctx.fill()
      ctx.fillStyle = p.accent
      ctx.beginPath()
      ctx.roundRect(W * 0.55, H * 0.26, W * 0.34, H * 0.26, 18)
      ctx.fill()
      ctx.fillStyle = p.bg
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.9 - i * 0.25
        ctx.beginPath()
        ctx.roundRect(W * 0.55, H * 0.57 + i * 52, W * (0.3 - i * 0.07), 26, 13)
        ctx.fill()
      }
      break
    case 'rings':
      ctx.lineWidth = 3
      for (let j = 1; j <= 11; j++) {
        ctx.globalAlpha = 1 - j * 0.07
        ctx.beginPath()
        ctx.arc(W * 0.76, H * 0.5, j * 44, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(W * 0.76, H * 0.5, 30, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'stripes':
      for (let j = 0; j < 14; j++) {
        ctx.globalAlpha = j % 2 ? 0.95 : 0.25
        ctx.save()
        ctx.translate(W * 0.5 + j * 70, -40)
        ctx.rotate(0.32)
        ctx.fillRect(0, 0, 28, H * 1.4)
        ctx.restore()
      }
      break
    case 'grid':
      ctx.lineWidth = 3
      for (let y = 0; y < 6; y++)
        for (let x = 0; x < 6; x++) {
          const on = (x * 5 + y * 3) % 4 === 0
          ctx.globalAlpha = on ? 1 : 0.35
          ctx.beginPath()
          ctx.roundRect(W * 0.56 + x * 104, 170 + y * 104, 88, 88, 10)
          on ? ctx.fill() : ctx.stroke()
        }
      break
    case 'blobs': {
      const g = ctx.createRadialGradient(W * 0.72, H * 0.42, 20, W * 0.72, H * 0.42, 420)
      g.addColorStop(0, p.accent)
      g.addColorStop(1, p.accent + '00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = p.fg
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      ctx.ellipse(W * 0.8, H * 0.66, 150, 96, -0.5, 0, Math.PI * 2)
      ctx.fill()
      break
    }
  }
  ctx.restore()
}

/** Draws an original, procedural "site screenshot" poster for a project. */
export function makePoster(p: Project, index: number) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, W, H)
  pattern(ctx, p)

  // mock browser chrome
  ctx.fillStyle = p.fg
  ctx.font = `500 26px ${SANS}`
  ctx.textBaseline = 'middle'
  ctx.fillText(p.title.toUpperCase(), 64, 76)
  ctx.textAlign = 'right'
  ctx.font = `400 20px ${MONO}`
  ;['WORK', 'ABOUT', 'CONTACT'].forEach((t, i) => ctx.fillText(t, W - 64 - i * 150, 76))
  ctx.textAlign = 'left'
  ctx.globalAlpha = 0.25
  ctx.fillRect(64, 118, W - 128, 2)
  ctx.globalAlpha = 1

  // wordmark, fitted to the left two thirds
  const first = p.big
  const rest = p.small ? [p.small] : []
  let size = 300
  ctx.font = `600 ${size}px ${SANS}`
  const max = W * 0.62
  const measured = ctx.measureText(first).width
  if (measured > max) size = Math.floor((size * max) / measured)
  ctx.font = `600 ${size}px ${SANS}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(first, 56, H * 0.62)
  if (rest.length) {
    ctx.font = `italic 400 ${Math.floor(size * 0.62)}px ${SERIF}`
    ctx.fillStyle = p.pattern === 'ui' || p.pattern === 'dots' || p.pattern === 'blobs' ? p.fg : p.accent
    ctx.fillText(rest.join(' '), 64, H * 0.62 + size * 0.58)
  }

  // caption
  ctx.fillStyle = p.fg
  ctx.font = `400 22px ${MONO}`
  ctx.fillText(`${String(index + 1).padStart(2, '0')} — ${p.kind.toUpperCase()}`, 64, H - 60)
  ctx.textAlign = 'right'
  ctx.fillText('LIVE', W - 64, H - 60)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  return tex
}

export async function posterFontsReady() {
  await Promise.all([
    document.fonts.load(`600 100px ${SANS}`),
    document.fonts.load(`italic 400 100px ${SERIF}`),
    document.fonts.load(`400 20px ${MONO}`),
  ]).catch(() => {})
}
