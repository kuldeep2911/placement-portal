'use client'
import { useState, useEffect } from 'react'
import { studentExplorerApi } from '@/lib/api'
import {
    Search, Users, Filter, X, ChevronLeft, ChevronRight,
    Sparkles, Eye, Briefcase, Award, Code, GraduationCap,
    Mail, Phone, MapPin, Github, Linkedin, ExternalLink,
    Download, FileSpreadsheet, ChevronDown
} from 'lucide-react'

// Available export columns with hierarchical structure (same as shortlists but without Application section)
const EXPORT_COLUMNS: Record<string, { key: string; label: string }[]> = {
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
}

interface Student {
    id: string
    registration_number: string
    name: string
    branch: string
    course: string
    year: number
    batch?: string
    cgpa: number | null
    email?: string
    phone?: string
    skills_count?: number
    projects_count?: number
    internships_count?: number
    relevance?: string
    final_score?: number
}

interface StudentProfile {
    id: string
    registration_number: string
    name: string
    email: string
    phone: string
    personal_email: string
    course: string
    branch: string
    year: number
    batch: string
    cgpa: number | null
    active_backlogs: number
    gender: string
    date_of_birth: string | null
    education_10th: Record<string, any>
    education_12th: Record<string, any>
    skills: Array<{ name: string; proficiency: string }>
    projects: Array<{ title: string; domain: string; tech_stack: string[] }>
    internships: Array<{ company: string; role: string; start_date: string }>
    certifications: Array<{ name: string; issuer: string }>
    awards: Array<{ title: string }>
    competitions: Array<{ name: string; rank: string }>
    languages: Array<{ name: string; proficiency: string }>
    resume_url: string | null
    github_url: string | null
    linkedin_url: string | null
    portfolio_url: string | null
}

interface SearchResult {
    filters_used: Record<string, any>
    total_count: number
    page: number
    page_size: number
    total_pages: number
    results: Student[]
}

