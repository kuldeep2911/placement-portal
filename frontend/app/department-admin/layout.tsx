'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { useAuthGuard } from '@/lib/useAuthGuard'
import { LayoutDashboard, Briefcase, BarChart3, LogOut, Sparkles, ClipboardList, UserCheck, Zap } from 'lucide-react'

// Restricted navigation for department admins - NO settings, NO student management write ops
const deptAdminNav = [
    { name: 'Overview', href: '/department-admin/dashboard', icon: LayoutDashboard },
    { name: 'Student Explorer', href: '/department-admin/student-explorer', icon: Sparkles },
    { name: 'Jobs (View Only)', href: '/department-admin/jobs', icon: Briefcase },
    { name: 'AI Ranking Engine', href: '/department-admin/rankings', icon: Zap },
    { name: 'Shortlists', href: '/department-admin/shortlists', icon: ClipboardList },
    { name: 'Selections', href: '/department-admin/selections', icon: UserCheck },
    { name: 'Analytics', href: '/department-admin/analytics', icon: BarChart3 },
]


export default function DepartmentAdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const router = useRouter()
    const { logout } = useAuthStore()
    const { user, isLoading, isAuthorized } = useAuthGuard('department_admin')

    const handleLogout = () => {
        logout()
        router.push('/login')
    }

    // Get branch from user data
    const branch = user?.department_branch || 'Unknown'

    // Show loading spinner while auth is being checked
    if (isLoading || !isAuthorized) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin h-10 w-10 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-500">Verifying access...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex bg-gray-50">
            {/* Sidebar - Fixed height with sticky footer */}
            <aside className="w-64 bg-white border-r border-gray-100 flex flex-col h-screen sticky top-0">
                {/* Logo */}
                <div className="p-6 border-b border-gray-100 flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="font-bold text-gray-900">Department Portal</h1>
                            <p className="text-xs text-emerald-600 font-medium">{branch} Branch</p>
                        </div>
                    </div>
                </div>

                {/* Navigation - Scrollable */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {deptAdminNav.map((item) => {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                            >
                                <item.icon className="w-5 h-5" />
                                {item.name}
                            </Link>
                        )
                    })}
                </nav>

                {/* Branch indicator */}
                <div className="px-4 py-3 bg-emerald-50 border-t border-emerald-100">
                    <p className="text-xs text-emerald-600 font-medium">Viewing data for:</p>
                    <p className="text-sm font-bold text-emerald-700">{branch} Branch Only</p>
                </div>

                {/* User - Always visible at bottom */}
                <div className="p-4 border-t border-gray-100 bg-white flex-shrink-0">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                            <span className="text-emerald-600 font-medium">
                                {user?.email?.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">Dept Admin</p>
                            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-gray-500 hover:text-red-600 text-sm w-full"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                {children}
            </main>
        </div>
    )
}
