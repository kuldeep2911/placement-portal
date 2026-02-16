'use client'
import { useState, useEffect } from 'react'
import api, { studentExplorerApi } from '@/lib/api'
import {
    Search, Users, Filter, X, ChevronLeft, ChevronRight,
    Sparkles, Eye, Briefcase, Award, Code, GraduationCap,
    Mail, Phone, MapPin, Github, Linkedin, ExternalLink,
    Download, FileSpreadsheet, ChevronDown
} from 'lucide-react'
import { FiUser, FiBook, FiBriefcase, FiCode, FiAward, FiFileText, FiGlobe, FiStar, FiTool, FiFlag, FiBookOpen, FiLayers, FiUpload, FiChevronDown as FiChevronDownIcon, FiChevronRight as FiChevronRightIcon, FiSave, FiCheck, FiPlus, FiTrash2, FiX as FiXIcon } from 'react-icons/fi'

type SectionKey = 'basic' | 'academic' | 'internships' | 'skills' | 'languages' | 'projects' | 'awards' | 'certifications' | 'competitions' | 'olympiads' | 'patents' | 'publications' | 'extracurricular' | 'resume';

interface SectionConfig {
    key: SectionKey;
    label: string;
    icon: any;
    subsections?: { key: string; label: string }[];
}

const SECTIONS: SectionConfig[] = [
    { key: 'basic', label: 'Basic Details', icon: FiUser },
    { key: 'academic', label: 'Education Details', icon: FiBook },
    { key: 'internships', label: 'Internship & Work Experience', icon: FiBriefcase },
    {
        key: 'skills', label: 'Skills & Languages', icon: FiCode, subsections: [
            { key: 'skills', label: 'Technical Skills' },
            { key: 'languages', label: 'Languages' }
        ]
    },
    { key: 'projects', label: 'Projects', icon: FiLayers },
    {
        key: 'awards', label: 'Accomplishments', icon: FiAward, subsections: [
            { key: 'awards', label: 'Awards & Recognition' },
            { key: 'certifications', label: 'Certifications' },
            { key: 'competitions', label: 'Competitions' },
            { key: 'olympiads', label: 'Olympiads & Tests' },
            { key: 'patents', label: 'Patents' },
            { key: 'publications', label: 'Publications' }
        ]
    },
    { key: 'extracurricular', label: 'Extra-curricular', icon: FiStar },
    { key: 'resume', label: 'Resume', icon: FiFileText }
];

const handleViewDocument = async (path: string | null | undefined) => {
    if (!path) return;
    if (path.startsWith('http')) {
        window.open(path, '_blank');
        return;
    }

    try {
        const response = await api.get(`/documents/view?path=${encodeURIComponent(path)}`);

        if (response.data && response.data.url) {
            window.open(response.data.url, '_blank');
        } else {
            alert("Could not get document URL");
        }
    } catch (e: any) {
        console.error("View Document Error:", e);
        const msg = e.response?.data?.detail || e.message || "Unknown error";
        alert(`Error opening document: ${msg}`);
    }
};

