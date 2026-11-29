/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { ROLE } from '@/lib/roles'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { AppHeader } from '../app-header'
import { PublicHeader } from '../public-header'

afterEach(() => {
  cleanup()
  useAuthStore.getState().auth.reset()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState())
  vi.unstubAllGlobals()
})

test.each([
  {
    layout: 'public',
    path: '/',
    homeName: /U Key/,
    Header: () => (
      <PublicHeader
        siteName='U Key'
        showThemeSwitch={false}
        showLanguageSwitcher={false}
        showAuthButtons={false}
        showNotifications={false}
      />
    ),
  },
  {
    layout: 'authenticated',
    path: '/dashboard/overview',
    homeName: /Go to home/,
    Header: () => (
      <SidebarProvider>
        <AppHeader rightContent={false} />
      </SidebarProvider>
    ),
  },
])(
  '$layout navigation hides the current version for a signed-in administrator',
  async ({ path, homeName, Header }) => {
    const version = 'v1.0.0-rc.51.aihomes.1'
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, gcTime: 0 } },
    })
    client.setQueryData(STATUS_QUERY_KEY, { version })
    client.setQueryData(['notice'], { success: true, data: '' })
    vi.stubGlobal('fetch', async () => Response.json([]))
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    useAuthStore
      .getState()
      .auth.setUser({ id: 1, username: 'admin', role: ROLE.ADMIN })
    useSystemConfigStore.getState().setLoading(false)

    const router = createRouter({
      routeTree: createRootRoute({
        component: Header,
      }),
      history: createMemoryHistory({ initialEntries: [path] }),
    })
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    )

    const header = within(await screen.findByRole('banner'))
    expect(header.getByRole('link', { name: homeName })).toBeVisible()
    expect(header.queryByText(version)).not.toBeInTheDocument()
    expect(
      header.queryByRole('button', { name: /System updates/ })
    ).not.toBeInTheDocument()
  }
)
