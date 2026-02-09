'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import api from '@/lib/api'
import { Briefcase, Calendar, MapPin, DollarSign, Users, Eye, Lock, X, FileText, Clock, Building2, GraduationCap, IndianRupee, Banknote } from 'lucide-react'

interface Job {
    id: string
    title: string
    company: string
    location: string
    job_type: string
    salary_range: string
    status: string
    eligible_branches: string[]
    enrollment_deadline: string
    created_at: string
    description?: string
    requirements?: string[]
    min_cgpa?: number
    max_backlogs?: number
    eligible_courses?: string[]
    min_10th_percentage?: number
    min_12th_percentage?: number
}

export default function DeptAdminJobs() {
    const { user } = useAuthStore()
    const [jobs, setJobs] = useState<Job[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedJob, setSelectedJob] = useState<Job | null>(null)
    const [showDetailsModal, setShowDetailsModal] = useState(false)

    const branch = user?.department_branch || 'Unknown'

    useEffect(() => {
        loadJobs()
    }, [])

    const loadJobs = async () => {
        try {
            const response = await api.get('/admin/jobs')
            setJobs(response.data)
        } catch (error) {
            console.error('Failed to load jobs:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleViewDetails = (job: Job) => {
        setSelectedJob(job)
        setShowDetailsModal(true)
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-green-100 text-green-700'
            case 'draft': return 'bg-gray-100 text-gray-700'
            case 'closed': return 'bg-red-100 text-red-700'
            default: return 'bg-gray-100 text-gray-700'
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
                    <h1 className="text-2xl font-bold text-gray-900">Jobs & Internships</h1>
                    <p className="text-gray-500">View all job postings (read-only access)</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                    <Lock className="w-4 h-4" />
                    Read-Only Access
                </div>
            </div>

            {/* Info Banner */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-center gap-3">
                <Lock className="w-5 h-5 text-amber-600" />
                <p className="text-sm text-amber-700">
                    As a department admin, you can view all jobs but cannot create, edit, or delete them.
                    Contact the placement team for job-related changes.
                </p>
            </div>

            {/* Jobs Grid */}
            <div className="grid gap-4">
                {jobs.map((job) => (
                    <div key={job.id} className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(job.status)}`}>
                                        {job.status}
                                    </span>
                                </div>
                                <p className="text-gray-600 font-medium mb-3">{job.company}</p>

                                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                    {job.location && (
                                        <div className="flex items-center gap-1">
                                            <MapPin className="w-4 h-4" />
                                            {job.location}
                                        </div>
                                    )}
                                    {job.job_type && (
                                        <div className="flex items-center gap-1">
                                            <Briefcase className="w-4 h-4" />
                                            {job.job_type}
                                        </div>
                                    )}
                                    {job.salary_range && (
                                        <div className="flex items-center gap-1">
                                            <DollarSign className="w-4 h-4" />
                                            {job.salary_range}
                                        </div>
                                    )}
                                    {job.enrollment_deadline && (
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4" />
                                            Deadline: {new Date(job.enrollment_deadline).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>

                                {/* Eligible Branches */}
                                {job.eligible_branches && job.eligible_branches.length > 0 && (
                                    <div className="mt-3 flex items-center gap-2">
                                        <span className="text-xs text-gray-500">Eligible:</span>
                                        <div className="flex flex-wrap gap-1">
                                            {job.eligible_branches.map((b) => (
                                                <span
                                                    key={b}
                                                    className={`px-2 py-0.5 text-xs rounded-full ${b === branch
                                                        ? 'bg-emerald-100 text-emerald-700 font-medium'
                                                        : 'bg-gray-100 text-gray-600'
                                                        }`}
                                                >
                                                    {b}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleViewDetails(job)}
                                    className="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1"
                                >
                                    <FileText className="w-4 h-4" />
                                    View Details
                                </button>
                                <a
                                    href={`/department-admin/rankings?job=${job.id}`}
                                    className="px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1"
                                >
                                    <Eye className="w-4 h-4" />
                                    View Rankings
                                </a>
                            </div>
                        </div>
                    </div>
                ))}

                {jobs.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                        No jobs found
                    </div>
                )}
            </div>

            {/* Job Details Modal */}
            {showDetailsModal && selectedJob && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="p-6 border-b flex items-start justify-between sticky top-0 bg-white">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <h2 className="text-xl font-bold text-gray-900">{selectedJob.title}</h2>
                                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(selectedJob.status)}`}>
                                        {selectedJob.status}
                                    </span>
                                </div>
                                <p className="text-gray-600 font-medium">{selectedJob.company}</p>
                            </div>
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-6">
                            {/* Basic Info */}
                            <div className="grid grid-cols-2 gap-4">
                                {selectedJob.location && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <MapPin className="w-4 h-4 text-gray-400" />
                                        <span className="text-gray-600">{selectedJob.location}</span>
                                    </div>
                                )}
                                {selectedJob.job_type && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Briefcase className="w-4 h-4 text-gray-400" />
                                        <span className="text-gray-600">{selectedJob.job_type}</span>
                                    </div>
                                )}
                                {selectedJob.salary_range && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Banknote className="w-4 h-4 text-gray-400" />
                                        <span className="text-gray-600">{selectedJob.salary_range}</span>
                                    </div>
                                )}
                                {selectedJob.enrollment_deadline && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Clock className="w-4 h-4 text-gray-400" />
                                        <span className="text-gray-600">
                                            Deadline: {new Date(selectedJob.enrollment_deadline).toLocaleDateString()}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Eligibility Criteria */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    <GraduationCap className="w-5 h-5 text-emerald-600" />
                                    Eligibility Criteria
                                </h3>
                                <div className="grid gap-3 text-sm">
                                    {selectedJob.min_cgpa && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Minimum CGPA:</span>
                                            <span className="font-medium text-gray-900">{selectedJob.min_cgpa}</span>
                                        </div>
                                    )}
                                    {selectedJob.max_backlogs !== undefined && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Maximum Backlogs:</span>
                                            <span className="font-medium text-gray-900">{selectedJob.max_backlogs}</span>
                                        </div>
                                    )}
                                    {selectedJob.min_10th_percentage && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Minimum 10th %:</span>
                                            <span className="font-medium text-gray-900">{selectedJob.min_10th_percentage}%</span>
                                        </div>
                                    )}
                                    {selectedJob.min_12th_percentage && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Minimum 12th %:</span>
                                            <span className="font-medium text-gray-900">{selectedJob.min_12th_percentage}%</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Eligible Courses */}
                            {selectedJob.eligible_courses && selectedJob.eligible_courses.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Eligible Courses</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedJob.eligible_courses.map((course) => (
                                            <span key={course} className="px-3 py-1 text-sm bg-blue-50 text-blue-700 rounded-full">
                                                {course}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Eligible Branches */}
                            {selectedJob.eligible_branches && selectedJob.eligible_branches.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Eligible Branches</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedJob.eligible_branches.map((b) => (
                                            <span
                                                key={b}
                                                className={`px-3 py-1 text-sm rounded-full ${b === branch
                                                        ? 'bg-emerald-100 text-emerald-700 font-medium'
                                                        : 'bg-gray-100 text-gray-600'
                                                    }`}
                                            >
                                                {b}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Description */}
                            {selectedJob.description && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                                    <p className="text-gray-600 text-sm whitespace-pre-line">{selectedJob.description}</p>
                                </div>
                            )}

                            {/* Requirements */}
                            {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Requirements</h3>
                                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                                        {selectedJob.requirements.map((req, index) => (
                                            <li key={index}>{req}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Posted Date */}
                            <div className="text-xs text-gray-400 pt-4 border-t">
                                Posted on {new Date(selectedJob.created_at).toLocaleDateString()}
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                            >
                                Close
                            </button>
                            <a
                                href={`/department-admin/rankings?job=${selectedJob.id}`}
                                className="px-4 py-2 text-sm bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-2"
                            >
                                <Eye className="w-4 h-4" />
                                View Rankings
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

