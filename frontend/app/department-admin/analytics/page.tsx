'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import api from '@/lib/api'
import { BarChart3, Users, TrendingUp, Filter } from 'lucide-react'

interface Stats {
    total_students: number
    by_branch: { branch: string; count: number }[]
    by_year: { year: number; count: number }[]
    branch_filter: string | null
}

export default function DeptAdminAnalytics() {
    const { user } = useAuthStore()
    const [stats, setStats] = useState<Stats | null>(null)
    const [loading, setLoading] = useState(true)

    const branch = user?.department_branch || 'Unknown'

    useEffect(() => {
        loadStats()
    }, [])

    const loadStats = async () => {
        try {
            // Analytics endpoint already filters by branch for department admins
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
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
                    <p className="text-gray-500">
                        Statistics for <span className="font-medium text-emerald-600">{branch}</span> branch
                    </p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                    <Filter className="w-4 h-4" />
                    {branch} Only
                </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <Users className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Total Students</p>
                            <p className="text-3xl font-bold text-gray-900">{stats?.total_students || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                            <BarChart3 className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Branch</p>
                            <p className="text-3xl font-bold text-gray-900">{branch}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Academic Years</p>
                            <p className="text-3xl font-bold text-gray-900">{stats?.by_year?.length || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Year Distribution */}
            {stats?.by_year && stats.by_year.length > 0 && (
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm mb-8">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Students by Year</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {stats.by_year.map((item) => (
                            <div key={item.year} className="text-center p-6 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl">
                                <p className="text-4xl font-bold text-emerald-600">{item.count}</p>
                                <p className="text-sm text-gray-600 mt-1">Year {item.year}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Year Distribution Bar */}
            {stats?.by_year && stats.by_year.length > 0 && (
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Year-wise Distribution</h2>
                    <div className="space-y-4">
                        {stats.by_year.map((item) => {
                            const percentage = stats.total_students > 0
                                ? (item.count / stats.total_students) * 100
                                : 0
                            return (
                                <div key={item.year}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-gray-600">Year {item.year}</span>
                                        <span className="font-medium text-gray-900">{item.count} ({percentage.toFixed(1)}%)</span>
                                    </div>
                                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
