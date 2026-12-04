/**
 * ModelMark — which vendor's model is at work, as a round tile. 14px sits on an avatar's corner,
 * 16px on a name plate. The tile carries its own colour, so it reads the same in dark and light.
 * ModelTag is the mark with the model and version written beside it.
 * Styles: `[data-model-mark]` in `@bifrost/ui/styles` (patterns.css).
 */

import { Cpu } from 'lucide-react'
import { cn } from '../lib/cn'
import { CLAUDE_PATH, OPENAI_PATH } from './modelMarkPaths'
import { MODEL_VENDOR_LABEL, modelName, modelVendor } from './modelVendors'

export interface ModelMarkProps {
  /** A vendor id, harness name or model id; see modelVendor. */
  vendor: string | null | undefined
  size?: number
  /** True when the vendor is already written beside the mark; the mark is then hidden from readers. */
  decorative?: boolean
  /** Rings the tile in the surface colour, for a mark that overlaps an avatar. */
  badge?: boolean
  className?: string
}

export function ModelMark({ vendor, size = 16, decorative = false, badge = false, className }: ModelMarkProps) {
  const v = modelVendor(vendor)
  const label = MODEL_VENDOR_LABEL[v]
  const glyph = Math.round(size * 0.68)
  return (
    <span
      data-model-mark={v}
      data-badge={badge ? '' : undefined}
      className={cn(className)}
      style={{ width: size, height: size }}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label, title: label })}
    >
      {v === 'claude' || v === 'openai' ? (
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={v === 'claude' ? CLAUDE_PATH : OPENAI_PATH} />
        </svg>
      ) : v === 'local' ? (
        <Cpu size={glyph} strokeWidth={2.25} aria-hidden="true" />
      ) : (
        // DeepSeek and Qwen wear a letter until their glyphs are in the package.
        <span data-model-letter="" aria-hidden="true" style={{ fontSize: Math.round(size * 0.62) }}>
          {v === 'deepseek' ? 'D' : v === 'qwen' ? 'Q' : '?'}
        </span>
      )}
    </span>
  )
}

export interface ModelTagProps {
  vendor?: string | null
  /** The model id as the source reports it; shown through modelName. */
  model: string | null | undefined
  size?: number
  className?: string
}

export function ModelTag({ vendor, model, size = 16, className }: ModelTagProps) {
  const from = vendor || model
  const name = modelName(model)
  return (
    <span data-model-tag="" className={cn(className)} title={model ?? undefined}>
      <ModelMark vendor={from} size={size} decorative={!!name} />
      {name ? (
        <>
          <span data-model-vendor-name="">{MODEL_VENDOR_LABEL[modelVendor(from)]} </span>
          <span data-model-name="">{name}</span>
        </>
      ) : null}
    </span>
  )
}
