'use client'
import { useEffect, useState } from 'react'
import { Users, Briefcase, CheckCircle, TrendingUp, Clock, ArrowUpRight } from 'lucide-react'
import { analyticsApi } from '@/lib/api'

interface DashboardStats {
    total_students: number
    active_students: number
    active_jobs: number
    avg_trust_score: number
    enrollment_rate: number
}

interface SkillDemand {
    name: string
    demand: number
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [skillDemand, setSkillDemand] = useState<SkillDemand[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadDashboardData()
    }, [])

    const loadDashboardData = async () => {
        try {
            const [statsRes, demandRes] = await Promise.all([
                analyticsApi.getDashboard(),
                analyticsApi.getSkillDemand()
            ])
            setStats(statsRes.data)
            setSkillDemand(demandRes.data)
        } catch (err) {
            console.error('Failed to load dashboard', err)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
                <p className="text-gray-500">Welcome back! Here's what's happening today.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                    title="Total Students"
                    value={stats?.total_students || 0}
                    icon={Users}
                    color="blue"
                    change="+12%"
                />
                <StatCard
                    title="Active Students"
                    value={stats?.active_students || 0}
                    icon={CheckCircle}
                    color="green"
                    change={`${stats?.enrollment_rate || 0}% activated`}
                />
                <StatCard
                    title="Active Openings"
                    value={stats?.active_jobs || 0}
                    icon={Briefcase}
                    color="orange"
                    change="+3 this week"
                />
                <StatCard
                    title="Avg Trust Score"
                    value={`${stats?.avg_trust_score || 0}%`}
                    icon={TrendingUp}
                    color="purple"
                    change="Overall"
                />
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Skill Demand */}
                <div className="lg:col-span-2 card p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Skill Demand Trends</h2>
                    <div className="space-y-3">
                        {skillDemand.slice(0, 8).map((skill, i) => (
                            <div key={i} className="flex items-center gap-4">
                                <span className="w-28 text-sm text-gray-600 truncate">{skill.name}</span>
                                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full gradient-primary rounded-full"
                                        style={{ width: `${Math.min(skill.demand * 10, 100)}%` }}
                                    />
                                </div>
                                <span className="text-sm font-medium text-gray-700 w-8">{skill.demand}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="card p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
                    <div className="space-y-3">
                        <QuickActionLink href="/admin/students" label="Upload Students" icon={Users} />
                        <QuickActionLink href="/admin/jobs/new" label="Create Job Posting" icon={Briefcase} />
                        <QuickActionLink href="/admin/rankings" label="View Rankings" icon={TrendingUp} />
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="mt-6 card p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
                <div className="space-y-4">
                    <ActivityItem
                        title="New job posting created"
                        description="Software Engineer at TCS"
                        time="2 hours ago"
                    />
                    <ActivityItem
                        title="Student batch uploaded"
                        description="150 students from CSE 2024 batch"
                        time="5 hours ago"
                    />
                    <ActivityItem
                        title="Rankings generated"
                        description="Google SDE Internship - 45 candidates ranked"
                        time="Yesterday"
                    />
                </div>
            </div>
        </div>
    )
}

function StatCard({ title, value, icon: Icon, color, change }: any) {
    const colorClasses: Record<string, string> = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-green-50 text-green-600',
        orange: 'bg-primary-50 text-primary-600',
        purple: 'bg-purple-50 text-purple-600',
    }

    return (
        <div className="stat-card card-hover">
            <div className="flex items-center justify-between">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
                    <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-gray-500 bg-gray-50 px-2 py-1 rounded-full">
                    {change}
                </span>
            </div>
            <div className="mt-4">
                <p className="text-sm text-gray-500">{title}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
            </div>
        </div>
    )
}

function QuickActionLink({ href, label, icon: Icon }: any) {
    return (
        <a
            href={href}
            className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-primary-200 hover:bg-primary-50 transition-colors group"
        >
            <div className="flex items-center gap-3">
                <Icon className="w-5 h-5 text-gray-400 group-hover:text-primary-500" />
                <span className="text-sm font-medium text-gray-700 group-hover:text-primary-600">{label}</span>
            </div>
            <ArrowUpRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500" />
        </a>
    )
}

function ActivityItem({ title, description, time }: any) {
    return (
        <div className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50">
            <div className="w-2 h-2 mt-2 rounded-full bg-primary-500" />
            <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{title}</p>
                <p className="text-sm text-gray-500">{description}</p>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400">
                <Clock className="w-3 h-3" />
                {time}
            </div>
        </div>
    )
}
