import { create } from 'zustand'

// ─── Constants ───────────────────────────────────────────────
const INACTIVITY_TIMEOUT_MS = 20 * 60 * 1000   // 20 minutes
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'mousemove', 'touchstart', 'scroll', 'click'] as const

interface User {
    id: string
    email: string
    role: 'admin' | 'department_admin' | 'student'
    is_active: boolean
    department_branch?: string
}

interface AuthState {
    user: User | null
    token: string | null
    isLoading: boolean
    login: (token: string, user: User) => void
    setAuth: (token: string, user: User) => void
    logout: () => void
    setLoading: (loading: boolean) => void
}

// ─── Inactivity timer (module-level so it survives re-renders) ──
let _inactivityTimer: ReturnType<typeof setTimeout> | null = null

function _clearInactivityTimer() {
    if (_inactivityTimer) {
        clearTimeout(_inactivityTimer)
        _inactivityTimer = null
    }
}

function _startInactivityTimer() {
    if (typeof window === 'undefined') return
    _clearInactivityTimer()
    _inactivityTimer = setTimeout(() => {
        // Auto-logout on inactivity
        useAuthStore.getState().logout()
        window.location.href = '/login?reason=inactive'
    }, INACTIVITY_TIMEOUT_MS)
}

function _resetInactivityTimer() {
    // Only reset if user is actually logged in
    if (useAuthStore.getState().token) {
        _startInactivityTimer()
    }
}

// ─── Store ───────────────────────────────────────────────────
// Uses sessionStorage: auth is per-tab, new tabs require login
export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    token: typeof window !== 'undefined' ? sessionStorage.getItem('token') : null,
    isLoading: true,

    login: (token, user) => {
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('token', token)
            sessionStorage.setItem('user', JSON.stringify(user))
        }
        set({ token, user, isLoading: false })
        _startInactivityTimer()
    },

    setAuth: (token, user) => {
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('token', token)
            sessionStorage.setItem('user', JSON.stringify(user))
        }
        set({ token, user, isLoading: false })
        _startInactivityTimer()
    },

    logout: () => {
        _clearInactivityTimer()
        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('token')
            sessionStorage.removeItem('user')
        }
        set({ token: null, user: null })
    },

    setLoading: (loading) => set({ isLoading: loading }),
}))

// ─── Initialize from sessionStorage + wire up activity listeners ──
if (typeof window !== 'undefined') {
    const user = sessionStorage.getItem('user')
    if (user) {
        try {
            useAuthStore.setState({ user: JSON.parse(user), isLoading: false })
            _startInactivityTimer()
        } catch {
            useAuthStore.setState({ isLoading: false })
        }
    } else {
        useAuthStore.setState({ isLoading: false })
    }

    // Reset the inactivity timer on any user activity
    ACTIVITY_EVENTS.forEach((event) => {
        window.addEventListener(event, _resetInactivityTimer, { passive: true })
    })
}
