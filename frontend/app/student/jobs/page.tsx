'use client'
import { useState, useEffect } from 'react'
import { jobsApi } from '@/lib/api'
import { Briefcase, Calendar, MapPin, DollarSign, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react'

export default function StudentJobs() {
    const [jobs, setJobs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [applying, setApplying] = useState<string | null>(null)
    const [message, setMessage] = useState('')

    const [selectedJob, setSelectedJob] = useState<any | null>(null)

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
            if (selectedJob?.id === jobId) {
                // Optionally update selectedJob state or close modal
            }
        } catch (error: any) {
            setMessage(error.response?.data?.detail || 'Failed to apply')
        } finally {
            setApplying(null)
        }
    }

    if (loading) return <div className="p-8 text-center text-gray-500">Loading opportunities...</div>

    return (
        <div className="max-w-5xl mx-auto p-8 relative">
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
                                        {job.required_skills?.slice(0, 3).map((skill: string, i: number) => (
                                            <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded border">
                                                {skill}
                                            </span>
                                        ))}
                                        {job.required_skills?.length > 3 && (
                                            <span className="px-2 py-1 bg-gray-50 text-gray-500 text-xs rounded border">
                                                +{job.required_skills.length - 3} more
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-end justify-center min-w-[140px] gap-3">
                                    <button
                                        onClick={() => setSelectedJob(job)}
                                        className="btn btn-outline w-full text-sm"
                                    >
                                        View Details
                                    </button>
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

            {/* Job Details Modal */}
            {selectedJob && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scaleIn">
                        <div className="p-6 border-b sticky top-0 bg-white z-10 flex justify-between items-start">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">{selectedJob.title}</h2>
                                <p className="text-primary-600 font-medium text-lg">{selectedJob.company}</p>
                            </div>
                            <button
                                onClick={() => setSelectedJob(null)}
                                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Key Implementation Details */}
                            <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-5 h-5 text-gray-400" />
                                    <span>{selectedJob.location || 'Remote'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-gray-400" />
                                    <span>{selectedJob.salary_range || 'Not Disclosed'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Briefcase className="w-5 h-5 text-gray-400" />
                                    <span className="capitalize">{selectedJob.type}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-5 h-5 text-gray-400" />
                                    <span>Deadline: {new Date(selectedJob.enrollment_deadline).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            <div>
                                <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
                                <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-wrap">
                                    {selectedJob.description}
                                </div>
                            </div>

                            {selectedJob.required_skills && selectedJob.required_skills.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Required Skills</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedJob.required_skills.map((skill: string, i: number) => (
                                            <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 text-sm rounded-full font-medium border border-indigo-100">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {selectedJob.eligible_branches && selectedJob.eligible_branches.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Eligible Branches</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedJob.eligible_branches.map((branch: string, i: number) => (
                                            <span key={i} className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded border border-gray-200">
                                                {branch}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-6 bg-gray-50 p-4 rounded-lg border border-gray-100">
                                {selectedJob.min_cgpa && (
                                    <div>
                                        <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Min CGPA</span>
                                        <p className="font-semibold text-gray-900">{selectedJob.min_cgpa}</p>
                                    </div>
                                )}
                                {typeof selectedJob.max_backlogs === 'number' && (
                                    <div>
                                        <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Max Backlogs</span>
                                        <p className="font-semibold text-gray-900">{selectedJob.max_backlogs} Allowed</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-6 border-t bg-gray-50 flex justify-end gap-3 sticky bottom-0">
                            <button
                                onClick={() => setSelectedJob(null)}
                                className="btn btn-secondary"
                            >
                                Close
                            </button>
                            <button
                                onClick={() => handleApply(selectedJob.id)}
                                disabled={applying === selectedJob.id}
                                className="btn-primary min-w-[140px] flex items-center justify-center gap-2"
                            >
                                {applying === selectedJob.id ? (
                                    'Applying...'
                                ) : (
                                    <>
                                        Apply Now <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
