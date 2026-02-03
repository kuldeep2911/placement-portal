'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Briefcase, Plus, Eye, Play, Users, Calendar, Trash2 } from 'lucide-react'
import { adminApi } from '@/lib/api'

export default function JobsPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
    const [deleting, setDeleting] = useState(false)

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
                                        <span>{job.job_type} • {job.location}</span>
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

                                <Link
                                    href={`/admin/rankings?job=${job.id}`}
                                    className="btn-outline flex items-center gap-2"
                                >
                                    <Eye className="w-4 h-4" />
                                    View Rankings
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
