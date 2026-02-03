'use client'
import { useState, useEffect } from 'react'
import { jobsApi } from '@/lib/api'
import { Briefcase, Calendar, MapPin, DollarSign, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react'

export default function StudentJobs() {
    const [jobs, setJobs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [applying, setApplying] = useState<string | null>(null)
    const [message, setMessage] = useState('')

    useEffect(() => {
        loadJobs()
    }, [])

    const loadJobs = async () => {
        try {
            const { data } = await jobsApi.list()
            setJobs(data)
        } catch (error) {
            console.error('Failed to load jobs', error)
        } finally {
            setLoading(false)
        }
    }

    const handleApply = async (jobId: string) => {
        setApplying(jobId)
        try {
            await jobsApi.enroll(jobId, { job_id: jobId, custom_responses: {} })
            setMessage('Application submitted successfully!')
            // Refresh logic could go here, or just mark as applied locally
            setTimeout(() => setMessage(''), 3000)
        } catch (error: any) {
            setMessage(error.response?.data?.detail || 'Failed to apply')
        } finally {
            setApplying(null)
        }
    }

    if (loading) return <div className="p-8 text-center text-gray-500">Loading opportunities...</div>

    return (
        <div className="max-w-5xl mx-auto p-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Career Opportunities</h1>
                    <p className="text-gray-500">Explore and apply for internships and full-time roles.</p>
                </div>
                {message && (
                    <div className={`px-4 py-2 rounded-lg text-sm font-medium animate-pulse ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                        {message}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6">
                {jobs.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-xl border border-dashed">
                        <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No Openings Yet</h3>
                        <p className="text-gray-500">Check back later for new opportunities.</p>
                    </div>
                ) : (
                    jobs.map((job) => (
                        <div key={job.id} className="card p-6 hover:shadow-md transition-all border-l-4 border-l-transparent hover:border-l-primary-500">
                            <div className="flex flex-col md:flex-row justify-between gap-6">
                                <div className="flex-1">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h2 className="text-xl font-bold text-gray-900">{job.title}</h2>
                                            <p className="text-primary-600 font-medium">{job.company}</p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${job.type === 'job' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                                            }`}>
                                            {job.type.toUpperCase()}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600">
                                        <div className="flex items-center gap-1">
                                            <MapPin className="w-4 h-4" />
                                            {job.location}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <DollarSign className="w-4 h-4" />
                                            {job.salary_range || 'Not Disclosed'}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4" />
                                            Deadline: {new Date(job.enrollment_deadline).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                        {job.required_skills?.map((skill: string, i: number) => (
                                            <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded border">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-col items-end justify-center min-w-[140px] gap-3">
                                    <button
                                        onClick={() => handleApply(job.id)}
                                        disabled={applying === job.id}
                                        className="btn-primary w-full flex items-center justify-center gap-2"
                                    >
                                        {applying === job.id ? (
                                            'Applying...'
                                        ) : (
                                            <>
                                                Apply Now <ArrowRight className="w-4 h-4" />
                                            </>
                                        )}
                                    </button>
                                    <div className="text-xs text-center text-gray-500 w-full">
                                        {job.total_enrolled || 0} applicants
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
