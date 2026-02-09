'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import api from '@/lib/api'
import { UserCheck, Filter, ChevronDown, Trophy } from 'lucide-react'

interface Job {
    id: string
    title: string
    company: string
}

interface Candidate {
    id: string
    student_name: string
    registration_number: string
    branch: string
    cgpa: number
    status: string
    total_score: number
    rank: number
    selected_at: string
}

export default function DeptAdminSelections() {
    const { user } = useAuthStore()
    const [jobs, setJobs] = useState<Job[]>([])
    const [selectedJob, setSelectedJob] = useState<string>('')
    const [candidates, setCandidates] = useState<Candidate[]>([])
    const [loading, setLoading] = useState(false)

    const branch = user?.department_branch || 'Unknown'

    useEffect(() => {
        loadJobs()
    }, [])

    useEffect(() => {
        if (selectedJob) {
            loadCandidates()
        }
    }, [selectedJob])

    const loadJobs = async () => {
        try {
            const response = await api.get('/admin/jobs')
            setJobs(response.data)
        } catch (error) {
            console.error('Failed to load jobs:', error)
        }
    }

    const loadCandidates = async () => {
        setLoading(true)
        try {
            const response = await api.get(`/admin/jobs/${selectedJob}/rankings`)
            // Filter to show only selected and branch students
            const selected = response.data.rankings.filter(
                (c: Candidate) => c.status === 'selected' && c.branch === branch
            )
            setCandidates(selected)
        } catch (error) {
            console.error('Failed to load candidates:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Selections</h1>
                    <p className="text-gray-500">
                        View selected candidates from <span className="font-medium text-emerald-600">{branch}</span> branch
                    </p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                    <Filter className="w-4 h-4" />
                    {branch} Only
                </div>
            </div>

            {/* Job Selector */}
            <div className="bg-white rounded-xl p-4 mb-6 border border-gray-100 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Job</label>
                <div className="relative">
                    <select
                        value={selectedJob}
                        onChange={(e) => setSelectedJob(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg appearance-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    >
                        <option value="">Choose a job posting...</option>
                        {jobs.map((job) => (
                            <option key={job.id} value={job.id}>
                                {job.title} - {job.company}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
            </div>

            {/* Candidates Table */}
            {selectedJob && (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Trophy className="w-5 h-5 text-amber-500" />
                            <span className="font-medium text-gray-900">
                                Selected from {branch}
                            </span>
                        </div>
                        <span className="text-sm text-gray-500">{candidates.length} candidates</span>
                    </div>

                    {loading ? (
                        <div className="p-8 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                        </div>
                    ) : candidates.length > 0 ? (
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reg No</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CGPA</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Selected On</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {candidates.map((candidate) => (
                                    <tr key={candidate.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 font-medium flex items-center justify-center text-sm">
                                                #{candidate.rank}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-gray-900">{candidate.student_name}</td>
                                        <td className="px-6 py-4 text-gray-600">{candidate.registration_number}</td>
                                        <td className="px-6 py-4 text-gray-600">{candidate.cgpa?.toFixed(2)}</td>
                                        <td className="px-6 py-4">
                                            <span className="text-emerald-600 font-medium">{candidate.total_score?.toFixed(1)}</span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500 text-sm">
                                            {candidate.selected_at ? new Date(candidate.selected_at).toLocaleDateString() : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="p-8 text-center text-gray-500">
                            No selected candidates from {branch} branch
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
