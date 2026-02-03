'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { studentApi } from '@/lib/api'
import { PieChart, Briefcase, Star } from 'lucide-react'

export default function StudentDashboard() {
    const [profile, setProfile] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadDashboard()
    }, [])

    const loadDashboard = async () => {
        try {
            const { data } = await studentApi.getProfile()
            setProfile(data)
        } catch (error) {
            console.error('Failed to load profile', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>

    return (
        <div className="p-8 space-y-8">
            {/* Minimal Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Welcome back, {profile?.name?.split(' ')[0]}! 👋</h1>
                <p className="text-gray-500">Here's what's happening with your placement journey.</p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card p-6 border-l-4 border-primary-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-500 text-sm font-medium">Profile Score</span>
                        <PieChart className="w-5 h-5 text-primary-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{profile?.profile_completion}%</div>
                    <Link href="/student/profile" className="text-sm text-primary-600 hover:text-primary-700 font-medium mt-1 inline-block">
                        Improve Score →
                    </Link>
                </div>

                <div className="card p-6 border-l-4 border-blue-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-500 text-sm font-medium">CGPA</span>
                        <Star className="w-5 h-5 text-blue-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{profile?.cgpa || 'N/A'}</div>
                    <span className="text-sm text-green-600 font-medium">Verified</span>
                </div>

                <div className="card p-6 border-l-4 border-green-500">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-500 text-sm font-medium">Job Openings</span>
                        <Briefcase className="w-5 h-5 text-green-500" />
                    </div>
                    <div className="text-3xl font-bold text-gray-900">Browse</div>
                    <Link href="/student/jobs" className="text-sm text-gray-500 hover:text-gray-700 mt-1 inline-block">
                        View Available Jobs →
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Action Items */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">Recommended Actions</h2>
                    </div>

                    <div className="space-y-4">
                        {profile?.profile_completion < 80 && (
                            <div className="card p-4 flex items-center gap-4 border-l-4 border-yellow-400 bg-yellow-50/50">
                                <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                    <Star className="w-5 h-5 text-yellow-600" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-medium text-gray-900">Complete your profile</h3>
                                    <p className="text-sm text-gray-600">Reach 80% to unlock premium job applications.</p>
                                </div>
                                <Link href="/student/profile" className="btn-secondary text-sm">
                                    Update Now
                                </Link>
                            </div>
                        )}

                        {/* Job Recommendations */}
                        <div className="card p-6 text-center text-gray-500">
                            <p>Explore available job openings and apply to start your placement journey.</p>
                            <Link href="/student/jobs" className="btn-primary mt-4 inline-flex items-center gap-2">
                                <Briefcase className="w-4 h-4" />
                                Browse Jobs
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Profile Snapshot */}
                <div className="lg:col-span-1">
                    <div className="card p-6">
                        <h3 className="font-semibold text-gray-900 mb-4">Your Identity</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Name</label>
                                <p className="font-medium text-gray-900">{profile?.name}</p>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Registration No</label>
                                <p className="font-medium text-gray-900">{profile?.registration_number}</p>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Branch & Year</label>
                                <p className="font-medium text-gray-900">{profile?.branch} - {profile?.year} Year</p>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email</label>
                                <p className="font-medium text-gray-900 truncate">{profile?.user?.email || profile?.personal_email}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