export default function StudentExplorerPage() {
    const [query, setQuery] = useState('')
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState<SearchResult | null>(null)
    const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null)
    const [loadingProfile, setLoadingProfile] = useState(false)
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(20)
    const [stats, setStats] = useState<any>(null)

    // Selection state
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    // Export modal state
    const [showExportModal, setShowExportModal] = useState(false)
    const [exportColumns, setExportColumns] = useState<Set<string>>(new Set(['registration_number', 'name', 'email', 'phone', 'branch', 'cgpa']))
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)

    useEffect(() => {
        loadInitialData()
    }, [])

    const loadInitialData = async () => {
        try {
            // Load stats
            const statsRes = await studentExplorerApi.getStats()
            setStats(statsRes.data)

            // Load initial students
            setLoading(true)
            const res = await studentExplorerApi.listStudents(1, pageSize)
            setResults(res.data)
        } catch (err) {
            console.error('Failed to load data', err)
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        if (!query.trim()) {
            loadInitialData()
            return
        }

        setLoading(true)
        setPage(1)
        setSelectedIds(new Set()) // Clear selection on new search
        try {
            const res = await studentExplorerApi.search(query.trim(), 1, pageSize)
            setResults(res.data)
        } catch (err) {
            console.error('Search failed', err)
        } finally {
            setLoading(false)
        }
    }

    const handlePageChange = async (newPage: number) => {
        setPage(newPage)
        setLoading(true)
        try {
            if (query.trim()) {
                const res = await studentExplorerApi.search(query.trim(), newPage, pageSize)
                setResults(res.data)
            } else {
                const res = await studentExplorerApi.listStudents(newPage, pageSize)
                setResults(res.data)
            }
        } catch (err) {
            console.error('Page change failed', err)
        } finally {
            setLoading(false)
        }
    }

    // Handle page size change
    const handlePageSizeChange = async (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
        setLoading(true)
        try {
            if (query.trim()) {
                const res = await studentExplorerApi.search(query.trim(), 1, newSize)
                setResults(res.data)
            } else {
                const res = await studentExplorerApi.listStudents(1, newSize)
                setResults(res.data)
            }
        } catch (err) {
            console.error('Page size change failed', err)
        } finally {
            setLoading(false)
        }
    }

    const viewProfile = async (studentId: string) => {
        setLoadingProfile(true)
        try {
            const res = await studentExplorerApi.getStudentProfile(studentId)
            setSelectedStudent(res.data)
        } catch (err) {
            console.error('Failed to load profile', err)
        } finally {
            setLoadingProfile(false)
        }
    }

    // Selection handlers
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
        if (!results) return
        if (selectedIds.size === results.results.length) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(results.results.map(s => s.id)))
        }
    }

    // Export handlers
    const toggleExportColumn = (key: string) => {
        const newSet = new Set(exportColumns)
        if (newSet.has(key)) {
            newSet.delete(key)
        } else {
            newSet.add(key)
        }
        setExportColumns(newSet)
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

    const toggleCategoryColumns = (category: string, columns: { key: string; label: string }[]) => {
        const newSet = new Set(exportColumns)
        const allSelected = columns.every(col => newSet.has(col.key))

        if (allSelected) {
            columns.forEach(col => newSet.delete(col.key))
        } else {
            columns.forEach(col => newSet.add(col.key))
        }
        setExportColumns(newSet)
    }

    const selectAllColumns = () => {
        const allKeys = Object.values(EXPORT_COLUMNS).flat().map(c => c.key)
        setExportColumns(new Set(allKeys))
    }

    const deselectAllColumns = () => {
        setExportColumns(new Set())
    }

    const handleExport = async () => {
        if (selectedIds.size === 0) {
            alert('Please select at least one student to export')
            return
        }
        if (exportColumns.size === 0) {
            alert('Please select at least one column to export')
            return
        }

        setExporting(true)
        try {
            const res = await studentExplorerApi.exportStudents(
                Array.from(selectedIds),
                Array.from(exportColumns),
                'csv'
            )
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = `students_export_${new Date().toISOString().slice(0, 10)}.csv`
            a.click()
            URL.revokeObjectURL(url)
            setShowExportModal(false)
        } catch (err) {
            console.error('Failed to export', err)
            alert('Export failed. Please try again.')
        } finally {
            setExporting(false)
        }
    }

    const FilterBadge = ({ label, value }: { label: string; value: any }) => (
        <div className="flex items-center gap-1 px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
            <span className="font-medium">{label}:</span>
            <span>{Array.isArray(value) ? value.join(', ') : String(value)}</span>
        </div>
    )

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Sparkles className="w-7 h-7 text-indigo-600" />
                        Student Explorer
                    </h1>
                    <p className="text-gray-500">Search students using natural language powered by AI</p>
                </div>
                <div className="flex items-center gap-4">
                    {stats && (
                        <span className="flex items-center gap-1 text-sm text-gray-600">
                            <Users className="w-4 h-4" />
                            {stats.total_students} students
                        </span>
                    )}
                    <button
                        onClick={() => setShowExportModal(true)}
                        disabled={selectedIds.size === 0}
                        className={`btn-secondary flex items-center gap-2 ${selectedIds.size === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <Download className="w-4 h-4" />
                        Export ({selectedIds.size})
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="card p-4">
                <div className="flex gap-3">
                    <div className="flex-1 relative">
                        <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-500" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Try: 'final year cse students with python and cgpa above 8' or 'students with 12th above 80%'"
                            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary px-6 py-3 flex items-center gap-2"
                    >
                        <Search className="w-5 h-5" />
                        {loading ? 'Searching...' : 'Search'}
                    </button>
                </div>

                {/* Example queries */}
                <div className="mt-3 flex flex-wrap gap-2">
                    <span className="text-sm text-gray-500">Try:</span>
                    {[
                        'final year cse students with python',
                        'students with cgpa above 8 and 12th above 80%',
                        'mtech students with cgpa above 9',
                        'students with aws or cloud projects'
                    ].map((example) => (
                        <button
                            key={example}
                            type="button"
                            onClick={() => { setQuery(example); }}
                            className="text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                            "{example}"
                        </button>
                    ))}
                </div>
            </form>

            {/* Filters Used Panel */}
            {results && Object.keys(results.filters_used || {}).length > 0 && (
                <div className="card p-4 bg-gray-50">
                    <div className="flex items-center gap-2 mb-2">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">AI-Inferred Filters:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(results.filters_used).map(([key, value]) => (
                            <FilterBadge key={key} label={key} value={value} />
                        ))}
                    </div>
                </div>
            )}

            {/* Selection Info Bar */}
            {selectedIds.size > 0 && (
                <div className="card p-3 bg-indigo-50 border-indigo-200 flex items-center justify-between">
                    <span className="text-indigo-700 font-medium">
                        {selectedIds.size} student{selectedIds.size > 1 ? 's' : ''} selected
                    </span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setSelectedIds(new Set())}
                            className="text-sm text-indigo-600 hover:text-indigo-800"
                        >
                            Clear Selection
                        </button>
                        <button
                            onClick={() => setShowExportModal(true)}
                            className="btn-primary py-1 px-3 text-sm flex items-center gap-1"
                        >
                            <Download className="w-4 h-4" />
                            Export Selected
                        </button>
                    </div>
                </div>
            )}

            {/* Results */}
            <div className="card overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center">
                        <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                        <p className="text-gray-500">Searching students...</p>
                    </div>
                ) : results && results.results.length > 0 ? (
                    <>
                        <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
                            <span className="text-sm text-gray-600">
                                Showing {((results.page || 1) - 1) * (results.page_size || 20) + 1} - {Math.min((results.page || 1) * (results.page_size || 20), results.total_count || 0)} of {results.total_count || 0} students
                            </span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left">
                                            <input
                                                type="checkbox"
                                                checked={results.results.length > 0 && selectedIds.size === results.results.length}
                                                onChange={toggleSelectAll}
                                                className="rounded border-gray-300"
                                            />
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course / Branch</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Year</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CGPA</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Relevance</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profile</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {results.results.map((student) => (
                                        <tr key={student.id} className={`hover:bg-gray-50 ${selectedIds.has(student.id) ? 'bg-indigo-50' : ''}`}>
                                            <td className="px-6 py-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(student.id)}
                                                    onChange={() => toggleSelect(student.id)}
                                                    className="rounded border-gray-300"
                                                />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div>
                                                    <p className="font-medium text-gray-900">{student.name}</p>
                                                    <p className="text-sm text-gray-500">{student.registration_number}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div>
                                                    <p className="text-gray-900">{student.course}</p>
                                                    <p className="text-sm text-gray-500">{student.branch}</p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                                                    Year {student.year}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`font-semibold ${(student.cgpa || 0) >= 8 ? 'text-green-600' :
                                                    (student.cgpa || 0) >= 6 ? 'text-yellow-600' : 'text-red-600'
                                                    }`}>
                                                    {student.cgpa?.toFixed(2) || 'N/A'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {student.relevance && (
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${student.relevance === 'High Match' ? 'bg-green-100 text-green-700' :
                                                        student.relevance === 'Medium Match' ? 'bg-yellow-100 text-yellow-700' :
                                                            student.relevance === 'Fallback' ? 'bg-gray-100 text-gray-600' :
                                                                'bg-orange-100 text-orange-700'
                                                        }`}>
                                                        {student.relevance}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex gap-3 text-sm text-gray-500">
                                                    <span title="Skills" className="flex items-center gap-1">
                                                        <Code className="w-4 h-4" /> {student.skills_count}
                                                    </span>
                                                    <span title="Projects" className="flex items-center gap-1">
                                                        <Award className="w-4 h-4" /> {student.projects_count}
                                                    </span>
                                                    <span title="Internships" className="flex items-center gap-1">
                                                        <Briefcase className="w-4 h-4" /> {student.internships_count}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <button
                                                    onClick={() => viewProfile(student.id)}
                                                    className="btn-secondary py-1 px-3 text-sm flex items-center gap-1"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    View Profile
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Controls */}
                        <div className="p-4 border-t flex flex-wrap items-center justify-between gap-4">
                            {/* Results info */}
                            <div className="text-sm text-gray-600">
                                Showing {((results.page || page || 1) - 1) * (results.page_size || pageSize || 20) + 1} - {Math.min((results.page || page || 1) * (results.page_size || pageSize || 20), results.total_count || 0)} of {results.total_count || 0} students
                            </div>

                            {/* Page size selector */}
                            <div className="flex items-center gap-2">
                                <label className="text-sm text-gray-600">Show:</label>
                                <select
                                    value={pageSize}
                                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                >
                                    <option value={10}>10</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span className="text-sm text-gray-600">per page</span>
                            </div>

                            {/* Page navigation */}
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handlePageChange(1)}
                                    disabled={page <= 1}
                                    className="btn-secondary py-2 px-3 disabled:opacity-50 text-sm"
                                    title="First page"
                                >
                                    First
                                </button>
                                <button
                                    onClick={() => handlePageChange(page - 1)}
                                    disabled={page <= 1}
                                    className="btn-secondary py-2 px-3 disabled:opacity-50"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="text-sm text-gray-600 px-3">
                                    Page {page} of {Math.ceil(results.total_count / pageSize) || 1}
                                </span>
                                <button
                                    onClick={() => handlePageChange(page + 1)}
                                    disabled={page >= Math.ceil(results.total_count / pageSize)}
                                    className="btn-secondary py-2 px-3 disabled:opacity-50"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handlePageChange(Math.ceil(results.total_count / pageSize))}
                                    disabled={page >= Math.ceil(results.total_count / pageSize)}
                                    className="btn-secondary py-2 px-3 disabled:opacity-50 text-sm"
                                    title="Last page"
                                >
                                    Last
                                </button>
                            </div>
                        </div>
                    </>
                ) : results ? (
                    <div className="p-12 text-center">
                        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No students found</h3>
                        <p className="text-gray-500 mt-1">Try a different search query</p>
                    </div>
                ) : null}
            </div>

            {/* Export Modal */}
            {showExportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[85vh] flex flex-col">
                        <div className="p-6 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    Export {selectedIds.size} Student{selectedIds.size > 1 ? 's' : ''}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">Select columns to include in your export</p>
                            </div>
                            <button onClick={() => setShowExportModal(false)}>
                                <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto flex-1">
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-sm font-medium text-gray-700">{exportColumns.size} columns selected</span>
                                <div className="flex gap-2">
                                    <button onClick={selectAllColumns} className="text-sm text-indigo-600 hover:text-indigo-800">
                                        Select All
                                    </button>
                                    <span className="text-gray-300">|</span>
                                    <button onClick={deselectAllColumns} className="text-sm text-indigo-600 hover:text-indigo-800">
                                        Clear All
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {Object.entries(EXPORT_COLUMNS).map(([category, columns]) => {
                                    const isExpanded = expandedCategories.has(category)
                                    const selectedInCategory = columns.filter(col => exportColumns.has(col.key)).length
                                    const allSelected = selectedInCategory === columns.length

                                    return (
                                        <div key={category} className="border rounded-lg overflow-hidden">
                                            <div
                                                className="flex items-center justify-between p-3 bg-gray-50 cursor-pointer hover:bg-gray-100"
                                                onClick={() => toggleCategory(category)}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? '' : '-rotate-90'}`} />
                                                    <span className="font-medium text-gray-700">{category}</span>
                                                    <span className="text-xs text-gray-500">({selectedInCategory}/{columns.length})</span>
                                                </div>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); toggleCategoryColumns(category, columns); }}
                                                    className={`text-xs px-2 py-1 rounded ${allSelected ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-600'} hover:opacity-80`}
                                                >
                                                    {allSelected ? 'Deselect All' : 'Select All'}
                                                </button>
                                            </div>

                                            {isExpanded && (
                                                <div className="p-3 border-t bg-white">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {columns.map(col => (
                                                            <label
                                                                key={col.key}
                                                                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors text-sm
                                                                    ${exportColumns.has(col.key)
                                                                        ? 'bg-indigo-50 border border-indigo-200'
                                                                        : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'}`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={exportColumns.has(col.key)}
                                                                    onChange={() => toggleExportColumn(col.key)}
                                                                    className="rounded border-gray-300 text-indigo-600"
                                                                />
                                                                <span className="text-gray-700">{col.label}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="p-4 border-t flex justify-end gap-3 bg-gray-50">
                            <button onClick={() => setShowExportModal(false)} className="btn-secondary">
                                Cancel
                            </button>
                            <button
                                onClick={handleExport}
                                disabled={exporting || exportColumns.size === 0}
                                className="btn-primary flex items-center gap-2"
                            >
                                <Download className="w-4 h-4" />
                                {exporting ? 'Exporting...' : `Export ${exportColumns.size} Columns`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Student Profile Modal */}
            {selectedStudent && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        {/* Header */}
                        <div className="p-6 border-b flex items-start justify-between bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                            <div>
                                <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
                                <p className="text-indigo-100">{selectedStudent.registration_number}</p>
                                <div className="flex gap-4 mt-2 text-sm">
                                    <span>{selectedStudent.course} - {selectedStudent.branch}</span>
                                    <span>Year {selectedStudent.year}</span>
                                    <span>Batch {selectedStudent.batch}</span>
                                </div>
                            </div>
                            <button onClick={() => setSelectedStudent(null)} className="text-white/80 hover:text-white">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6 overflow-y-auto flex-1 space-y-6">
                            {/* Contact & Academic */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <h3 className="font-semibold text-gray-900">Contact</h3>
                                    <div className="space-y-2 text-sm">
                                        {selectedStudent.email && (
                                            <p className="flex items-center gap-2">
                                                <Mail className="w-4 h-4 text-gray-400" />
                                                {selectedStudent.email}
                                            </p>
                                        )}
                                        {selectedStudent.phone && (
                                            <p className="flex items-center gap-2">
                                                <Phone className="w-4 h-4 text-gray-400" />
                                                {selectedStudent.phone}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <h3 className="font-semibold text-gray-900">Academic</h3>
                                    <div className="space-y-2 text-sm">
                                        <p>CGPA: <span className="font-semibold text-green-600">{selectedStudent.cgpa?.toFixed(2) || 'N/A'}</span></p>
                                        <p>Backlogs: {selectedStudent.active_backlogs || 0}</p>
                                        {selectedStudent.education_10th?.percentage && (
                                            <p>10th: {selectedStudent.education_10th.percentage}% ({selectedStudent.education_10th.board})</p>
                                        )}
                                        {selectedStudent.education_12th?.percentage && (
                                            <p>12th: {selectedStudent.education_12th.percentage}% ({selectedStudent.education_12th.board})</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Links */}
                            <div className="flex gap-3 flex-wrap">
                                {selectedStudent.github_url && (
                                    <a href={selectedStudent.github_url} target="_blank" className="btn-secondary py-2 px-3 text-sm flex items-center gap-2">
                                        <Github className="w-4 h-4" /> GitHub
                                    </a>
                                )}
                                {selectedStudent.linkedin_url && (
                                    <a href={selectedStudent.linkedin_url} target="_blank" className="btn-secondary py-2 px-3 text-sm flex items-center gap-2">
                                        <Linkedin className="w-4 h-4" /> LinkedIn
                                    </a>
                                )}
                                {selectedStudent.resume_url && (
                                    <a href={selectedStudent.resume_url} target="_blank" className="btn-secondary py-2 px-3 text-sm flex items-center gap-2">
                                        <ExternalLink className="w-4 h-4" /> Resume
                                    </a>
                                )}
                            </div>

                            {/* Skills */}
                            {selectedStudent.skills && selectedStudent.skills.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Skills ({selectedStudent.skills.length})</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedStudent.skills.slice(0, 15).map((skill, i) => (
                                            <span key={i} className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                                                {skill.name}
                                            </span>
                                        ))}
                                        {selectedStudent.skills.length > 15 && (
                                            <span className="text-sm text-gray-500">+{selectedStudent.skills.length - 15} more</span>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Projects */}
                            {selectedStudent.projects && selectedStudent.projects.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Projects ({selectedStudent.projects.length})</h3>
                                    <div className="space-y-2">
                                        {selectedStudent.projects.slice(0, 3).map((project, i) => (
                                            <div key={i} className="p-3 bg-gray-50 rounded-lg">
                                                <p className="font-medium text-gray-900">{project.title}</p>
                                                <p className="text-sm text-gray-500">{project.domain}</p>
                                                {project.tech_stack && (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {project.tech_stack.slice(0, 5).map((tech, j) => (
                                                            <span key={j} className="px-1.5 py-0.5 bg-gray-200 text-gray-600 rounded text-xs">
                                                                {tech}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Internships */}
                            {selectedStudent.internships && selectedStudent.internships.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Internships ({selectedStudent.internships.length})</h3>
                                    <div className="space-y-2">
                                        {selectedStudent.internships.map((int, i) => (
                                            <div key={i} className="p-3 bg-green-50 rounded-lg">
                                                <p className="font-medium text-gray-900">{int.role}</p>
                                                <p className="text-sm text-gray-500">{int.company}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Certifications */}
                            {selectedStudent.certifications && selectedStudent.certifications.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-gray-900 mb-2">Certifications ({selectedStudent.certifications.length})</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedStudent.certifications.map((cert, i) => (
                                            <span key={i} className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                                                {cert.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t flex justify-end">
                            <button onClick={() => setSelectedStudent(null)} className="btn-secondary">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading Profile Overlay */}
            {loadingProfile && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-8 text-center">
                        <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading profile...</p>
                    </div>
                </div>
            )}
        </div>
    )
}
