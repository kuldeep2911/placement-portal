'use client'
import { useState, useEffect, useRef } from 'react'
import { adminApi } from '@/lib/api'
import { Users, CheckCircle, Download, Search, Upload, UserCheck, UserX, X, Briefcase, FileSpreadsheet, ChevronDown, ChevronRight, Filter } from 'lucide-react'

// Available export columns with hierarchical structure
const EXPORT_COLUMNS = {
    'Basic Info': [
        { key: 'registration_number', label: 'Registration Number' },
        { key: 'name', label: 'Name' },
    ],
    'Contact': [
        { key: 'email', label: 'College Email' },
        { key: 'phone', label: 'Phone Number' },
        { key: 'personal_email', label: 'Personal Email' },
    ],
    'Academic': [
        { key: 'course', label: 'Course' },
        { key: 'branch', label: 'Branch' },
        { key: 'year', label: 'Current Year' },
        { key: 'batch', label: 'Batch' },
        { key: 'cgpa', label: 'CGPA' },
        { key: 'cgpa_percentage', label: 'CGPA (%)' },
        { key: 'active_backlogs', label: 'Active Backlogs' },
    ],
    'Personal': [
        { key: 'gender', label: 'Gender' },
        { key: 'date_of_birth', label: 'Date of Birth' },
    ],
    '10th Education': [
        { key: '10th_percentage', label: '10th Percentage' },
        { key: '10th_board', label: '10th Board' },
        { key: '10th_year', label: '10th Passing Year' },
        { key: '10th_school', label: '10th School Name' },
    ],
    '12th Education': [
        { key: '12th_percentage', label: '12th Percentage' },
        { key: '12th_board', label: '12th Board' },
        { key: '12th_year', label: '12th Passing Year' },
        { key: '12th_school', label: '12th School Name' },
        { key: '12th_stream', label: '12th Stream' },
    ],
    'Skills': [
        { key: 'skills_list', label: 'Skills (comma-separated)' },
        { key: 'skills_count', label: 'Total Skills Count' },
    ],
    'Projects': [
        { key: 'projects_count', label: 'Total Projects' },
        { key: 'projects_titles', label: 'Project Titles (comma-separated)' },
        { key: 'projects_tech_stacks', label: 'Project Tech Stacks' },
    ],
    'Internships': [
        { key: 'internships_count', label: 'Total Internships' },
        { key: 'internships_companies', label: 'Internship Companies' },
        { key: 'internships_roles', label: 'Internship Roles' },
        { key: 'internships_duration', label: 'Total Experience (months)' },
    ],
    'Certifications': [
        { key: 'certifications_count', label: 'Total Certifications' },
        { key: 'certifications_list', label: 'Certification Names' },
    ],
    'Awards & Competitions': [
        { key: 'awards_count', label: 'Total Awards' },
        { key: 'awards_list', label: 'Award Titles' },
        { key: 'competitions_count', label: 'Total Competitions' },
        { key: 'competitions_list', label: 'Competition Names' },
    ],
    'Languages': [
        { key: 'languages_list', label: 'Languages Known' },
    ],
    'Application': [
        { key: 'status', label: 'Application Status' },
        { key: 'is_shortlisted', label: 'Is Shortlisted?' },
        { key: 'is_selected', label: 'Is Selected?' },
        { key: 'rank', label: 'Rank' },
        { key: 'total_score', label: 'Total Score' },
        { key: 'shortlisted_at', label: 'Shortlisted Date' },
        { key: 'selected_at', label: 'Selected Date' },
    ],
}

