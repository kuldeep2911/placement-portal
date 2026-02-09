'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Briefcase, Plus, Eye, Play, Users, Calendar, Trash2, X, MapPin, DollarSign, GraduationCap, Info } from 'lucide-react'
import { adminApi } from '@/lib/api'

export default function JobsPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [selectedJob, setSelectedJob] = useState<any | null>(null)

    useEffect(() => {
        loadJobs()
    }, [])

    const loadJobs = async () => {
        try {
            const res = await adminApi.listJobs()
            setJobs(res.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handlePublish = async (id: string) => {
        await adminApi.publishJob(id)
        loadJobs()
    }

    const handleDelete = async (id: string) => {
        setDeleting(true)
        try {
            await adminApi.deleteJob(id)
            setDeleteConfirm(null)
            loadJobs()
        } catch (err) {
            console.error('Failed to delete job:', err)
            alert('Failed to delete job. Please try again.')
        } finally {
            setDeleting(false)
        }
    }

    const statusColors: Record<string, string> = {
        draft: 'bg-gray-100 text-gray-600',
        active: 'bg-green-100 text-green-700',
        closed: 'bg-red-100 text-red-700',
        paused: 'bg-yellow-100 text-yellow-700',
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
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Jobs & Internships</h1>
                    <p className="text-gray-500">Manage placement opportunities</p>
                </div>
                <Link href="/admin/jobs/new" className="btn-primary flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Create New Posting
                </Link>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Job Posting?</h3>
                        <p className="text-gray-600 mb-4">
                            This will permanently delete this job and all its applications. This action cannot be undone.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                className="btn-secondary"
                                disabled={deleting}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirm)}
                                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                                disabled={deleting}
                            >
                                {deleting ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        Delete Job
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Job Details Modal */}
            {selectedJob && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-900">Job Details</h2>
                            <button onClick={() => setSelectedJob(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            {/* Header Info */}
                            <div className="flex items-start gap-4">
                                <div className="w-16 h-16 rounded-xl bg-primary-50 flex items-center justify-center">
                                    <Briefcase className="w-8 h-8 text-primary-600" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-2xl font-bold text-gray-900">{selectedJob.title}</h3>
                                    <p className="text-lg text-gray-600">{selectedJob.company}</p>
                                    <div className="flex items-center gap-3 mt-2">
                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[selectedJob.status]}`}>
                                            {selectedJob.status}
                                        </span>
                                        <span className="text-gray-500">{selectedJob.type === 'internship' ? 'Internship' : 'Full Time'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Basic Details Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                                        <MapPin className="w-4 h-4" />
                                        <span className="text-sm">Location</span>
                                    </div>
                                    <p className="font-medium">{selectedJob.location || 'Not specified'}</p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                                        <Calendar className="w-4 h-4" />
                                        <span className="text-sm">Deadline</span>
                                    </div>
                                    <p className="font-medium">
                                        {selectedJob.enrollment_deadline
                                            ? new Date(selectedJob.enrollment_deadline).toLocaleDateString()
                                            : 'No deadline'}
                                    </p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                                        <Users className="w-4 h-4" />
                                        <span className="text-sm">Applications</span>
                                    </div>
                                    <p className="font-medium">{selectedJob.total_enrolled || 0} applied</p>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                                        <DollarSign className="w-4 h-4" />
                                        <span className="text-sm">{selectedJob.type === 'internship' ? 'Stipend' : 'Salary'}</span>
                                    </div>
                                    <p className="font-medium">
                                        {selectedJob.stipend
                                            ? `₹${selectedJob.stipend.toLocaleString()}/month`
                                            : selectedJob.salary_min
                                                ? `₹${selectedJob.salary_min.toLocaleString()} - ₹${selectedJob.salary_max?.toLocaleString() || 'N/A'}`
                                                : 'Not specified'}
                                    </p>
                                </div>
                            </div>

                            {/* Description */}
                            {selectedJob.description && (
                                <div>
                                    <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
                                    <p className="text-gray-600 whitespace-pre-wrap">{selectedJob.description}</p>
                                </div>
                            )}

                            {/* Eligibility Criteria */}
                            <div>
                                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    <GraduationCap className="w-5 h-5" />
                                    Eligibility Criteria
                                </h4>
                                <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div>
                                            <span className="text-sm text-gray-500">Min CGPA</span>
                                            <p className="font-medium text-gray-900">{selectedJob.min_cgpa || 'None'}</p>
                                        </div>
                                        <div>
                                            <span className="text-sm text-gray-500">Max Backlogs</span>
                                            <p className="font-medium text-gray-900">{selectedJob.max_backlogs ?? 'None'}</p>
                                        </div>
                                        <div>
                                            <span className="text-sm text-gray-500">Eligible Batch</span>
                                            <p className="font-medium text-gray-900">
                                                {selectedJob.eligible_batch || 'All batches'}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-sm text-gray-500">Shortlisted</span>
                                            <p className="font-medium text-gray-900">{selectedJob.total_shortlisted || 0}</p>
                                        </div>
                                    </div>
                                    {selectedJob.eligible_branches && selectedJob.eligible_branches.length > 0 && (
                                        <div>
                                            <span className="text-sm text-gray-500">Eligible Branches</span>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {selectedJob.eligible_branches.map((branch: string, i: number) => (
                                                    <span key={i} className="px-2 py-1 bg-white text-blue-700 rounded text-sm font-medium">
                                                        {branch}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Required Skills */}
                            {selectedJob.required_skills && selectedJob.required_skills.length > 0 && (
                                <div>
                                    <h4 className="font-semibold text-gray-900 mb-2">Required Skills</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedJob.required_skills.map((skill: any, i: number) => (
                                            <span key={i} className="px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm font-medium">
                                                {skill.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3 pt-4 border-t">
                                <Link
                                    href={`/admin/rankings?job=${selectedJob.id}`}
                                    className="btn-primary flex items-center gap-2"
                                >
                                    <Eye className="w-4 h-4" />
                                    View Rankings
                                </Link>
                                {selectedJob.status === 'draft' && (
                                    <button
                                        onClick={() => { handlePublish(selectedJob.id); setSelectedJob(null); }}
                                        className="btn-outline flex items-center gap-2"
                                    >
                                        <Play className="w-4 h-4" />
                                        Publish Job
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Jobs Grid */}
            <div className="grid gap-4">
                {jobs.map((job) => (
                    <div key={job.id} className="card p-6 card-hover">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center">
                                    <Briefcase className="w-6 h-6 text-primary-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900 text-lg">{job.title}</h3>
                                    <p className="text-gray-500">{job.company}</p>
                                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <Users className="w-4 h-4" />
                                            {job.total_enrolled || 0} applied
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4" />
                                            {job.enrollment_deadline ? new Date(job.enrollment_deadline).toLocaleDateString() : 'No deadline'}
                                        </span>
                                        <span>{job.type === 'internship' ? 'Internship' : 'Full Time'} • {job.location}</span>
                                        {job.eligible_batch && (
                                            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                                                Batch {job.eligible_batch}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[job.status]}`}>
                                    {job.status}
                                </span>

                                {job.status === 'draft' && (
                                    <button
                                        onClick={() => handlePublish(job.id)}
                                        className="btn-primary flex items-center gap-2"
                                    >
                                        <Play className="w-4 h-4" />
                                        Publish
                                    </button>
                                )}

                                <button
                                    onClick={() => setSelectedJob(job)}
                                    className="btn-outline flex items-center gap-2"
                                >
                                    <Info className="w-4 h-4" />
                                    View Details
                                </button>

                                <Link
                                    href={`/admin/rankings?job=${job.id}`}
                                    className="btn-outline flex items-center gap-2"
                                >
                                    <Eye className="w-4 h-4" />
                                    Rankings
                                </Link>

                                <button
                                    onClick={() => setDeleteConfirm(job.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete Job"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Skills */}
                        {job.required_skills && job.required_skills.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {job.required_skills.slice(0, 5).map((skill: any, i: number) => (
                                    <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-sm">
                                        {skill.name}
                                    </span>
                                ))}
                                {job.required_skills.length > 5 && (
                                    <span className="px-2 py-1 text-gray-400 text-sm">
                                        +{job.required_skills.length - 5} more
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                ))}

                {jobs.length === 0 && (
                    <div className="card p-12 text-center">
                        <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No Job Postings Yet</h3>
                        <p className="text-gray-500 mb-4">Create your first job posting to get started</p>
                        <Link href="/admin/jobs/new" className="btn-primary inline-flex">
                            <Plus className="w-4 h-4 mr-2" />
                            Create Job
                        </Link>
                    </div>
                )}
            </div>
        </div>
    )
}
