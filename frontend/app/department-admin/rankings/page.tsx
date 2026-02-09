'use client'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/lib/store'
import { Zap, Search, Download, Filter, ChevronDown, ChevronRight, Award, Shield, X } from 'lucide-react'
import { adminApi } from '@/lib/api'

// Export column definitions
const EXPORT_COLUMNS: Record<string, { key: string; label: string }[]> = {
    'Basic Info': [
        { key: 'registration_number', label: 'Registration Number' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
    ],
    'Academic': [
        { key: 'course', label: 'Course' },
        { key: 'branch', label: 'Branch' },
        { key: 'batch', label: 'Batch' },
        { key: 'cgpa', label: 'CGPA' },
        { key: 'cgpa_percentage', label: 'CGPA (%)' },
        { key: 'active_backlogs', label: 'Active Backlogs' },
    ],
    'Ranking': [
        { key: 'status', label: 'Status' },
        { key: 'rank', label: 'Rank' },
        { key: 'total_score', label: 'Total Score' },
        { key: 'skill_score', label: 'Skill Score' },
        { key: 'trust_score', label: 'Trust Score' },
        { key: 'ai_recommendation', label: 'AI Recommendation' },
    ],
}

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

export default function DeptAdminRankingsPage() {
    const { user } = useAuthStore()
    const branch = user?.department_branch || 'Unknown'

    const [jobs, setJobs] = useState<any[]>([])
    const [selectedJob, setSelectedJob] = useState<string>('')
    const [data, setData] = useState<RankingData | null>(null)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(false)
    const [search, setSearch] = useState('')

    // Export modal state
    const [showExportModal, setShowExportModal] = useState(false)
    const [exportColumns, setExportColumns] = useState<string[]>(['registration_number', 'name', 'branch', 'cgpa', 'total_score', 'skill_score', 'trust_score', 'ai_recommendation', 'status'])
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)

    useEffect(() => {
        adminApi.listJobs().then((res) => {
            const activeJobs = res.data.filter((j: any) => j.status === 'active')
            setJobs(activeJobs)
            if (activeJobs.length > 0) {
                setSelectedJob(activeJobs[0].id)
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
            // Filter by branch
            const branchFiltered = {
                ...res.data,
                rankings: res.data.rankings.filter((c: Candidate) => c.branch === branch),
                total: res.data.rankings.filter((c: Candidate) => c.branch === branch).length
            }
            setData(branchFiltered)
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
        if (exportColumns.length === 0) {
            alert('Please select at least one column to export')
            return
        }
        setExporting(true)
        try {
            const res = await adminApi.exportShortlist(selectedJob, exportColumns, 'xlsx')
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = `rankings_${branch}_${new Date().toISOString().slice(0, 10)}.xlsx`
            a.click()
            setShowExportModal(false)
        } catch (err) {
            console.error(err)
        } finally {
            setExporting(false)
        }
    }

    // Export column handlers
    const addExportColumn = (key: string) => {
        if (!exportColumns.includes(key)) {
            setExportColumns([...exportColumns, key])
        }
    }

    const removeExportColumn = (key: string) => {
        setExportColumns(exportColumns.filter(k => k !== key))
    }

    const toggleExportColumn = (key: string) => {
        if (exportColumns.includes(key)) {
            removeExportColumn(key)
        } else {
            addExportColumn(key)
        }
    }

    const toggleCategory = (category: string) => {
        const newSet = new Set(expandedCategories)
        if (newSet.has(category)) {
            newSet.delete(category)
        } else {
            newSet.add(category)
        }
        setExpandedCategories(newSet)
    }

    const toggleCategoryColumns = (category: string, columns: { key: string, label: string }[]) => {
        const columnKeys = columns.map(col => col.key)
        const allSelected = columnKeys.every(key => exportColumns.includes(key))

        if (allSelected) {
            setExportColumns(exportColumns.filter(key => !columnKeys.includes(key)))
        } else {
            const newColumns = [...exportColumns]
            columnKeys.forEach(key => {
                if (!newColumns.includes(key)) {
                    newColumns.push(key)
                }
            })
            setExportColumns(newColumns)
        }
    }

    const selectAllColumns = () => {
        const allKeys = Object.values(EXPORT_COLUMNS).flat().map(c => c.key)
        setExportColumns(allKeys)
    }

    const deselectAllColumns = () => {
        setExportColumns([])
    }

    const getColumnLabel = (key: string): string => {
        for (const columns of Object.values(EXPORT_COLUMNS)) {
            const col = columns.find(c => c.key === key)
            if (col) return col.label
        }
        return key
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
                        <Zap className="w-6 h-6 text-orange-500" />
                        AI Ranking Engine
                    </h1>
                    <p className="text-gray-500">Explainable JD-based candidate rankings</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                        <Filter className="w-4 h-4" />
                        {branch} Only
                    </div>
                    <button onClick={() => setShowExportModal(true)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                    <button
                        onClick={handleShortlist}
                        disabled={selectedIds.size === 0}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 flex items-center gap-2"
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
                        className="px-4 py-2.5 border border-gray-200 rounded-lg appearance-none pr-10 min-w-[300px] focus:ring-2 focus:ring-emerald-500"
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
                        className="w-full px-4 py-2.5 pl-10 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                </div>

                <button className="px-4 py-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-2">
                    <Filter className="w-4 h-4" /> Filters
                </button>
            </div>

            {/* Rankings Table */}
            {loading ? (
                <div className="bg-white rounded-xl border p-12 text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto"></div>
                    <p className="mt-4 text-gray-500">Calculating rankings...</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border overflow-hidden">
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
                                            ${candidate.rank <= 3 ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white' : 'bg-gray-100 text-gray-700'}`}>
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
                                                    className="h-full bg-gradient-to-r from-orange-500 to-amber-500"
                                                    style={{ width: `${candidate.total_score}%` }}
                                                />
                                            </div>
                                            <span className="font-semibold text-gray-900">{candidate.total_score?.toFixed(1)}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-4 text-center font-medium text-gray-700">
                                        {candidate.skill_score?.toFixed(1)}
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <Shield className="w-4 h-4 text-emerald-500" />
                                            <span className="font-medium">{candidate.trust_score?.toFixed(1)}</span>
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
                            No candidates from {branch} branch found. Select a job with enrollments.
                        </div>
                    )}
                </div>
            )}

            {/* Export Modal */}
            {showExportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
                        <div className="p-4 border-b flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-900">Export Rankings - {branch}</h3>
                            <button onClick={() => setShowExportModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto flex-1">
                            {/* Selected Columns */}
                            <div className="mb-6">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                                        <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-xs">{exportColumns.length}</span>
                                        Selected Columns (in export order)
                                    </h3>
                                    <button onClick={deselectAllColumns} className="text-xs text-red-600 hover:text-red-800">
                                        Clear All
                                    </button>
                                </div>
                                {exportColumns.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {exportColumns.map((key, index) => (
                                            <div
                                                key={key}
                                                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full text-sm group"
                                            >
                                                <span className="text-emerald-500 font-medium text-xs">{index + 1}.</span>
                                                <span className="text-emerald-800">{getColumnLabel(key)}</span>
                                                <button
                                                    onClick={() => removeExportColumn(key)}
                                                    className="text-emerald-400 hover:text-red-500 ml-1"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-400 italic">Click on columns below to add them in order</p>
                                )}
                            </div>

                            {/* Available Columns */}
                            <div className="border-t pt-4">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-sm font-semibold text-gray-800">Available Columns</h3>
                                    <button onClick={selectAllColumns} className="text-xs text-emerald-600 hover:text-emerald-800">
                                        Select All
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    {Object.entries(EXPORT_COLUMNS).map(([category, columns]) => {
                                        const isExpanded = expandedCategories.has(category)
                                        const selectedInCategory = columns.filter(col => exportColumns.includes(col.key)).length
                                        const allSelected = selectedInCategory === columns.length

                                        return (
                                            <div key={category} className="border rounded-lg overflow-hidden">
                                                <div
                                                    className="flex items-center justify-between p-3 bg-gray-50 cursor-pointer hover:bg-gray-100"
                                                    onClick={() => toggleCategory(category)}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
                                                        <span className="font-medium text-gray-700">{category}</span>
                                                        <span className="text-xs text-gray-500">({selectedInCategory}/{columns.length})</span>
                                                    </div>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); toggleCategoryColumns(category, columns); }}
                                                        className={`text-xs px-2 py-1 rounded ${allSelected ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'} hover:opacity-80`}
                                                    >
                                                        {allSelected ? 'Deselect All' : 'Add All'}
                                                    </button>
                                                </div>

                                                {isExpanded && (
                                                    <div className="p-3 border-t bg-white">
                                                        <div className="grid grid-cols-2 gap-2">
                                                            {columns.map(col => {
                                                                const isSelected = exportColumns.includes(col.key)
                                                                const orderIndex = exportColumns.indexOf(col.key)
                                                                return (
                                                                    <button
                                                                        key={col.key}
                                                                        onClick={() => toggleExportColumn(col.key)}
                                                                        className={`flex items-center justify-between gap-2 p-2 rounded transition-colors text-sm text-left
                                                                            ${isSelected
                                                                                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                                                                                : 'bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700'}`}
                                                                    >
                                                                        <span>{col.label}</span>
                                                                        {isSelected && (
                                                                            <span className="text-xs bg-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-full">
                                                                                #{orderIndex + 1}
                                                                            </span>
                                                                        )}
                                                                    </button>
                                                                )
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t flex justify-end gap-3 bg-gray-50">
                            <button onClick={() => setShowExportModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                                Cancel
                            </button>
                            <button
                                onClick={handleExport}
                                disabled={exporting || exportColumns.length === 0}
                                className="px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 flex items-center gap-2"
                            >
                                <Download className="w-4 h-4" />
                                {exporting ? 'Exporting...' : `Export ${exportColumns.length} Columns`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
