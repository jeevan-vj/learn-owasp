import { useEffect, useState } from 'react'
import { isRiskId, type RiskId } from '../data/risks'

export type Route = { view: 'home' } | { view: 'lesson'; id: RiskId } | { view: 'about' }

function parse(hash: string): Route {
  const path = hash.replace(/^#\/?/, '')
  if (path === 'about') return { view: 'about' }
  if (isRiskId(path)) return { view: 'lesson', id: path }
  return { view: 'home' }
}

export function navigate(route: Route) {
  switch (route.view) {
    case 'home':
      window.location.hash = '/'
      return
    case 'about':
      window.location.hash = '/about'
      return
    case 'lesson':
      window.location.hash = `/${route.id}`
      return
    default: {
      const unreachable: never = route
      throw new Error(`Unknown route ${JSON.stringify(unreachable)}`)
    }
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
