'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import api from '@/lib/api'
import { Users, Briefcase, UserCheck, TrendingUp, ArrowUpRight, FileCheck } from 'lucide-react'

interface DashboardStats {
    total_students: number
    by_branch: { branch: string; count: number }[]
    by_batch: { batch: string; count: number }[]
    branch_filter?: string
}

export default function DepartmentAdminDashboard() {
    const { user } = useAuthStore()
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [loading, setLoading] = useState(true)

    const branch = user?.department_branch || 'Unknown'

    useEffect(() => {
        loadStats()
    }, [])

    const loadStats = async () => {
        try {
            const response = await api.get('/admin/student-explorer/stats')
            setStats(response.data)
        } catch (error) {
            console.error('Failed to load stats:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
            </div>
        )
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <span className="text-emerald-600 font-bold text-lg">{branch.charAt(0)}</span>
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{branch} Department Dashboard</h1>
                        <p className="text-gray-500">Overview of your department's placement data</p>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <Users className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Total Students</p>
                            <p className="text-2xl font-bold text-gray-900">{stats?.total_students || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                            <Briefcase className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Branch</p>
                            <p className="text-2xl font-bold text-gray-900">{branch}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Batches</p>
                            <p className="text-2xl font-bold text-gray-900">{stats?.by_batch?.length || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                            <UserCheck className="w-6 h-6 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Access Level</p>
                            <p className="text-lg font-bold text-gray-900">Branch Only</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Batch Distribution */}
                <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Students by Batch</h2>
                    {stats?.by_batch && stats.by_batch.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {stats.by_batch.map((item) => (
                                <div key={item.batch} className="text-center p-4 bg-gray-50 rounded-lg">
                                    <p className="text-3xl font-bold text-emerald-600">{item.count}</p>
                                    <p className="text-sm text-gray-500">Batch {item.batch}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">No student data available</div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
                    <div className="space-y-3">
                        <QuickActionLink
                            href="/department-admin/student-explorer"
                            label="Student Explorer"
                            icon={Users}
                        />
                        <QuickActionLink
                            href="/department-admin/shortlists"
                            label="Review Shortlists"
                            icon={FileCheck}
                        />
                        <QuickActionLink
                            href="/department-admin/analytics"
                            label="Department Analytics"
                            icon={TrendingUp}
                        />
                        <QuickActionLink
                            href="/department-admin/jobs"
                            label="View Job Postings"
                            icon={Briefcase}
                        />
                    </div>
                </div>
            </div>

            {/* Info Card */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
                <h3 className="font-semibold text-emerald-800 mb-2">Department Admin Access</h3>
                <ul className="text-sm text-emerald-700 space-y-1">
                    <li>✓ View and search students from {branch} branch only</li>
                    <li>✓ View all job postings (read-only)</li>
                    <li>✓ Manage shortlists and selections for {branch} students</li>
                    <li>✓ View analytics filtered to {branch} branch</li>
                    <li>✗ Cannot create or edit jobs</li>
                    <li>✗ Cannot add or remove students</li>
                </ul>
            </div>
        </div>
    )
}

function QuickActionLink({ href, label, icon: Icon }: any) {
    return (
        <a
            href={href}
            className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50 transition-colors group"
        >
            <div className="flex items-center gap-3">
                <Icon className="w-5 h-5 text-gray-400 group-hover:text-emerald-500" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-emerald-600">{label}</span>
            </div>
            <ArrowUpRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500" />
        </a>
    )
}
