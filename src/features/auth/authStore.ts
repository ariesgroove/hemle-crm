import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const API = 'https://dummyjson.com'
const DUREE_MINUTES = 30

export type Role = 'admin' | 'commercial'
export type User = { id: number; firstName: string; lastName: string; image: string; role: Role }

type Tokens = { accessToken: string; refreshToken: string }

type AuthState = {
  user: User | null
  tokens: Tokens | null
  login: (username: string, password: string) => Promise<void>
  checkSession: () => Promise<void>
  logout: () => void
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(API + path, options)
  if (!response.ok) {
    throw Object.assign(new Error('Requête refusée'), { status: response.status })
  }
  return response.json() as Promise<T>
}

const post = (body: object): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

// Le rôle vient toujours du compte renvoyé par l'API
async function fetchUser(accessToken: string): Promise<User> {
  const me = await request<Omit<User, 'role'> & { role: string }>('/auth/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return {
    id: me.id,
    firstName: me.firstName,
    lastName: me.lastName,
    image: me.image,
    role: me.role === 'admin' ? 'admin' : 'commercial',
  }
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,

      login: async (username, password) => {
        const tokens = await request<Tokens>(
          '/auth/login',
          post({ username, password, expiresInMins: DUREE_MINUTES }),
        )
        const user = await fetchUser(tokens.accessToken)
        set({ user, tokens })
      },

      checkSession: async () => {
        const { tokens, logout } = get()
        if (!tokens) return logout()
        try {
          set({ user: await fetchUser(tokens.accessToken) })
        } catch {
          // Jeton expiré : on tente de le renouveler
          try {
            const fresh = await request<Tokens>(
              '/auth/refresh',
              post({ refreshToken: tokens.refreshToken, expiresInMins: DUREE_MINUTES }),
            )
            set({ tokens: fresh, user: await fetchUser(fresh.accessToken) })
          } catch (error) {
            // On ne déconnecte pas pour une simple panne réseau
            if ((error as { status?: number }).status) logout()
          }
        }
      },

      logout: () => set({ user: null, tokens: null }),
    }),
    { name: 'hemle-session' },
  ),
)
