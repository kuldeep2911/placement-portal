'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { getDashboardForRole } from '@/lib/useAuthGuard'

export default function Home() {
    const router = useRouter()
    const { user, token, isLoading } = useAuthStore()

    useEffect(() => {
        if (isLoading) return

        if (token && user) {
            router.replace(getDashboardForRole(user.role))
        } else {
            router.replace('/login')
        }
    }, [isLoading, token, user, router])

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading...</p>
            </div>
        </div>
    )
}
