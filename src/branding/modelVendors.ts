/** Which vendor's model an id names, and its short display name. Pure; no data of its own. */

export type ModelVendor = 'claude' | 'openai' | 'qwen' | 'deepseek' | 'local' | 'unknown'

export const MODEL_VENDOR_LABEL: Record<ModelVendor, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  qwen: 'Qwen',
  deepseek: 'DeepSeek',
  local: 'Local',
  unknown: 'Unknown vendor',
}

/**
 * A vendor id, harness name or model id to its vendor. A model id wins over where it runs:
 * `opencode/qwen3-32b` is Qwen; a bare `opencode` or `local` names no model maker, so it is Local.
 */
export function modelVendor(id: string | null | undefined): ModelVendor {
  const s = (id ?? '').trim().toLowerCase()
  if (!s) return 'unknown'
  const last = s.slice(s.lastIndexOf('/') + 1)
  if (/^(claude|anthropic)\b/.test(last)) return 'claude'
  if (/^(codex|openai|chatgpt)\b|^gpt-|^o\d(-|$)/.test(last)) return 'openai'
  if (/^qwen/.test(last)) return 'qwen'
  if (/^deepseek/.test(last)) return 'deepseek'
  if (/^(local|opencode|ollama)\b/.test(s)) return 'local'
  return 'unknown'
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

/**
 * The model and version as a person reads it: `claude-opus-5-5` is `Opus 5.5`, `gpt-5.1-codex` is
 * `GPT-5.1 Codex`. An id of another shape is returned as written (minus a provider prefix), so no
 * version is ever guessed.
 */
export function modelName(id: string | null | undefined): string {
  const s = (id ?? '').trim()
  if (!s) return ''
  const last = s.slice(s.lastIndexOf('/') + 1)
  const claude = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(?:\[[^\]]*\])?$/i.exec(last)
  if (claude) return `${cap(claude[1])} ${claude[2]}${claude[3] ? `.${claude[3]}` : ''}`
  const gpt = /^gpt-(\d+(?:\.\d+)?)((?:-[a-z]+)*)$/i.exec(last)
  if (gpt) return `GPT-${gpt[1]}${gpt[2].split('-').filter(Boolean).map((w) => ` ${cap(w)}`).join('')}`
  return last
}