const SecureImage = ({ path, alt, className, onClick }: { path: string | null | undefined, alt: string, className?: string, onClick?: () => void }) => {
    const [src, setSrc] = useState<string>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!path) {
            setLoading(false);
            return;
        }
        if (path.startsWith('http')) {
            setSrc(path);
            setLoading(false);
            return;
        }

        const fetchUrl = async () => {
            try {
                const response = await api.get(`/documents/view?path=${encodeURIComponent(path)}`);

                if (response.data && response.data.url) {
                    setSrc(response.data.url);
                }
            } catch (e) {
                console.error("Failed to load image", e);
            } finally {
                setLoading(false);
            }
        };

        fetchUrl();
    }, [path]);

    if (!path) return <div className={`bg-gray-100 flex items-center justify-center text-gray-400 ${className}`}><FiUser className="w-1/2 h-1/2" /></div>;
    if (loading) return <div className={`animate-pulse bg-gray-200 ${className}`}></div>;
    if (!src) return <div className={`bg-gray-100 flex items-center justify-center text-gray-400 ${className}`}><FiFileText /></div>;

    return (
        <img
            src={src}
            alt={alt}
            className={`${className} ${onClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
            onClick={onClick}
        />
    );
};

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
    profile_photo_url?: string | null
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
    resume_url: string | null
    github_url: string | null
    linkedin_url: string | null
    portfolio_url: string | null
    profile_photo_url: string | null

    // Detailed fields for Full View
    education_10th: Record<string, any> & { marksheet_url?: string }
    education_12th: Record<string, any> & { marksheet_url?: string }
    skills: Array<{ name: string; proficiency: string; certificate_url?: string }>
    projects: Array<{ title: string; domain: string; tech_stack: string[]; github_url?: string; screenshots?: string[]; start_date?: string; end_date?: string; description?: string }>
    internships: Array<{ company: string; role: string; start_date: string; end_date?: string; description?: string; certificate_url?: string }>
    certifications: Array<{ name: string; issuer: string; credential_url?: string; expiry_date?: string; certificate_url?: string }>
    awards: Array<{ title: string; issuer?: string; proof_url?: string }>
    competitions: Array<{ name: string; rank: string; proof_url?: string }>
    publications: Array<{ title: string; journal?: string; doi?: string; proof_url?: string }>
    patents: Array<{ title: string; status?: string; proof_url?: string }>
    extra_curricular: Array<{ activity: string; role?: string; proof_url?: string }>
    olympiads: Array<{ name: string; score: string; proof_url?: string }>
    languages: Array<{ name: string; proficiency: string }>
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

    const [viewMode, setViewMode] = useState<'summary' | 'full'>('summary')

    // Selection state
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    // Export modal state
    const [showExportModal, setShowExportModal] = useState(false)
    // Use ordered array instead of Set for column ordering
    const [exportColumns, setExportColumns] = useState<string[]>(['registration_number', 'name', 'email', 'phone', 'branch', 'cgpa'])
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)

    // Batch filter state
    const [batchFilter, setBatchFilter] = useState<string>('')

    // Generate batch options (current year - 4 to current year + 4)
    const currentYear = new Date().getFullYear()
    const batchOptions = Array.from({ length: 9 }, (_, i) => currentYear - 4 + i)

    useEffect(() => {
        loadInitialData()
    }, [])

    // Trigger search when batch filter changes
    useEffect(() => {
        if (batchFilter) {
            // Search with batch filter
            const searchWithBatch = async () => {
                setLoading(true)
                setPage(1)
                setSelectedIds(new Set())
                try {
                    // Use batch filter in the search query
                    const searchQuery = query.trim()
                        ? `${query.trim()} batch ${batchFilter}`
                        : `batch ${batchFilter}`
                    const res = await studentExplorerApi.search(searchQuery, 1, pageSize)
                    setResults(res.data)
                } catch (err) {
                    console.error('Batch filter search failed', err)
                } finally {
                    setLoading(false)
                }
            }
            searchWithBatch()
        } else {
            // No batch filter, reload normal data
            if (!query.trim()) {
                loadInitialData()
            }
        }
    }, [batchFilter])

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
            setViewMode('summary')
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
        // Results are already filtered by backend
        if (selectedIds.size === results.results.length) {
            setSelectedIds(new Set())
        } else {
            setSelectedIds(new Set(results.results.map(s => s.id)))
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

    const toggleCategoryColumns = (category: string, columns: { key: string; label: string }[]) => {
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

    const handleExport = async () => {
        if (selectedIds.size === 0) {
            alert('Please select at least one student to export')
            return
        }
        if (exportColumns.length === 0) {
            alert('Please select at least one column to export')
            return
        }

        setExporting(true)
        try {
            const res = await studentExplorerApi.exportStudents(
                Array.from(selectedIds),
                exportColumns, // Already an array in the correct order
                'xlsx'
            )
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = `students_export_${new Date().toISOString().slice(0, 10)}.xlsx`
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

    // Results are already filtered by backend when batch filter is applied
    const filteredStudents = results?.results || []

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

                {/* Batch Filter */}
                <div className="mt-3 flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">Filter by Batch:</span>
                        <select
                            value={batchFilter}
                            onChange={(e) => setBatchFilter(e.target.value)}
                            className="input py-1.5 text-sm min-w-[120px]"
                        >
                            <option value="">All Batches</option>
                            {batchOptions.map((year) => (
                                <option key={year} value={year.toString()}>{year}</option>
                            ))}
                        </select>
                    </div>
                    {batchFilter && (
                        <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm flex items-center gap-1">
                            Batch: {batchFilter}
                            <button onClick={() => setBatchFilter('')} className="ml-1 hover:text-indigo-900">
                                <X className="w-3 h-3" />
                            </button>
                        </span>
                    )}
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
                                Showing {filteredStudents.length} of {results.total_count || 0} students
                                {batchFilter && ` (filtered by batch ${batchFilter})`}
                            </span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left">
                                            <input
                                                type="checkbox"
                                                checked={filteredStudents.length > 0 && selectedIds.size === filteredStudents.length}
                                                onChange={toggleSelectAll}
                                                className="rounded border-gray-300"
                                            />
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course / Branch</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CGPA</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Relevance</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profile</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredStudents.map((student) => (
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
                                                <div className="flex items-center gap-3">
                                                    {student.profile_photo_url ? (
                                                        <SecureImage
                                                            path={student.profile_photo_url}
                                                            alt={student.name}
                                                            className="w-10 h-10 rounded-full object-cover border border-gray-200"
                                                            onClick={() => handleViewDocument(student.profile_photo_url)}
                                                        />
                                                    ) : (
                                                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold border border-indigo-200">
                                                            {student.name.charAt(0)}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-medium text-gray-900">{student.name}</p>
                                                        <p className="text-sm text-gray-500">{student.registration_number}</p>
                                                    </div>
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
                                                    Batch {student.batch || 'N/A'}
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
                    <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full mx-4 max-h-[85vh] flex flex-col">
                        <div className="p-6 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <FileSpreadsheet className="w-5 h-5 text-green-600" />
                                    Export {selectedIds.size} Student{selectedIds.size > 1 ? 's' : ''}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">Select columns in the order you want them to appear</p>
                            </div>
                            <button onClick={() => setShowExportModal(false)}>
                                <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto flex-1">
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
                                                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? '' : '-rotate-90'}`} />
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

            {/* Student Profile Modal */}
            {selectedStudent && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className={`bg-white rounded-xl shadow-xl w-full max-h-[90vh] overflow-hidden flex flex-col transition-all duration-300 ${viewMode === 'full' ? 'max-w-7xl h-[90vh]' : 'max-w-3xl'}`}>
                        {/* Header */}
                        <div className="p-6 border-b flex items-start justify-between bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                            <div className="flex items-center gap-6">
                                {selectedStudent.profile_photo_url ? (
                                    <SecureImage
                                        path={selectedStudent.profile_photo_url}
                                        alt={selectedStudent.name}
                                        className="w-24 h-24 rounded-full object-cover border-4 border-white/30 shadow-lg"
                                        onClick={() => handleViewDocument(selectedStudent.profile_photo_url)}
                                    />
                                ) : (
                                    <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-3xl border-4 border-white/30 shadow-lg">
                                        {selectedStudent.name.charAt(0)}
                                    </div>
                                )}
                                <div>
                                    <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
                                    <p className="text-indigo-100">{selectedStudent.registration_number}</p>
                                    <div className="flex gap-4 mt-2 text-sm">
                                        <span>{selectedStudent.course} - {selectedStudent.branch}</span>
                                        <span>Batch {selectedStudent.batch || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setSelectedStudent(null)} className="text-white/80 hover:text-white">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className={`overflow-y-auto flex-1 ${viewMode === 'full' ? 'p-0' : 'p-6 space-y-6'}`}>
                            {viewMode === 'full' ? (
                                <div className="h-full">
                                    <ReadOnlyStudentProfile profile={selectedStudent} />
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {/* Existing Summary View */}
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
                                            <button onClick={() => handleViewDocument(selectedStudent.resume_url)} className="btn-secondary py-2 px-3 text-sm flex items-center gap-2">
                                                <ExternalLink className="w-4 h-4" /> Resume
                                            </button>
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
                            )}
                        </div>

                        {/* Footer */}
                        {/* Footer */}
                        <div className="p-4 border-t flex justify-between bg-gray-50">
                            <div>
                                {viewMode === 'summary' ? (
                                    <button
                                        onClick={() => setViewMode('full')}
                                        className="btn-primary flex items-center gap-2"
                                    >
                                        <Eye className="w-4 h-4" /> View Full Details
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setViewMode('summary')}
                                        className="btn-secondary flex items-center gap-2"
                                    >
                                        <ChevronLeft className="w-4 h-4" /> Back to Summary
                                    </button>
                                )}
                            </div>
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

// ==================== READ ONLY PROFILE COMPONENTS ====================

function ReadOnlyStudentProfile({ profile }: { profile: StudentProfile }) {
    const [activeSection, setActiveSection] = useState<string>('basic');
    const [expandedSections, setExpandedSections] = useState<string[]>(['skills', 'awards']);

    const toggleSection = (key: string) => {
        setExpandedSections(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    };

    return (
        <div className="flex h-[75vh] bg-gray-50 border rounded-lg overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0">
                <div className="p-4 border-b">
                    <p className="text-sm font-semibold text-gray-700">Profile Sections</p>
                </div>
                <nav className="p-2">
                    {SECTIONS.map(section => (
                        <div key={section.key}>
                            <button
                                onClick={() => {
                                    if (section.subsections) {
                                        toggleSection(section.key);
                                    } else {
                                        setActiveSection(section.key);
                                    }
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg mb-1 transition-all text-sm ${activeSection === section.key || (section.subsections && section.subsections.some(s => activeSection === s.key))
                                    ? 'bg-indigo-50 text-indigo-700'
                                    : 'hover:bg-gray-100 text-gray-700'
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <section.icon className="w-4 h-4" />
                                    <span className="font-medium">{section.label}</span>
                                </div>
                                {section.subsections && (
                                    expandedSections.includes(section.key)
                                        ? <FiChevronDownIcon className="w-3 h-3" />
                                        : <FiChevronRightIcon className="w-3 h-3" />
                                )}
                            </button>
                            {section.subsections && expandedSections.includes(section.key) && (
                                <div className="ml-6 mb-1">
                                    {section.subsections.map(sub => (
                                        <button
                                            key={sub.key}
                                            onClick={() => setActiveSection(sub.key)}
                                            className={`w-full text-left px-3 py-1.5 rounded-lg mb-0.5 text-xs transition-all ${activeSection === sub.key
                                                ? 'bg-indigo-100 text-indigo-700 font-medium'
                                                : 'hover:bg-gray-100 text-gray-600'
                                                }`}
                                        >
                                            {sub.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-6">
                <div className="max-w-4xl mx-auto">
                    {activeSection === 'basic' && <ReadOnlyBasicDetails profile={profile} />}
                    {activeSection === 'academic' && <ReadOnlyAcademic profile={profile} />}

                    {activeSection === 'internships' && <ReadOnlyListSection title="Internships" items={profile.internships} fields={[
                        { key: 'company', label: 'Company' }, { key: 'role', label: 'Role' }, { key: 'location', label: 'Location' },
                        { key: 'start_date', label: 'Start Date' }, { key: 'end_date', label: 'End Date' },
                        { key: 'description', label: 'Description', type: 'textarea' }, { key: 'certificate_url', label: 'Certificate', type: 'file' }
                    ]} />}

                    {activeSection === 'skills' && <ReadOnlyListSection title="Technical Skills" items={profile.skills} fields={[
                        { key: 'name', label: 'Skill Name' }, { key: 'proficiency', label: 'Proficiency' },
                        { key: 'certificate_url', label: 'Certificate', type: 'file' }
                    ]} />}

                    {activeSection === 'languages' && <ReadOnlyListSection title="Languages" items={profile.languages} fields={[
                        { key: 'name', label: 'Language' }, { key: 'proficiency', label: 'Proficiency' }
                    ]} />}

                    {activeSection === 'projects' && <ReadOnlyListSection title="Projects" items={profile.projects} fields={[
                        { key: 'title', label: 'Title' }, { key: 'domain', label: 'Domain' },
                        { key: 'tech_stack', label: 'Tech Stack', type: 'tags' }, { key: 'description', label: 'Description', type: 'textarea' },
                        { key: 'github_url', label: 'GitHub', type: 'url' }, { key: 'screenshots', label: 'Screenshots', type: 'multifile' }
                    ]} />}

                    {activeSection === 'awards' && <ReadOnlyListSection title="Awards" items={profile.awards} fields={[
                        { key: 'title', label: 'Title' }, { key: 'issuer', label: 'Issuer' },
                        { key: 'proof_url', label: 'Proof', type: 'file' }
                    ]} />}

                    {activeSection === 'certifications' && <ReadOnlyListSection title="Certifications" items={profile.certifications} fields={[
                        { key: 'name', label: 'Name' }, { key: 'issuer', label: 'Issuer' },
                        { key: 'credential_url', label: 'Credential URL', type: 'url' }, { key: 'certificate_url', label: 'Certificate', type: 'file' }
                    ]} />}

                    {activeSection === 'competitions' && <ReadOnlyListSection title="Competitions" items={profile.competitions} fields={[
                        { key: 'name', label: 'Name' }, { key: 'rank', label: 'Rank' }, { key: 'proof_url', label: 'Proof', type: 'file' }
                    ]} />}

                    {activeSection === 'olympiads' && <ReadOnlyListSection title="Olympiads" items={profile["olympiads"] || []} fields={[
                        { key: 'name', label: 'Name' }, { key: 'score', label: 'Score' }, { key: 'proof_url', label: 'Score Card', type: 'file' }
                    ]} />}

                    {activeSection === 'patents' && <ReadOnlyListSection title="Patents" items={profile["patents"] || []} fields={[
                        { key: 'title', label: 'Title' }, { key: 'status', label: 'Status' }, { key: 'proof_url', label: 'Document', type: 'file' }
                    ]} />}

                    {activeSection === 'publications' && <ReadOnlyListSection title="Publications" items={profile["publications"] || []} fields={[
                        { key: 'title', label: 'Title' }, { key: 'journal', label: 'Journal' }, { key: 'proof_url', label: 'Paper', type: 'file' }
                    ]} />}

                    {activeSection === 'extracurricular' && <ReadOnlyListSection title="Extra-curricular" items={profile["extra_curricular"] || []} fields={[
                        { key: 'activity', label: 'Activity' }, { key: 'role', label: 'Role' }, { key: 'proof_url', label: 'Proof', type: 'file' }
                    ]} />}

                    {activeSection === 'resume' && <ReadOnlyResume profile={profile} />}
                </div>
            </main>
        </div>
    )
}

function ReadOnlyBasicDetails({ profile }: { profile: StudentProfile }) {
    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Basic Details</h1>
            <div className="card p-6 bg-white rounded-lg shadow-sm border mb-6">
                <h3 className="font-semibold text-gray-700 mb-4">Official Details</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Full Name</label><div className="mt-1">{profile.name}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Registration No</label><div className="mt-1">{profile.registration_number}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Email</label><div className="mt-1">{profile.email}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Phone</label><div className="mt-1">{profile.phone || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Course</label><div className="mt-1">{profile.course}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Branch</label><div className="mt-1">{profile.branch}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Batch</label><div className="mt-1">{profile.batch}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">CGPA</label><div className="mt-1">{profile.cgpa || '-'}</div></div>
                </div>
            </div>
            <div className="card p-6 bg-white rounded-lg shadow-sm border">
                <h3 className="font-semibold text-gray-700 mb-4">Additional Info</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Gender</label><div className="mt-1">{profile.gender || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">DOB</label><div className="mt-1">{profile.date_of_birth ? new Date(profile.date_of_birth.split('T')[0]).toLocaleDateString() : '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Personal Email</label><div className="mt-1">{profile.personal_email || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">LinkedIn</label><div className="mt-1">{profile.linkedin_url ? <a href={profile.linkedin_url} target="_blank" className="text-indigo-600 hover:underline">View Profile</a> : '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">GitHub</label><div className="mt-1">{profile.github_url ? <a href={profile.github_url} target="_blank" className="text-indigo-600 hover:underline">View Profile</a> : '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Portfolio</label><div className="mt-1">{profile.portfolio_url ? <a href={profile.portfolio_url} target="_blank" className="text-indigo-600 hover:underline">View Portfolio</a> : '-'}</div></div>
                </div>
            </div>
        </div>
    )
}

function ReadOnlyAcademic({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Education Details</h1>
            <div className="card p-6 bg-white rounded-lg shadow-sm border">
                <h3 className="font-semibold text-gray-700 mb-4">Class 10th</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">School</label><div className="mt-1">{profile.education_10th?.school || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Board</label><div className="mt-1">{profile.education_10th?.board || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Year</label><div className="mt-1">{profile.education_10th?.year || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Percentage</label><div className="mt-1">{profile.education_10th?.percentage ? `${profile.education_10th.percentage}%` : '-'}</div></div>
                    {profile.education_10th?.marksheet_url && (
                        <div className="col-span-2 mt-2">
                            <button onClick={() => handleViewDocument(profile.education_10th.marksheet_url)} className="text-indigo-600 hover:underline flex items-center gap-2 text-sm"><FileSpreadsheet className="w-4 h-4" /> View 10th Marksheet</button>
                        </div>
                    )}
                </div>
            </div>
            <div className="card p-6 bg-white rounded-lg shadow-sm border">
                <h3 className="font-semibold text-gray-700 mb-4">Class 12th</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">School</label><div className="mt-1">{profile.education_12th?.school || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Board</label><div className="mt-1">{profile.education_12th?.board || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Stream</label><div className="mt-1">{profile.education_12th?.stream || '-'}</div></div>
                    <div><label className="text-xs font-semibold text-gray-500 uppercase">Percentage</label><div className="mt-1">{profile.education_12th?.percentage ? `${profile.education_12th.percentage}%` : '-'}</div></div>
                    {profile.education_12th?.marksheet_url && (
                        <div className="col-span-2 mt-2">
                            <button onClick={() => handleViewDocument(profile.education_12th.marksheet_url)} className="text-indigo-600 hover:underline flex items-center gap-2 text-sm"><FileSpreadsheet className="w-4 h-4" /> View 12th Marksheet</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

function ReadOnlyListSection({ title, items, fields }: any) {
    if (!items || items.length === 0) return <div className="p-6 text-center text-gray-500 italic">No {title.toLowerCase()} added.</div>

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <div className="space-y-4">
                {items.map((item: any, idx: number) => (
                    <div key={idx} className="card p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {fields.map((field: any) => {
                                if (!item[field.key]) return null;

                                if (field.type === 'file') {
                                    return (
                                        <div key={field.key} className="col-span-full">
                                            <button onClick={() => handleViewDocument(item[field.key])} className="text-indigo-600 hover:underline flex items-center gap-2 text-sm">
                                                <ExternalLink className="w-4 h-4" /> View {field.label}
                                            </button>
                                        </div>
                                    );
                                }

                                if (field.type === 'url') {
                                    return (
                                        <div key={field.key} className="col-span-full">
                                            <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">{field.label}</label>
                                            <a href={item[field.key]} target="_blank" className="text-indigo-600 hover:underline break-all">
                                                {item[field.key]}
                                            </a>
                                        </div>
                                    );
                                }

                                if (field.type === 'multifile') {
                                    return (
                                        <div key={field.key} className="col-span-full">
                                            <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">{field.label}</label>
                                            <div className="flex gap-2 overflow-x-auto pb-2">
                                                {item[field.key].map((url: string, i: number) => (
                                                    <button key={i} onClick={() => handleViewDocument(url)} className="flex-shrink-0">
                                                        <SecureImage path={url} alt="Preview" className="h-20 w-32 object-cover rounded border hover:opacity-80" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                }

                                if (field.type === 'tags') {
                                    return (
                                        <div key={field.key} className="col-span-full">
                                            <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">{field.label}</label>
                                            <div className="flex flex-wrap gap-1">
                                                {item[field.key].map((tag: string, i: number) => (
                                                    <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs border">
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <div key={field.key} className={fields.length > 2 && field.type !== 'textarea' ? '' : 'col-span-full'}>
                                        <label className="text-xs font-semibold text-gray-500 uppercase block">{field.label}</label>
                                        <div className="mt-1 text-gray-900 whitespace-pre-wrap">{item[field.key]}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ReadOnlyResume({ profile }: { profile: StudentProfile }) {
    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Resume</h1>
            <div className="card p-12 bg-white rounded-lg shadow-sm border text-center">
                {profile.resume_url ? (
                    <div>
                        <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                            <FiFileText className="w-8 h-8 text-red-600" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">Student Resume Available</h3>
                        <div className="mt-6">
                            <button onClick={() => handleViewDocument(profile.resume_url)} className="btn btn-primary px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 inline-flex items-center gap-2">
                                <Download className="w-4 h-4" /> Download / View Resume
                            </button>
                        </div>
                    </div>
                ) : (
                    <div>
                        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <FiFileText className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500">No resume uploaded by student.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
