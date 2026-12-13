import type { RiskId } from '../data/risks'

const PATHS: Record<RiskId, string[]> = {
  a01: ['M8 14V10a8 8 0 0 1 16 0v4', 'M6 14h20v13H6z', 'M16 19v3'],
  a02: ['M16 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', 'M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8'],
  a03: ['M4 9l12-6 12 6-12 6z', 'M4 9v14l12 6V15', 'M28 9v14l-12 6', 'M10 6l12 6'],
  a04: ['M11 13a6 6 0 1 1 6 6', 'M15 17L4 28', 'M8 24l3 3M11 21l3 3'],
  a05: ['M5 7h22v18H5z', 'M9 13l4 3-4 3', 'M15 20h7'],
  a06: ['M4 27h24', 'M6 27V13l10-8 10 8v14', 'M12 27v-8h8v8', 'M12 13h.01M20 13h.01'],
  a07: ['M16 4l10 4v7c0 7-4.5 11-10 13C10.5 26 6 22 6 15V8z', 'M12 16l3 3 5-6'],
  a08: ['M9 4h11l5 5v19H9z', 'M20 4v5h5', 'M13 17l3 3 5-6'],
  a09: ['M6 5h20v22H6z', 'M10 10h12M10 15h12M10 20h7', 'M24 19l4 4'],
  a10: ['M16 4L3 27h26z', 'M16 12v7', 'M16 23h.01'],
}

export function RiskIcon({ id, className }: { id: RiskId; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`risk-icon ${className ?? ''}`} aria-hidden="true">
      {PATHS[id].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
