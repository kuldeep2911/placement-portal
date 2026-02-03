import { create } from 'zustand'

interface User {
    id: string
    email: string
    role: 'super_admin' | 'placement_admin' | 'student'
    is_active: boolean
}

interface AuthState {
    user: User | null
    token: string | null
    isLoading: boolean
    login: (token: string, user: User) => void
    logout: () => void
    setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
    isLoading: true,

    login: (token, user) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('token', token)
            localStorage.setItem('user', JSON.stringify(user))
        }
        set({ token, user, isLoading: false })
    },

    logout: () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token')
            localStorage.removeItem('user')
        }
        set({ token: null, user: null })
    },

    setLoading: (loading) => set({ isLoading: loading }),
}))

// Initialize from localStorage
if (typeof window !== 'undefined') {
    const user = localStorage.getItem('user')
    if (user) {
        try {
            useAuthStore.setState({ user: JSON.parse(user), isLoading: false })
        } catch {
            useAuthStore.setState({ isLoading: false })
        }
    } else {
        useAuthStore.setState({ isLoading: false })
    }
}
