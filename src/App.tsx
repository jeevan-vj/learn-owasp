import { useCallback, useEffect, useState } from 'react'
import { InfoPanel } from './components/InfoPanel'
import { LabFrame } from './components/LabFrame'
import { About, Home, HomeInfo } from './components/Pages'
import { Brand, LessonStrip, ProgressCard, Sidebar } from './components/Shell'
import { RISKS, RISK_BY_ID, type RiskId } from './data/risks'
import { isComplete, useProgress, type LabOutcome } from './lib/progress'
import { navigate, useRoute } from './lib/route'

export default function App() {
  const route = useRoute()
  const { progress, record, reset, completed } = useProgress()
  const activeId = route.view === 'lesson' ? route.id : undefined
  const [defendedLesson, setDefendedLesson] = useState<RiskId | null>(null)
  const defended = activeId !== undefined && defendedLesson === activeId
  const setDefended = useCallback((on: boolean) => setDefendedLesson(on && activeId ? activeId : null), [activeId])
  const firstUnfinished = RISKS.find((risk) => !isComplete(progress[risk.id]))?.id ?? 'a01'

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [activeId, route.view])

  useEffect(() => {
    const risk = activeId ? RISK_BY_ID[activeId] : undefined
    document.title = risk ? `${risk.code} ${risk.title} · Learn OWASP` : 'Learn OWASP · interactive OWASP Top 10:2025 labs'
  }, [activeId])

  const onOutcome = useCallback(
    (outcome: LabOutcome) => {
      if (activeId) record(activeId, outcome)
    },
    [activeId, record],
  )

  const nextId: RiskId | undefined = activeId ? RISKS[RISKS.findIndex((risk) => risk.id === activeId) + 1]?.id : undefined

  return (
    <div className="artboard">
      <Sidebar route={route} firstUnfinished={firstUnfinished} onReset={reset} />
      <Brand />
      <ProgressCard completed={completed} total={RISKS.length} />

      <main className="stage">
        {route.view === 'home' && <Home progress={progress} firstUnfinished={firstUnfinished} />}
        {route.view === 'about' && <About />}
        {route.view === 'lesson' && (
          <LabFrame
            key={route.id}
            risk={RISK_BY_ID[route.id]}
            defended={defended}
            onDefendedChange={setDefended}
            lessonProgress={progress[route.id]}
            onOutcome={onOutcome}
            onNext={nextId ? () => navigate({ view: 'lesson', id: nextId }) : undefined}
          />
        )}
      </main>

      {route.view === 'lesson' ? <InfoPanel key={route.id} risk={RISK_BY_ID[route.id]} defended={defended} /> : <HomeInfo />}

      <LessonStrip activeId={activeId} progress={progress} />
    </div>
  )
}
