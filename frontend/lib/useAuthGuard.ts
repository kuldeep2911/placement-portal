'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'

/**
 * Role → dashboard path mapping (single source of truth).
 * Every redirect in the app should reference this map.
 */
export const ROLE_DASHBOARDS: Record<string, string> = {
    admin: '/admin/dashboard',
    department_admin: '/department-admin/dashboard',
    student: '/student/dashboard',
}

/**
 * Resolve the correct dashboard path for a given role.
 * Falls back to /login for unknown roles.
 */
export function getDashboardForRole(role?: string): string {
    if (!role) return '/login'
    return ROLE_DASHBOARDS[role] || '/login'
}

interface User {
    id: string
    email: string
    role: 'admin' | 'department_admin' | 'student'
    is_active: boolean
    department_branch?: string
}

interface AuthGuardResult {
    user: User | null
    isLoading: boolean
    isAuthorized: boolean
}

/**
 * Hook to protect a layout for a specific role.
 *
 * - No token/user → redirect to /login
 * - Wrong role    → redirect to the correct dashboard for the user's actual role
 * - Correct role  → isAuthorized = true, render children
 *
 * @param requiredRole  The role this layout requires (e.g. 'admin')
 */
export function useAuthGuard(requiredRole: string): AuthGuardResult {
    const router = useRouter()
    const { user, token, isLoading } = useAuthStore()
    const [isAuthorized, setIsAuthorized] = useState(false)

    useEffect(() => {
        if (isLoading) return          // still hydrating from localStorage

        if (!token || !user) {
            router.replace('/login')
            return
        }

        if (user.role !== requiredRole) {
            // Send them to their own dashboard, not an error page
            router.replace(getDashboardForRole(user.role))
            return
        }

        setIsAuthorized(true)
    }, [isLoading, token, user, requiredRole, router])

    return { user, isLoading, isAuthorized }
}
