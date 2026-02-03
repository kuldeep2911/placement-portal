'use client'

import { useState, useEffect } from 'react'
import { studentApi } from '@/lib/api'
import {
    FileText,
    Briefcase,
    MapPin,
    Clock,
    Trophy,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    XCircle,
    Timer
} from 'lucide-react'

// Application type
interface Application {
    id: string
    job_id: string
    job_title: string
    company: string
    location: string
    status: string
    applied_at: string | null
    shortlisted_at: string | null
    selected_at: string | null
    total_score: number
    rank: number | null
}

// Status configuration
const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; icon: any }> = {
    enrolled: { label: 'Applied', bg: 'bg-blue-100', text: 'text-blue-700', icon: FileText },
    shortlisted: { label: 'Shortlisted', bg: 'bg-amber-100', text: 'text-amber-700', icon: Timer },
    selected: { label: 'Selected', bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
    rejected: { label: 'Not Selected', bg: 'bg-red-100', text: 'text-red-700', icon: XCircle },
    withdrawn: { label: 'Withdrawn', bg: 'bg-gray-100', text: 'text-gray-700', icon: AlertCircle },
}

// Format date
const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    })
}

export default function MyApplicationsPage() {
    const [applications, setApplications] = useState<Application[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadApplications = async () => {
        setLoading(true)
        setError(null)
        try {
            const { data } = await studentApi.getApplications()
            console.log('Applications data:', data)
            // Debug: log shortlisted_at for rejected apps
            data?.forEach((app: any) => {
                if (app.status === 'rejected') {
                    console.log(`Rejected app: ${app.job_title}, shortlisted_at: ${app.shortlisted_at}`)
                }
            })
            setApplications(data || [])
        } catch (err: any) {
            console.error('Error loading applications:', err)
            setError(err.response?.data?.detail || 'Failed to load applications')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadApplications()
    }, [])

    // Stats
    const stats = {
        total: applications.length,
        pending: applications.filter(a => a.status === 'enrolled').length,
        shortlisted: applications.filter(a => a.status === 'shortlisted' || a.status === 'selected').length,
        selected: applications.filter(a => a.status === 'selected').length,
    }

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-500">Loading your applications...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="p-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
                </div>
                <div className="card p-12 text-center">
                    <AlertCircle className="w-16 h-16 mx-auto text-red-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to Load Applications</h3>
                    <p className="text-gray-500 mb-4">{error}</p>
                    <button onClick={loadApplications} className="btn-primary inline-flex items-center gap-2">
                        <RefreshCw className="w-4 h-4" /> Try Again
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
                    <p className="text-gray-600">Track your job applications and selection status</p>
                </div>
                <button onClick={loadApplications} className="btn-secondary inline-flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" /> Refresh
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-4 mb-8">
                <div className="card p-4 text-center border-l-4 border-gray-400">
                    <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
                    <div className="text-sm text-gray-500">Total Applied</div>
                </div>
                <div className="card p-4 text-center border-l-4 border-blue-500">
                    <div className="text-3xl font-bold text-blue-600">{stats.pending}</div>
                    <div className="text-sm text-gray-500">Under Review</div>
                </div>
                <div className="card p-4 text-center border-l-4 border-amber-500">
                    <div className="text-3xl font-bold text-amber-600">{stats.shortlisted}</div>
                    <div className="text-sm text-gray-500">Shortlisted</div>
                </div>
                <div className="card p-4 text-center border-l-4 border-green-500">
                    <div className="text-3xl font-bold text-green-600">{stats.selected}</div>
                    <div className="text-sm text-gray-500">Selected</div>
                </div>
            </div>

            {/* Applications List */}
            {applications.length === 0 ? (
                <div className="card p-12 text-center">
                    <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Applications Yet</h3>
                    <p className="text-gray-500 mb-4">You haven't applied to any jobs yet. Browse available openings to get started!</p>
                    <a href="/student/jobs" className="btn-primary inline-flex items-center gap-2">
                        <Briefcase className="w-4 h-4" /> Browse Jobs
                    </a>
                </div>
            ) : (
                <div className="space-y-4">
                    {applications.map(app => {
                        const statusConfig = STATUS_CONFIG[app.status] || STATUS_CONFIG.enrolled
                        const StatusIcon = statusConfig.icon

                        return (
                            <div key={app.id} className="card p-6 hover:shadow-lg transition-shadow">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        {/* Job Title & Status */}
                                        <div className="flex items-center gap-3 mb-3">
                                            <h3 className="text-lg font-semibold text-gray-900">{app.job_title}</h3>
                                            <div className="flex gap-2">
                                                {/* Show dual badge for Selected students */}
                                                {/* Show dual badge for Selected students */}
                                                {app.status === 'selected' && (
                                                    <span className={`px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-700 inline-flex items-center gap-1`}>
                                                        <Timer className="w-3 h-3" /> Shortlisted
                                                    </span>
                                                )}
                                                {/* Show Shortlisted badge for Rejected students who were shortlisted */}
                                                {app.status === 'rejected' && app.shortlisted_at && (
                                                    <span className={`px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-700 inline-flex items-center gap-1`}>
                                                        <Timer className="w-3 h-3" /> Shortlisted
                                                    </span>
                                                )}
                                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusConfig.bg} ${statusConfig.text} inline-flex items-center gap-1`}>
                                                    <StatusIcon className="w-3 h-3" /> {statusConfig.label}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Job Details */}
                                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                                            <span className="flex items-center gap-1">
                                                <Briefcase className="w-4 h-4" /> {app.company}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MapPin className="w-4 h-4" /> {app.location}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-4 h-4" /> Applied {formatDate(app.applied_at)}
                                            </span>
                                        </div>

                                        {/* Progress Timeline - Updated to handle rejection */}
                                        <div className="flex items-center gap-2">
                                            <div className={`w-3 h-3 rounded-full ${app.applied_at ? 'bg-blue-500' : 'bg-gray-300'}`} title="Applied" />
                                            <div className={`flex-1 h-0.5 ${app.shortlisted_at ? 'bg-amber-500' : 'bg-gray-200'}`} />
                                            <div className={`w-3 h-3 rounded-full ${app.shortlisted_at ? 'bg-amber-500' : 'bg-gray-300'}`} title="Shortlisted" />
                                            <div className={`flex-1 h-0.5 ${app.status === 'selected' ? 'bg-green-500' : app.status === 'rejected' ? 'bg-red-500' : 'bg-gray-200'}`} />
                                            <div className={`w-3 h-3 rounded-full ${app.status === 'selected' ? 'bg-green-500' : app.status === 'rejected' ? 'bg-red-500' : 'bg-gray-300'}`} title={app.status === 'rejected' ? 'Rejected' : 'Selected'} />
                                        </div>
                                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                                            <span>Applied</span>
                                            <span>Shortlisted</span>
                                            <span>{app.status === 'rejected' ? 'Rejected' : 'Selected'}</span>
                                        </div>
                                    </div>

                                    {/* Rank & Score */}
                                    <div className="flex items-center gap-6 ml-6">
                                        {app.rank && (
                                            <div className="text-center">
                                                <div className="flex items-center gap-1 text-amber-600">
                                                    <Trophy className="w-5 h-5" />
                                                    <span className="text-xl font-bold">#{app.rank}</span>
                                                </div>
                                                <div className="text-xs text-gray-500">Your Rank</div>
                                            </div>
                                        )}
                                        {app.total_score > 0 && (
                                            <div className="text-center">
                                                <div className="text-xl font-bold text-indigo-600">{app.total_score.toFixed(1)}</div>
                                                <div className="text-xs text-gray-500">Score</div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
