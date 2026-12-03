import type { TargetedKeyboardEvent } from "preact"

function keepNumberInRange(value: number, min?: number, max?: number) {
  if (min !== undefined && max !== undefined) {
    return Math.min(Math.max(value, min), max)
  }
  if (min !== undefined) {
    return Math.max(value, min)
  }
  if (max !== undefined) {
    return Math.min(value, max)
  }

  return value
}

function parseNumericValue(value?: string | number | null) {
  if (value === undefined || value === null) return undefined
  const parsed = Number.parseFloat(value.toString())

  return Number.isNaN(parsed) ? undefined : parsed
}

function preciseRound(value: number, decimals = 2) {
  const factor = 10 ** decimals

  return Math.round((value + Number.EPSILON) * factor) / factor
}

function handleKeyUp(event: TargetedKeyboardEvent<HTMLInputElement>) {
  if (!["ArrowUp", "ArrowDown"].includes(event.key)) {
    return
  }

  const target = event.currentTarget
  const direction = event.key === "ArrowUp" ? 1 : -1
  const min = parseNumericValue(target.getAttribute("min"))
  const max = parseNumericValue(target.getAttribute("max"))
  const step = parseNumericValue(target.getAttribute("step")) || 1
  const value = parseNumericValue(target.value) || min || 0
  const increment = step * (event.metaKey ? 100 : event.shiftKey ? 10 : event.altKey ? 1 / 10 : 1)

  const newValue = preciseRound(value + direction * Math.max(increment, 0.1), 2)

  if (newValue !== value) {
    target.value = String(keepNumberInRange(newValue, min, max))
    event.preventDefault()
  }
}

export default function NumberInput() {
  return (
    <input
      type="number"
      className="py-1 px-3 border-2 rounded border-ink w-full [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      placeholder="Try me"
      min="0"
      max="100"
      step="1"
      onKeyDown={handleKeyUp}
    />
  )
}
