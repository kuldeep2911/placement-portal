'use client'
import { useState, useEffect } from 'react'
import { Zap, Search, Download, Filter, ChevronDown, Star, Award, Shield, ArrowUpRight } from 'lucide-react'
import { adminApi } from '@/lib/api'

interface Candidate {
    id: string
    rank: number
    student_name: string
    registration_number: string
    branch: string
    total_score: number
    skill_score: number
    trust_score: number
    status: string
    ai_recommendation: string
}

interface RankingData {
    total: number
    rankings: Candidate[]
}

export default function RankingsPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [selectedJob, setSelectedJob] = useState<string>('')
    const [data, setData] = useState<RankingData | null>(null)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(false)
    const [search, setSearch] = useState('')

    useEffect(() => {
        adminApi.listJobs().then((res) => {
            setJobs(res.data)
            if (res.data.length > 0) {
                setSelectedJob(res.data[0].id)
            }
        })
    }, [])

    useEffect(() => {
        if (selectedJob) {
            loadRankings()
        }
    }, [selectedJob])

    const loadRankings = async () => {
        setLoading(true)
        try {
            const res = await adminApi.getRankings(selectedJob)
            setData(res.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleShortlist = async () => {
        if (selectedIds.size === 0) return
        await adminApi.shortlist(selectedJob, Array.from(selectedIds))
        loadRankings()
        setSelectedIds(new Set())
    }

    const handleExport = async () => {
        const res = await adminApi.exportShortlist(selectedJob, [], 'csv')
        const url = URL.createObjectURL(res.data)
        const a = document.createElement('a')
        a.href = url
        a.download = 'rankings.csv'
        a.click()
    }

    const toggleSelect = (id: string) => {
        const newSet = new Set(selectedIds)
        if (newSet.has(id)) {
            newSet.delete(id)
        } else {
            newSet.add(id)
        }
        setSelectedIds(newSet)
    }

    const filteredCandidates = data?.rankings.filter(
        (c) =>
            c.student_name.toLowerCase().includes(search.toLowerCase()) ||
            c.registration_number.toLowerCase().includes(search.toLowerCase())
    ) || []

    const getRecommendationBadge = (rec: string) => {
        const styles: Record<string, string> = {
            highly_recommended: 'bg-green-100 text-green-700 border-green-200',
            recommended: 'bg-blue-100 text-blue-700 border-blue-200',
            neutral: 'bg-gray-100 text-gray-700 border-gray-200',
            not_recommended: 'bg-red-100 text-red-700 border-red-200',
        }
        const labels: Record<string, string> = {
            highly_recommended: '⭐ Highly Recommended',
            recommended: '✓ Recommended',
            neutral: 'Neutral',
            not_recommended: '✗ Not Recommended',
        }
        return (
            <span className={`px-2 py-1 rounded-full text-xs border ${styles[rec] || styles.neutral}`}>
                {labels[rec] || rec}
            </span>
        )
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Zap className="w-6 h-6 text-primary-500" />
                        AI Ranking Engine
                    </h1>
                    <p className="text-gray-500">Explainable JD-based candidate rankings</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                    <button
                        onClick={handleShortlist}
                        disabled={selectedIds.size === 0}
                        className="btn-primary flex items-center gap-2 disabled:opacity-50"
                    >
                        <Award className="w-4 h-4" />
                        Shortlist ({selectedIds.size})
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4 mb-6">
                <div className="relative">
                    <select
                        value={selectedJob}
                        onChange={(e) => setSelectedJob(e.target.value)}
                        className="input pr-10 appearance-none min-w-[300px]"
                    >
                        {jobs.map((job) => (
                            <option key={job.id} value={job.id}>
                                {job.title} at {job.company} ({job.status})
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>

                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search candidates..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input pl-10"
                    />
                </div>

                <button className="btn-outline flex items-center gap-2">
                    <Filter className="w-4 h-4" /> Filters
                </button>
            </div>

            {/* Rankings Table */}
            {loading ? (
                <div className="card p-12 text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
                    <p className="mt-4 text-gray-500">Calculating rankings...</p>
                </div>
            ) : (
                <div className="card overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="w-12 px-4 py-4">
                                    <input
                                        type="checkbox"
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedIds(new Set(filteredCandidates.map((c) => c.id)))
                                            } else {
                                                setSelectedIds(new Set())
                                            }
                                        }}
                                        checked={filteredCandidates.length > 0 && selectedIds.size === filteredCandidates.length}
                                        className="rounded border-gray-300"
                                    />
                                </th>
                                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Rank</th>
                                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Candidate</th>
                                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Branch</th>
                                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Total Score</th>
                                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Skill Match</th>
                                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Trust Score</th>
                                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">AI Recommendation</th>
                                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {filteredCandidates.map((candidate) => (
                                <tr key={candidate.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-4">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(candidate.id)}
                                            onChange={() => toggleSelect(candidate.id)}
                                            className="rounded border-gray-300"
                                        />
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                      ${candidate.rank <= 3 ? 'gradient-primary text-white' : 'bg-gray-100 text-gray-700'}`}>
                                            {candidate.rank}
                                        </div>
                                    </td>
                                    <td className="px-4 py-4">
                                        <p className="font-medium text-gray-900">{candidate.student_name}</p>
                                        <p className="text-sm text-gray-500">{candidate.registration_number}</p>
                                    </td>
                                    <td className="px-4 py-4 text-sm text-gray-600">{candidate.branch}</td>
                                    <td className="px-4 py-4 text-center">
                                        <div className="flex items-center justify-center">
                                            <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden mr-2">
                                                <div
                                                    className="h-full gradient-primary"
                                                    style={{ width: `${candidate.total_score}%` }}
                                                />
                                            </div>
                                            <span className="font-semibold text-gray-900">{candidate.total_score.toFixed(1)}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-center font-medium text-gray-700">
                                        {candidate.skill_score.toFixed(1)}
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <Shield className="w-4 h-4 text-primary-500" />
                                            <span className="font-medium">{candidate.trust_score.toFixed(1)}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4">
                                        {getRecommendationBadge(candidate.ai_recommendation)}
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium
                      ${candidate.status === 'shortlisted' ? 'bg-green-100 text-green-700' :
                                                candidate.status === 'enrolled' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                                            {candidate.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {filteredCandidates.length === 0 && (
                        <div className="p-12 text-center text-gray-500">
                            No candidates found. Select a job with enrollments.
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
