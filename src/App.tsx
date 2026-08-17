import { useEffect, useRef, useState } from 'react'
import {
  FONTS,
  PERIOD_SEC,
  ROWS,
  TEXT,
  type FontId,
  rowFromPointer,
  spotlightWeight,
} from './weightWave'
import './App.css'

const ROW_INDEXES = Array.from({ length: ROWS }, (_, i) => i)

type Mode = 'animation' | 'hover'

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function follow(current: number, target: number, dt: number, rate: number): number {
  if (prefersReducedMotion()) return target
  const t = 1 - Math.exp(-rate * dt)
  return current + (target - current) * t
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>('animation')
  const [fontId, setFontId] = useState<FontId>('sofia')
  const stackRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<Array<HTMLParagraphElement | null>>([])
  const font = FONTS.find((item) => item.id === fontId) ?? FONTS[0]

  useEffect(() => {
    let cancelled = false
    const markReady = () => {
      if (!cancelled) setReady(true)
    }

    void document.fonts.ready.then(markReady)
    const fallback = window.setTimeout(markReady, 1200)
    return () => {
      cancelled = true
      window.clearTimeout(fallback)
    }
  }, [])

  useEffect(() => {
    void document.fonts.load(`${font.max} 16px "${font.family}"`)
  }, [font])

  useEffect(() => {
    const stack = stackRef.current
    if (!stack) return

    const clearInlineWeights = () => {
      for (const row of rowRefs.current) {
        row?.style.removeProperty('--wght')
      }
    }

    if (mode !== 'hover') {
      clearInlineWeights()
      return
    }

    const target = { band: (ROWS - 1) / 2, amount: 0 }
    const current = { band: (ROWS - 1) / 2, amount: 0 }
    let raf = 0
    let last = performance.now()

    const apply = () => {
      for (let i = 0; i < ROWS; i++) {
        const row = rowRefs.current[i]
        if (!row) continue
        row.style.setProperty(
          '--wght',
          spotlightWeight(
            i,
            current.band,
            current.amount,
            font.min,
            font.max,
          ).toFixed(1),
        )
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.048, (now - last) / 1000)
      last = now
      current.band = follow(current.band, target.band, dt, 14)
      current.amount = follow(current.amount, target.amount, dt, 16)
      apply()
      raf = requestAnimationFrame(tick)
    }

    const pointerBand = (event: PointerEvent) => {
      target.band = rowFromPointer(event.clientY, stack.getBoundingClientRect())
    }

    const onEnter = (event: PointerEvent) => {
      pointerBand(event)
      target.amount = 1
    }
    const onMove = (event: PointerEvent) => {
      pointerBand(event)
      target.amount = 1
    }
    const onLeave = () => {
      target.amount = 0
    }

    apply()
    raf = requestAnimationFrame(tick)
    stack.addEventListener('pointerenter', onEnter)
    stack.addEventListener('pointermove', onMove)
    stack.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      stack.removeEventListener('pointerenter', onEnter)
      stack.removeEventListener('pointermove', onMove)
      stack.removeEventListener('pointerleave', onLeave)
      clearInlineWeights()
    }
  }, [mode, font])

  return (
    <main
      className="stage"
      data-ready={ready ? 'true' : 'false'}
      data-mode={mode}
      data-font={font.id}
      aria-label="January 01"
      style={
        {
          '--rows': ROWS,
          '--period': `${PERIOD_SEC}s`,
          '--wavelength': 12,
          '--wght-min': font.min,
          '--wght-max': font.max,
        } as React.CSSProperties
      }
    >
      <div className="chrome">
        <div className="modes" role="radiogroup" aria-label="Motion mode">
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'animation'}
            className="chip"
            onClick={() => setMode('animation')}
          >
            Animation
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'hover'}
            className="chip"
            onClick={() => setMode('hover')}
          >
            Hover
          </button>
        </div>

        <div className="fonts" role="radiogroup" aria-label="Typeface">
          {FONTS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={fontId === option.id}
              className="chip"
              onClick={() => setFontId(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={stackRef} className="stack" aria-hidden="true">
        {ROW_INDEXES.map((row) => (
          <p
            key={row}
            className="row"
            ref={(el) => {
              rowRefs.current[row] = el
            }}
            style={{ '--i': row } as React.CSSProperties}
          >
            {TEXT}
          </p>
        ))}
      </div>
    </main>
  )
}
