import {
  createBrowserHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { ResultPage } from './features/result/ResultPage'
import { Wizard } from './features/wizard/Wizard'
import { RootLayout } from './layout/RootLayout'

const rootRoute = createRootRoute({ component: RootLayout })
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Wizard,
})
const resultRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/result',
  component: ResultPage,
})
const routeTree = rootRoute.addChildren([indexRoute, resultRoute])

export function createAppRouter(initialLocation?: string) {
  const history =
    initialLocation === undefined
      ? createBrowserHistory()
      : createMemoryHistory({ initialEntries: [initialLocation] })
  return createRouter({ routeTree, history })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
