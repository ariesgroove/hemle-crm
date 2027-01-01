import { MemoryRouter, Route, Routes } from 'react-router'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../../app/ProtectedRoute'
import { useAuth } from './authStore'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('authentification', () => {
  beforeEach(() => {
    useAuth.setState({ user: null, tokens: null })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each([
    ['emilys', 'emilyspass', 'admin'],
    ['michaelw', 'michaelwpass', 'commercial'],
  ])('connecte %s avec le rôle %s', async (username, password, role) => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(jsonResponse({ accessToken: `access-${username}`, refreshToken: `refresh-${username}` }))
      .mockResolvedValueOnce(jsonResponse({
        id: 1,
        firstName: 'Test',
        lastName: 'User',
        image: '',
        role,
      })),
    )

    await useAuth.getState().login(username, password)
    expect(useAuth.getState().user?.role).toBe(role)
    expect(useAuth.getState().tokens?.accessToken).toBe(`access-${username}`)
  })

  it('bloque une route admin pour un commercial', async () => {
    useAuth.setState({
      user: {
        id: 2,
        firstName: 'Michael',
        lastName: 'Commercial',
        image: '',
        role: 'commercial',
      },
      tokens: null,
    })

    render(
      <MemoryRouter initialEntries={['/administration']}>
        <Routes>
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/administration" element={<h1>Administration</h1>} />
          </Route>
          <Route path="/403" element={<h1>Accès refusé</h1>} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('Accès refusé')).toBeInTheDocument())
  })

  it('refuse un mauvais identifiant et gère une panne réseau', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(jsonResponse({ message: 'bad' }, 400)))
    await expect(useAuth.getState().login('inconnu', 'bad')).rejects.toMatchObject({ status: 400 })

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('offline')))
    await expect(useAuth.getState().login('emilys', 'emilyspass')).rejects.toThrow()
  })
})