export default function SelectionsPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [selectedJob, setSelectedJob] = useState<string>('')
    const [candidates, setCandidates] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [showUploadModal, setShowUploadModal] = useState(false)
    const [showExportModal, setShowExportModal] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [uploadResult, setUploadResult] = useState<any>(null)
    // Use ordered array instead of Set for column ordering
    const [exportColumns, setExportColumns] = useState<string[]>(['registration_number', 'name', 'email', 'phone', 'branch', 'cgpa', 'status'])
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)
    const [exportStatusFilter, setExportStatusFilter] = useState<Set<string>>(new Set(['shortlisted', 'selected', 'rejected']))
    const [uploadStatus, setUploadStatus] = useState<string>('selected')
    const [rejectOthers, setRejectOthers] = useState<boolean>(false)
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const fileInputRef = useRef<HTMLInputElement>(null)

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
            const res = await adminApi.listJobs()
            setJobs(res.data)
            if (res.data.length > 0) {
                setSelectedJob(res.data[0].id)
            }
        } catch (err) {
            console.error('Failed to load jobs', err)
        }
    }

    const loadCandidates = async () => {
        setLoading(true)
        try {
            const res = await adminApi.getRankings(selectedJob)
            // Filter out 'enrolled' students, keep only those who passed the first gate (Shortlisted) or beyond
            const filteredCandidates = res.data.rankings.filter(
                (c: any) => c.status === 'shortlisted' || c.status === 'selected' || c.status === 'rejected'
            )
            setCandidates(filteredCandidates)
            setSelectedIds(new Set())
        } catch (err) {
            console.error('Failed to load candidates', err)
        } finally {
            setLoading(false)
        }
    }

    const handleExport = async () => {
        if (exportColumns.length === 0) {
            alert('Please select at least one column to export')
            return
        }
        if (exportStatusFilter.size === 0) {
            alert('Please select at least one status to export')
            return
        }
        setExporting(true)
        try {
            const res = await adminApi.exportShortlist(
                selectedJob,
                exportColumns, // Already an array in the correct order
                'xlsx',
                Array.from(exportStatusFilter)
            )
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = `selections_${selectedJob}.xlsx`
            a.click()
            URL.revokeObjectURL(url)
            setShowExportModal(false)
        } catch (err) {
            console.error('Failed to export', err)
        } finally {
            setExporting(false)
        }
    }

    const toggleExportStatus = (status: string) => {
        const newSet = new Set(exportStatusFilter)
        if (newSet.has(status)) {
            newSet.delete(status)
        } else {
            newSet.add(status)
        }
        setExportStatusFilter(newSet)
    }

    const selectAllStatuses = () => {
        setExportStatusFilter(new Set(['shortlisted', 'selected', 'rejected']))
    }

    const clearAllStatuses = () => {
        setExportStatusFilter(new Set())
    }

    const handleSelect = async () => {
        if (selectedIds.size === 0) return
        try {
            await adminApi.select(selectedJob, Array.from(selectedIds))
            loadCandidates()
        } catch (err) {
            console.error('Failed to select', err)
        }
    }

    const handleReject = async () => {
        if (selectedIds.size === 0) return
        try {
            await adminApi.reject(selectedJob, Array.from(selectedIds))
            loadCandidates()
        } catch (err) {
            console.error('Failed to reject', err)
        }
    }

    const handleRevertToShortlisted = async () => {
        if (selectedIds.size === 0) return
        try {
            await adminApi.revertToShortlisted(selectedJob, Array.from(selectedIds))
            loadCandidates()
            setSelectedIds(new Set())
        } catch (err) {
            console.error('Failed to revert to shortlisted', err)
        }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        setUploadResult(null)
        try {
            const res = await adminApi.selectByUpload(selectedJob, file, uploadStatus, rejectOthers)
            setUploadResult(res.data)
            loadCandidates()
        } catch (err: any) {
            setUploadResult({ error: err.response?.data?.detail || 'Upload failed' })
        } finally {
            setUploading(false)
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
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

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredCandidates.length) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(filteredCandidates.map(c => c.id)))
        }
    }

    // Export handlers - now using ordered array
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
            // Remove all columns from this category
            setExportColumns(exportColumns.filter(key => !columnKeys.includes(key)))
        } else {
            // Add any missing columns from this category (at the end)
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

    // Get column label by key
    const getColumnLabel = (key: string): string => {
        for (const columns of Object.values(EXPORT_COLUMNS)) {
            const col = columns.find(c => c.key === key)
            if (col) return col.label
        }
        return key
    }

    const filteredCandidates = candidates.filter(
        (c) => {
            const matchesSearch = c.student_name?.toLowerCase().includes(search.toLowerCase()) ||
                c.registration_number?.toLowerCase().includes(search.toLowerCase())

            if (statusFilter === 'all') return matchesSearch
            if (statusFilter === 'shortlisted') return matchesSearch && c.status === 'shortlisted'
            if (statusFilter === 'selected') return matchesSearch && c.status === 'selected'
            if (statusFilter === 'rejected') return matchesSearch && c.status === 'rejected'

            return matchesSearch
        }
    )

    const shortlistedCount = candidates.filter(c => c.status === 'shortlisted').length
    const selectedCount = candidates.filter(c => c.status === 'selected').length
    const rejectedCount = candidates.filter(c => c.status === 'rejected').length

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <UserCheck className="w-7 h-7 text-blue-600" />
                        Final Selections
                    </h1>
                    <p className="text-gray-500">Manage final selection and rejection of shortlisted candidates</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <Upload className="w-4 h-4" />
                        Upload Selection
                    </button>
                    <button
                        onClick={() => setShowExportModal(true)}
                        disabled={candidates.length === 0}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                </div>
            </div>

            {/* Job Selection and Actions */}
            <div className="card p-4">
                <div className="flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-gray-400" />
                        <select
                            value={selectedJob}
                            onChange={(e) => setSelectedJob(e.target.value)}
                            className="input min-w-[300px]"
                        >
                            {jobs.map((job) => (
                                <option key={job.id} value={job.id}>
                                    {job.title} at {job.company} ({job.status})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by name or registration number..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="input pl-10 w-full max-w-md"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Filter className="w-5 h-5 text-gray-400" />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="input"
                        >
                            <option value="all">All Status</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="selected">Selected</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    {selectedIds.size > 0 && (
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={handleSelect}
                                className="btn-primary flex items-center gap-2 bg-green-600 hover:bg-green-700"
                            >
                                <UserCheck className="w-4 h-4" />
                                Mark Selected ({selectedIds.size})
                            </button>
                            <button
                                onClick={handleReject}
                                className="btn-primary flex items-center gap-2 bg-red-600 hover:bg-red-700"
                            >
                                <UserX className="w-4 h-4" />
                                Mark Rejected ({selectedIds.size})
                            </button>
                            <button
                                onClick={handleRevertToShortlisted}
                                className="btn-secondary flex items-center gap-2 border-amber-500 text-amber-700 hover:bg-amber-50"
                                title="Revert selected/rejected back to shortlisted"
                            >
                                <CheckCircle className="w-4 h-4" />
                                Revert to Shortlisted ({selectedIds.size})
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="card p-4 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-100">
                        <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{candidates.length}</p>
                        <p className="text-sm text-gray-500">Total (Shortlisted+)</p>
                    </div>
                </div>
                <div className="card p-4 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-yellow-100">
                        <CheckCircle className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{shortlistedCount}</p>
                        <p className="text-sm text-gray-500">Pending</p>
                    </div>
                </div>
                <div className="card p-4 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-green-100">
                        <UserCheck className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{selectedCount}</p>
                        <p className="text-sm text-gray-500">Selected</p>
                    </div>
                </div>
                <div className="card p-4 flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-red-100">
                        <UserX className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-gray-900">{rejectedCount}</p>
                        <p className="text-sm text-gray-500">Rejected</p>
                    </div>
                </div>
            </div>

            {/* Candidates Table */}
            <div className="card overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-gray-500">Loading candidates...</div>
                ) : filteredCandidates.length === 0 ? (
                    <div className="p-8 text-center">
                        <UserCheck className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No Candidates Found</h3>
                        <p className="text-gray-500 mt-1">
                            {candidates.length === 0
                                ? "No candidates have been shortlisted yet."
                                : "Try adjusting your search or filters."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.size === filteredCandidates.length && filteredCandidates.length > 0}
                                            onChange={toggleSelectAll}
                                            className="rounded border-gray-300"
                                        />
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Candidate</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course / Branch</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CGPA</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredCandidates.map((candidate: any) => (
                                    <tr key={candidate.id} className={`hover:bg-gray-50 ${selectedIds.has(candidate.id) ? 'bg-blue-50' : ''}`}>
                                        <td className="px-6 py-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(candidate.id)}
                                                onChange={() => toggleSelect(candidate.id)}
                                                className="rounded border-gray-300"
                                            />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="font-medium text-gray-900">{candidate.student_name}</p>
                                                <p className="text-sm text-gray-500">{candidate.registration_number}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="text-gray-900">{candidate.course || 'N/A'}</p>
                                                <p className="text-sm text-gray-500">{candidate.branch}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`font-semibold ${candidate.cgpa >= 8 ? 'text-green-600' :
                                                candidate.cgpa >= 6 ? 'text-yellow-600' : 'text-red-600'
                                                }`}>
                                                {candidate.cgpa?.toFixed(2) || 'N/A'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="text-sm text-gray-900">{candidate.email || 'N/A'}</p>
                                                <p className="text-sm text-gray-500">{candidate.phone || 'N/A'}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs font-medium rounded-full
                                                ${candidate.status === 'selected' ? 'bg-green-100 text-green-700' :
                                                    candidate.status === 'shortlisted' ? 'bg-yellow-100 text-yellow-700' :
                                                        candidate.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                                            'bg-gray-100 text-gray-700'}`}>
                                                {candidate.status.charAt(0).toUpperCase() + candidate.status.slice(1)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Export Modal with Expandable Categories */}
            {showExportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[85vh] flex flex-col">
                        <div className="p-6 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    Export Selections
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">Select columns to include</p>
                            </div>
                            <button onClick={() => setShowExportModal(false)}>
                                <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto flex-1">
                            {/* Status Filter */}
                            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-sm font-semibold text-gray-700">Export which statuses?</h3>
                                    <div className="flex gap-2 text-xs">
                                        <button onClick={selectAllStatuses} className="text-indigo-600 hover:text-indigo-800">Select All</button>
                                        <span className="text-gray-300">|</span>
                                        <button onClick={clearAllStatuses} className="text-indigo-600 hover:text-indigo-800">Clear All</button>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    {[
                                        { key: 'shortlisted', label: 'Shortlisted', color: 'yellow' },
                                        { key: 'selected', label: 'Selected', color: 'green' },
                                        { key: 'rejected', label: 'Rejected', color: 'red' }
                                    ].map(status => (
                                        <label
                                            key={status.key}
                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all border
                                                ${exportStatusFilter.has(status.key)
                                                    ? status.color === 'yellow' ? 'bg-yellow-100 border-yellow-300 text-yellow-800'
                                                        : status.color === 'green' ? 'bg-green-100 border-green-300 text-green-800'
                                                            : 'bg-red-100 border-red-300 text-red-800'
                                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={exportStatusFilter.has(status.key)}
                                                onChange={() => toggleExportStatus(status.key)}
                                                className="rounded border-gray-300"
                                            />
                                            {status.label}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Selected Columns - Ordered List */}
                            <div className="mb-6">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                                        <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs">{exportColumns.length}</span>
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
                                                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-full text-sm group"
                                            >
                                                <span className="text-indigo-500 font-medium text-xs">{index + 1}.</span>
                                                <span className="text-indigo-800">{getColumnLabel(key)}</span>
                                                <button
                                                    onClick={() => removeExportColumn(key)}
                                                    className="text-indigo-400 hover:text-red-500 ml-1"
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
                                    <button onClick={selectAllColumns} className="text-xs text-indigo-600 hover:text-indigo-800">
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
                                                        className={`text-xs px-2 py-1 rounded ${allSelected ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-600'} hover:opacity-80`}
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
                                                                                ? 'bg-indigo-50 border border-indigo-200 text-indigo-800'
                                                                                : 'bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700'}`}
                                                                    >
                                                                        <span>{col.label}</span>
                                                                        {isSelected && (
                                                                            <span className="text-xs bg-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded-full">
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
                            <button onClick={() => setShowExportModal(false)} className="btn-secondary">
                                Cancel
                            </button>
                            <button
                                onClick={handleExport}
                                disabled={exporting || exportColumns.length === 0}
                                className="btn-primary flex items-center gap-2"
                            >
                                <Download className="w-4 h-4" />
                                {exporting ? 'Exporting...' : `Export ${exportColumns.length} Columns`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Upload Modal */}
            {showUploadModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold text-gray-900">Upload Selection Results</h2>
                            <button onClick={() => { setShowUploadModal(false); setUploadResult(null); }}>
                                <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                            </button>
                        </div>

                        <p className="text-gray-600 mb-4">
                            Upload Excel/CSV with <strong>Registration Number</strong> column.
                        </p>

                        <div className="space-y-4 mb-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Target Status</label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="status"
                                            value="selected"
                                            checked={uploadStatus === 'selected'}
                                            onChange={(e) => setUploadStatus(e.target.value)}
                                            className="text-indigo-600"
                                        />
                                        <span className="text-sm text-gray-700">Selected</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="status"
                                            value="rejected"
                                            checked={uploadStatus === 'rejected'}
                                            onChange={(e) => setUploadStatus(e.target.value)}
                                            className="text-indigo-600"
                                        />
                                        <span className="text-sm text-gray-700">Rejected</span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={rejectOthers}
                                        onChange={(e) => setRejectOthers(e.target.checked)}
                                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="text-sm text-gray-700">Mark others as Rejected</span>
                                </label>
                                <p className="text-xs text-gray-500 ml-6 mt-1">
                                    If checked, candidates in the list not in the file will be marked as rejected.
                                </p>
                            </div>
                        </div>

                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                            <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                onChange={handleFileUpload}
                                className="hidden"
                                id="upload-file"
                            />
                            <label htmlFor="upload-file" className="btn-primary cursor-pointer inline-block">
                                {uploading ? 'Uploading...' : 'Choose File'}
                            </label>
                            <p className="text-sm text-gray-500 mt-2">Excel (.xlsx, .xls) or CSV</p>
                        </div>

                        {uploadResult && (
                            <div className={`mt-4 p-4 rounded-lg ${uploadResult.error ? 'bg-red-50' : 'bg-green-50'}`}>
                                {uploadResult.error ? (
                                    <p className="text-red-700">{uploadResult.error}</p>
                                ) : (
                                    <div className="text-green-700">
                                        <p className="font-medium">Upload Successful!</p>
                                        <p>Updated: {uploadResult.updated_count}</p>
                                        <p>Rejected: {uploadResult.rejected_count}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="mt-6 flex justify-end">
                            <button onClick={() => { setShowUploadModal(false); setUploadResult(null); }} className="btn-secondary">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
