import { useCallback, useEffect, useState } from 'react'
import { RISKS, type RiskId } from '../data/risks'

export type LessonProgress = { exploited: boolean; blocked: boolean }
export type Progress = Record<RiskId, LessonProgress>
export type LabOutcome = keyof LessonProgress

const STORAGE_KEY = 'learn-owasp:progress:v1'

function emptyProgress(): Progress {
  return Object.fromEntries(RISKS.map((risk) => [risk.id, { exploited: false, blocked: false }])) as Progress
}

function load(): Progress {
  const base = emptyProgress()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<Progress>
    for (const risk of RISKS) {
      const entry = saved[risk.id]
      if (entry) base[risk.id] = { exploited: Boolean(entry.exploited), blocked: Boolean(entry.blocked) }
    }
  } catch (error) {
    console.warn('Could not read saved progress, starting fresh.', error)
  }
  return base
}

export function isComplete(entry: LessonProgress) {
  return entry.exploited && entry.blocked
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
    } catch (error) {
      console.warn('Could not save progress.', error)
    }
  }, [progress])

  const record = useCallback((id: RiskId, outcome: LabOutcome) => {
    setProgress((current) =>
      current[id][outcome] ? current : { ...current, [id]: { ...current[id], [outcome]: true } },
    )
  }, [])

  const reset = useCallback(() => setProgress(emptyProgress()), [])

  const completed = RISKS.filter((risk) => isComplete(progress[risk.id])).length

  return { progress, record, reset, completed }
}
