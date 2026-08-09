import type { MainPage } from '../components/Layout'

export function detailSourceFor(page: MainPage): Exclude<MainPage, 'add' | 'settings'> {
  return page === 'radar' || page === 'history' ? page : 'items'
}
