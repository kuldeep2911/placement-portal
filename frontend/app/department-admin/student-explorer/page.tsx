'use client'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import api, { studentExplorerApi } from '@/lib/api'
import { Search, Eye, Filter, X, Mail, Phone, Github, Linkedin, ExternalLink, ChevronLeft, Code, Award, Briefcase, GraduationCap, Download, Sparkles, Users, ChevronDown, FileSpreadsheet } from 'lucide-react'
import { FiUser, FiBook, FiBriefcase, FiCode, FiAward, FiFileText, FiStar, FiLayers, FiChevronDown, FiChevronRight } from 'react-icons/fi'

// Export columns configuration - same as admin portal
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
    batch: string
    cgpa: number | null
    profile_photo_url: string | null
    skills_count?: number
    projects_count?: number
    internships_count?: number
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
    education_10th: Record<string, any> & { marksheet_url?: string }
    education_12th: Record<string, any> & { marksheet_url?: string }
    skills: Array<{ name: string; proficiency: string; certificate_url?: string }>
    projects: Array<{ title: string; domain: string; tech_stack: string[]; github_url?: string; description?: string; screenshots?: string[] }>
    internships: Array<{ company: string; role: string; start_date: string; end_date?: string; description?: string; certificate_url?: string }>
    certifications: Array<{ name: string; issuer: string; credential_url?: string; certificate_url?: string }>
    awards: Array<{ title: string; issuer?: string; proof_url?: string }>
    competitions: Array<{ name: string; rank: string; proof_url?: string }>
    publications: Array<{ title: string; journal?: string; doi?: string; proof_url?: string }>
    patents: Array<{ title: string; status?: string; proof_url?: string }>
    extra_curricular: Array<{ activity: string; role?: string; proof_url?: string }>
    olympiads: Array<{ name: string; score: string; proof_url?: string }>
    languages: Array<{ name: string; proficiency: string }>
}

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
    console.log("DEBUG: handleViewDocument called for path:", path);
    if (!path) return;
    if (path.startsWith('http')) {
        console.log("DEBUG: Opening external URL:", path);
        window.open(path, '_blank');
        return;
    }

    try {
        console.log("DEBUG: Requesting signed URL for:", path);
        const response = await api.get(`/documents/view?path=${encodeURIComponent(path)}`);

        console.log("DEBUG: API Response:", response.data);
        if (response.data && response.data.url) {
            window.open(response.data.url, '_blank');
        } else {
            console.error("DEBUG: No URL in response");
            alert("Could not get document URL");
        }
    } catch (e: any) {
        console.error("View Document Error:", e);
        const msg = e.response?.data?.detail || e.message || "Unknown error";
        alert(`Error opening document: ${msg}`);
    }
};

const SecureImage = ({ path, alt, className }: { path: string | null | undefined, alt: string, className?: string }) => {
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

    return <img src={src} alt={alt} className={className} />;
};

export default function DeptAdminStudentExplorer() {
    const { user } = useAuthStore()
    const [students, setStudents] = useState<Student[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [totalCount, setTotalCount] = useState(0)
    const [page, setPage] = useState(1)
    const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null)
    const [loadingProfile, setLoadingProfile] = useState(false)
    const [viewMode, setViewMode] = useState<'summary' | 'full'>('summary')

    // Batch filter state
    const [batchFilter, setBatchFilter] = useState<string>('')
    const currentYear = new Date().getFullYear()
    const batchOptions = Array.from({ length: 9 }, (_, i) => currentYear - 4 + i)

    // Selection state for export
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    // Export modal state
    const [showExportModal, setShowExportModal] = useState(false)
    const [exportColumns, setExportColumns] = useState<string[]>(['registration_number', 'name', 'email', 'phone', 'branch', 'cgpa'])
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)

    // AI-inferred filters from search results
    const [filtersUsed, setFiltersUsed] = useState<Record<string, any>>({})

    const branch = user?.department_branch || 'Unknown'

    useEffect(() => {
        loadStudents()
    }, [page, batchFilter])

    const loadStudents = async () => {
        setLoading(true)
        setFiltersUsed({})
        try {
            // Use AI search if there's a search query, otherwise list students
            if (search.trim()) {
                const searchQuery = batchFilter ? `${search.trim()} batch ${batchFilter}` : search.trim()
                const response = await studentExplorerApi.search(searchQuery, page, 20)
                setStudents(response.data.results || [])
                setTotalCount(response.data.total_count || 0)
                setFiltersUsed(response.data.filters_used || {})
            } else {
                const response = await api.get('/admin/student-explorer/students', {
                    params: { page, page_size: 20, batch: batchFilter || undefined }
                })
                setStudents(response.data.results)
                setTotalCount(response.data.total_count)
            }
        } catch (error) {
            console.error('Failed to load students:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        setPage(1)
        setSelectedIds(new Set())
        loadStudents()
    }

    // Selection handlers
    const toggleSelect = (id: string) => {
        const newSet = new Set(selectedIds)
        if (newSet.has(id)) newSet.delete(id)
        else newSet.add(id)
        setSelectedIds(newSet)
    }

    const toggleSelectAll = () => {
        if (selectedIds.size === students.length) setSelectedIds(new Set())
        else setSelectedIds(new Set(students.map(s => s.id)))
    }

    // Export handlers - using ordered array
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

    const toggleCategory = (cat: string) => {
        const newSet = new Set(expandedCategories)
        if (newSet.has(cat)) newSet.delete(cat)
        else newSet.add(cat)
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

    const getColumnLabel = (key: string): string => {
        for (const cols of Object.values(EXPORT_COLUMNS)) {
            const col = cols.find(c => c.key === key)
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
                exportColumns,
                'xlsx'  // Use Excel format
            )
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = `students_export_${new Date().toISOString().slice(0, 10)}.xlsx`
            a.click()
            URL.revokeObjectURL(url)
            setShowExportModal(false)
        } catch (err) {
            console.error('Export failed', err)
            alert('Export failed. Please try again.')
        } finally {
            setExporting(false)
        }
    }

    const viewProfile = async (studentId: string) => {
        setLoadingProfile(true)
        try {
            const response = await api.get(`/admin/student-explorer/students/${studentId}`)
            setSelectedStudent(response.data)
            setViewMode('summary')
        } catch (error) {
            console.error('Failed to load profile:', error)
        } finally {
            setLoadingProfile(false)
        }
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Sparkles className="w-7 h-7 text-emerald-600" />
                        Student Explorer
                    </h1>
                    <p className="text-gray-500">Search students from <span className="font-medium text-emerald-600">{branch}</span> branch</p>
                </div>
                <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1 text-sm text-gray-600">
                        <Users className="w-4 h-4" />
                        {totalCount} students
                    </span>
                    <button
                        onClick={() => setShowExportModal(true)}
                        disabled={selectedIds.size === 0}
                        className={`flex items-center gap-2 px-4 py-2 border rounded-lg ${selectedIds.size === 0 ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-500' : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}`}
                    >
                        <Download className="w-4 h-4" />
                        Export ({selectedIds.size})
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="bg-white rounded-xl p-4 mb-6 border border-gray-100 shadow-sm">
                <div className="flex gap-3">
                    <div className="flex-1 relative">
                        <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                            placeholder="Try: 'students with python' or 'cgpa above 8'"
                            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-lg"
                        />
                    </div>
                    <button
                        onClick={handleSearch}
                        disabled={loading}
                        className="px-6 py-3 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors flex items-center gap-2"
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
                            className="py-1.5 px-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="">All Batches</option>
                            {batchOptions.map((year) => (
                                <option key={year} value={year.toString()}>{year}</option>
                            ))}
                        </select>
                    </div>
                    {batchFilter && (
                        <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm flex items-center gap-1">
                            Batch: {batchFilter}
                            <button onClick={() => setBatchFilter('')} className="ml-1 hover:text-emerald-900">
                                <X className="w-3 h-3" />
                            </button>
                        </span>
                    )}
                </div>

                {/* Example queries */}
                <div className="mt-3 flex flex-wrap gap-2">
                    <span className="text-sm text-gray-500">Try:</span>
                    {[
                        'students with python skills',
                        'cgpa above 8',
                        'students with aws or cloud',
                        'projects in machine learning'
                    ].map((example) => (
                        <button
                            key={example}
                            type="button"
                            onClick={() => { setSearch(example); }}
                            className="text-sm text-emerald-600 hover:text-emerald-800 hover:underline"
                        >
                            "{example}"
                        </button>
                    ))}
                </div>
            </div>

            {/* AI-Inferred Filters Panel */}
            {Object.keys(filtersUsed).length > 0 && (
                <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">AI-Inferred Filters:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(filtersUsed).map(([key, value]) => (
                            <div key={key} className="flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm">
                                <span className="font-medium">{key}:</span>
                                <span>{Array.isArray(value) ? value.join(', ') : String(value)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Selection Info Bar */}
            {selectedIds.size > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-4 flex items-center justify-between">
                    <span className="text-emerald-700 font-medium">
                        {selectedIds.size} student{selectedIds.size > 1 ? 's' : ''} selected
                    </span>
                    <div className="flex gap-2">
                        <button onClick={() => setSelectedIds(new Set())} className="text-sm text-emerald-600 hover:text-emerald-800">
                            Clear Selection
                        </button>
                        <button onClick={() => setShowExportModal(true)} className="px-3 py-1 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700">
                            Export Selected
                        </button>
                    </div>
                </div>
            )}

            {/* Results */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <p className="text-sm text-gray-600">
                        Found <span className="font-medium">{totalCount}</span> students
                    </p>
                </div>

                {loading ? (
                    <div className="p-8 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left">
                                    <input
                                        type="checkbox"
                                        checked={students.length > 0 && selectedIds.size === students.length}
                                        onChange={toggleSelectAll}
                                        className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reg No</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CGPA</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profile</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {students.map((student) => (
                                <tr key={student.id} className={`hover:bg-gray-50 ${selectedIds.has(student.id) ? 'bg-emerald-50' : ''}`}>
                                    <td className="px-4 py-4">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(student.id)}
                                            onChange={() => toggleSelect(student.id)}
                                            className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {student.profile_photo_url ? (
                                                <SecureImage
                                                    path={student.profile_photo_url}
                                                    alt={student.name}
                                                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-medium text-sm">
                                                    {student.name?.charAt(0)}
                                                </div>
                                            )}
                                            <span className="font-medium text-gray-900">{student.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{student.registration_number}</td>
                                    <td className="px-6 py-4 text-gray-600">{student.course}</td>
                                    <td className="px-6 py-4 text-gray-600">{student.batch || '-'}</td>
                                    <td className="px-6 py-4">
                                        <span className={`font-medium ${student.cgpa && student.cgpa >= 8 ? 'text-emerald-600' : 'text-gray-600'}`}>
                                            {student.cgpa?.toFixed(2) || '-'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex gap-3 text-sm text-gray-500">
                                            <span title="Skills" className="flex items-center gap-1">
                                                <Code className="w-4 h-4" /> {student.skills_count || 0}
                                            </span>
                                            <span title="Projects" className="flex items-center gap-1">
                                                <Award className="w-4 h-4" /> {student.projects_count || 0}
                                            </span>
                                            <span title="Internships" className="flex items-center gap-1">
                                                <Briefcase className="w-4 h-4" /> {student.internships_count || 0}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <button
                                            onClick={() => viewProfile(student.id)}
                                            className="px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1"
                                        >
                                            <Eye className="w-4 h-4" />
                                            View Profile
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )
                }

                {/* Pagination */}
                <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                    <button
                        onClick={() => setPage(Math.max(1, page - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-50"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-gray-600">Page {page}</span>
                    <button
                        onClick={() => setPage(page + 1)}
                        disabled={students.length < 20}
                        className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-50"
                    >
                        Next
                    </button>
                </div>
            </div >

            {/* Student Profile Modal */}
            {
                selectedStudent && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className={`bg-white rounded-xl shadow-xl w-full max-h-[90vh] overflow-hidden flex flex-col transition-all duration-300 ${viewMode === 'full' ? 'max-w-7xl h-[90vh]' : 'max-w-3xl'}`}>
                            {/* Header */}
                            <div className="p-6 border-b flex items-start justify-between bg-gradient-to-r from-emerald-500 to-teal-600 text-white">
                                <div className="flex items-center gap-6">
                                    {selectedStudent.profile_photo_url ? (
                                        <SecureImage
                                            path={selectedStudent.profile_photo_url}
                                            alt={selectedStudent.name}
                                            className="w-24 h-24 rounded-full object-cover border-4 border-white/30 shadow-lg"
                                        />
                                    ) : (
                                        <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-3xl border-4 border-white/30 shadow-lg">
                                            {selectedStudent.name.charAt(0)}
                                        </div>
                                    )}
                                    <div>
                                        <h2 className="text-2xl font-bold">{selectedStudent.name}</h2>
                                        <p className="text-emerald-100">{selectedStudent.registration_number}</p>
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
                                        {/* Summary View */}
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
                                                <a href={selectedStudent.github_url} target="_blank" className="px-3 py-2 border border-gray-200 rounded-lg text-sm flex items-center gap-2 hover:bg-gray-50">
                                                    <Github className="w-4 h-4" /> GitHub
                                                </a>
                                            )}
                                            {selectedStudent.linkedin_url && (
                                                <a href={selectedStudent.linkedin_url} target="_blank" className="px-3 py-2 border border-gray-200 rounded-lg text-sm flex items-center gap-2 hover:bg-gray-50">
                                                    <Linkedin className="w-4 h-4" /> LinkedIn
                                                </a>
                                            )}
                                            {selectedStudent.resume_url && (
                                                <button onClick={() => handleViewDocument(selectedStudent.resume_url)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm flex items-center gap-2 hover:bg-gray-50">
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
                            <div className="p-4 border-t flex justify-between bg-gray-50">
                                <div>
                                    {viewMode === 'summary' ? (
                                        <button
                                            onClick={() => setViewMode('full')}
                                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2"
                                        >
                                            <Eye className="w-4 h-4" /> View Full Details
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setViewMode('summary')}
                                            className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-100 flex items-center gap-2"
                                        >
                                            <ChevronLeft className="w-4 h-4" /> Back to Summary
                                        </button>
                                    )}
                                </div>
                                <button onClick={() => setSelectedStudent(null)} className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-100">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Loading Profile Overlay */}
            {
                loadingProfile && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl p-8 text-center">
                            <div className="animate-spin w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading profile...</p>
                        </div>
                    </div>
                )
            }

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
                                                        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isExpanded ? '' : '-rotate-90'}`} />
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
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'hover:bg-gray-100 text-gray-700'
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <section.icon className="w-4 h-4" />
                                    <span className="font-medium">{section.label}</span>
                                </div>
                                {section.subsections && (
                                    expandedSections.includes(section.key)
                                        ? <FiChevronDown className="w-3 h-3" />
                                        : <FiChevronRight className="w-3 h-3" />
                                )}
                            </button>
                            {section.subsections && expandedSections.includes(section.key) && (
                                <div className="ml-6 mb-1">
                                    {section.subsections.map(sub => (
                                        <button
                                            key={sub.key}
                                            onClick={() => setActiveSection(sub.key)}
                                            className={`w-full text-left px-3 py-1.5 rounded-lg mb-0.5 text-xs transition-all ${activeSection === sub.key
                                                ? 'bg-emerald-100 text-emerald-700 font-medium'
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
                {activeSection === 'basic' && <BasicDetailsSection profile={profile} />}
                {activeSection === 'academic' && <AcademicSection profile={profile} />}
                {activeSection === 'internships' && <InternshipsSection profile={profile} />}
                {activeSection === 'skills' && <SkillsSection profile={profile} />}
                {activeSection === 'languages' && <LanguagesSection profile={profile} />}
                {activeSection === 'projects' && <ProjectsSection profile={profile} />}
                {activeSection === 'awards' && <AwardsSection profile={profile} />}
                {activeSection === 'certifications' && <CertificationsSection profile={profile} />}
                {activeSection === 'competitions' && <CompetitionsSection profile={profile} />}
                {activeSection === 'olympiads' && <OlympiadsSection profile={profile} />}
                {activeSection === 'patents' && <PatentsSection profile={profile} />}
                {activeSection === 'publications' && <PublicationsSection profile={profile} />}
                {activeSection === 'extracurricular' && <ExtracurricularSection profile={profile} />}
                {activeSection === 'resume' && <ResumeSection profile={profile} />}
            </main>
        </div>
    );
}

// Section Components
function BasicDetailsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FiUser className="w-5 h-5 text-emerald-600" /> Basic Details
            </h2>
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Name</p><p className="font-medium">{profile.name}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Registration Number</p><p className="font-medium">{profile.registration_number}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Email</p><p className="font-medium">{profile.email}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Phone</p><p className="font-medium">{profile.phone || '-'}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Course</p><p className="font-medium">{profile.course}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Branch</p><p className="font-medium">{profile.branch}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Batch</p><p className="font-medium">{profile.batch || '-'}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Gender</p><p className="font-medium">{profile.gender || '-'}</p></div>
            </div>
        </div>
    );
}

function AcademicSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" /> Education Details
            </h2>
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">CGPA</p><p className="font-medium text-emerald-600">{profile.cgpa?.toFixed(2) || '-'}</p></div>
                <div className="p-4 bg-white rounded-lg border"><p className="text-sm text-gray-500">Active Backlogs</p><p className="font-medium">{profile.active_backlogs || 0}</p></div>
            </div>
            {profile.education_10th && (
                <div className="p-4 bg-white rounded-lg border">
                    <h3 className="font-semibold mb-3">10th Education</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><span className="text-gray-500">Percentage:</span> <span className="font-medium">{profile.education_10th.percentage}%</span></div>
                        <div><span className="text-gray-500">Board:</span> <span className="font-medium">{profile.education_10th.board}</span></div>
                        <div><span className="text-gray-500">Year:</span> <span className="font-medium">{profile.education_10th.passing_year}</span></div>
                        <div><span className="text-gray-500">School:</span> <span className="font-medium">{profile.education_10th.school_name}</span></div>
                    </div>
                    {profile.education_10th.marksheet_url && (
                        <div className="mt-3 pt-3 border-t">
                            <button onClick={() => handleViewDocument(profile.education_10th.marksheet_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                <ExternalLink className="w-4 h-4" /> View 10th Marksheet
                            </button>
                        </div>
                    )}
                </div>
            )}
            {profile.education_12th && (
                <div className="p-4 bg-white rounded-lg border">
                    <h3 className="font-semibold mb-3">12th Education</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><span className="text-gray-500">Percentage:</span> <span className="font-medium">{profile.education_12th.percentage}%</span></div>
                        <div><span className="text-gray-500">Board:</span> <span className="font-medium">{profile.education_12th.board}</span></div>
                        <div><span className="text-gray-500">Year:</span> <span className="font-medium">{profile.education_12th.passing_year}</span></div>
                        <div><span className="text-gray-500">Stream:</span> <span className="font-medium">{profile.education_12th.stream}</span></div>
                    </div>
                    {profile.education_12th.marksheet_url && (
                        <div className="mt-3 pt-3 border-t">
                            <button onClick={() => handleViewDocument(profile.education_12th.marksheet_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                <ExternalLink className="w-4 h-4" /> View 12th Marksheet
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function InternshipsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-emerald-600" /> Internships & Work Experience
            </h2>
            {profile.internships?.length > 0 ? (
                <div className="space-y-3">
                    {profile.internships.map((int, i) => (
                        <div key={i} className="p-4 bg-white rounded-lg border">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-semibold text-gray-900">{int.role}</p>
                                    <p className="text-gray-600">{int.company}</p>
                                    <p className="text-sm text-gray-500">{int.start_date} - {int.end_date || 'Present'}</p>
                                </div>
                                {int.certificate_url && (
                                    <button onClick={() => handleViewDocument(int.certificate_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Certificate
                                    </button>
                                )}
                            </div>
                            {int.description && <p className="text-sm text-gray-600 mt-2">{int.description}</p>}
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No internships added</p>}
        </div>
    );
}

function SkillsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Code className="w-5 h-5 text-emerald-600" /> Technical Skills
            </h2>
            {profile.skills?.length > 0 ? (
                <div className="space-y-2">
                    {profile.skills.map((skill, i) => (
                        <div key={i} className="p-3 bg-blue-50 rounded-lg border border-blue-200 flex items-center justify-between">
                            <div>
                                <span className="font-medium">{skill.name}</span>
                                <span className="text-sm text-blue-600 ml-2">({skill.proficiency})</span>
                            </div>
                            {skill.certificate_url && (
                                <button onClick={() => handleViewDocument(skill.certificate_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                    <ExternalLink className="w-4 h-4" /> View Certificate
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No skills added</p>}
        </div>
    );
}

function LanguagesSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Languages</h2>
            {profile.languages?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                    {profile.languages.map((lang, i) => (
                        <span key={i} className="px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm">
                            {lang.name} ({lang.proficiency})
                        </span>
                    ))}
                </div>
            ) : <p className="text-gray-500">No languages added</p>}
        </div>
    );
}

function ProjectsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FiLayers className="w-5 h-5 text-emerald-600" /> Projects
            </h2>
            {profile.projects?.length > 0 ? (
                <div className="space-y-3">
                    {profile.projects.map((project, i) => (
                        <div key={i} className="p-4 bg-white rounded-lg border">
                            <p className="font-semibold text-gray-900">{project.title}</p>
                            <p className="text-sm text-gray-500">{project.domain}</p>
                            {project.tech_stack && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {project.tech_stack.map((tech, j) => (
                                        <span key={j} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">{tech}</span>
                                    ))}
                                </div>
                            )}
                            {project.description && <p className="text-sm text-gray-600 mt-2">{project.description}</p>}
                            <div className="flex flex-wrap gap-3 mt-3">
                                {project.github_url && (
                                    <a href={project.github_url} target="_blank" className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <Github className="w-4 h-4" /> View GitHub
                                    </a>
                                )}
                                {project.screenshots && project.screenshots.length > 0 && (
                                    <div className="flex gap-2 mt-2 overflow-x-auto">
                                        {project.screenshots.map((url, j) => (
                                            <button key={j} onClick={() => handleViewDocument(url)}>
                                                <SecureImage path={url} alt="Screenshot" className="h-16 w-24 object-cover rounded border hover:opacity-80" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No projects added</p>}
        </div>
    );
}

function AwardsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" /> Awards & Recognition
            </h2>
            {profile.awards?.length > 0 ? (
                <div className="space-y-2">
                    {profile.awards.map((award, i) => (
                        <div key={i} className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{award.title}</p>
                                    {award.issuer && <p className="text-sm text-gray-500">{award.issuer}</p>}
                                </div>
                                {award.proof_url && (
                                    <button onClick={() => handleViewDocument(award.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Proof
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No awards added</p>}
        </div>
    );
}

function CertificationsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Certifications</h2>
            {profile.certifications?.length > 0 ? (
                <div className="space-y-2">
                    {profile.certifications.map((cert, i) => (
                        <div key={i} className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{cert.name}</p>
                                    <p className="text-sm text-gray-500">{cert.issuer}</p>
                                </div>
                                <div className="flex gap-3">
                                    {cert.credential_url && (
                                        <a href={cert.credential_url} target="_blank" className="text-purple-600 hover:underline text-sm flex items-center gap-1">
                                            <ExternalLink className="w-4 h-4" /> Credential
                                        </a>
                                    )}
                                    {cert.certificate_url && (
                                        <button onClick={() => handleViewDocument(cert.certificate_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                            <ExternalLink className="w-4 h-4" /> Certificate
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No certifications added</p>}
        </div>
    );
}

function CompetitionsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Competitions</h2>
            {profile.competitions?.length > 0 ? (
                <div className="space-y-2">
                    {profile.competitions.map((comp, i) => (
                        <div key={i} className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{comp.name}</p>
                                    <p className="text-sm text-gray-500">Rank: {comp.rank}</p>
                                </div>
                                {comp.proof_url && (
                                    <button onClick={() => handleViewDocument(comp.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Proof
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No competitions added</p>}
        </div>
    );
}

function OlympiadsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Olympiads & Tests</h2>
            {profile.olympiads?.length > 0 ? (
                <div className="space-y-2">
                    {profile.olympiads.map((oly, i) => (
                        <div key={i} className="p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{oly.name}</p>
                                    <p className="text-sm text-gray-500">Score: {oly.score}</p>
                                </div>
                                {oly.proof_url && (
                                    <button onClick={() => handleViewDocument(oly.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Score Card
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No olympiads added</p>}
        </div>
    );
}

function PatentsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Patents</h2>
            {profile.patents?.length > 0 ? (
                <div className="space-y-2">
                    {profile.patents.map((patent, i) => (
                        <div key={i} className="p-3 bg-teal-50 rounded-lg border border-teal-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{patent.title}</p>
                                    {patent.status && <p className="text-sm text-gray-500">Status: {patent.status}</p>}
                                </div>
                                {patent.proof_url && (
                                    <button onClick={() => handleViewDocument(patent.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Document
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No patents added</p>}
        </div>
    );
}

function PublicationsSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Publications</h2>
            {profile.publications?.length > 0 ? (
                <div className="space-y-2">
                    {profile.publications.map((pub, i) => (
                        <div key={i} className="p-3 bg-rose-50 rounded-lg border border-rose-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{pub.title}</p>
                                    {pub.journal && <p className="text-sm text-gray-500">{pub.journal}</p>}
                                    {pub.doi && <p className="text-xs text-gray-400">DOI: {pub.doi}</p>}
                                </div>
                                {pub.proof_url && (
                                    <button onClick={() => handleViewDocument(pub.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Paper
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No publications added</p>}
        </div>
    );
}

function ExtracurricularSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FiStar className="w-5 h-5 text-emerald-600" /> Extra-curricular Activities
            </h2>
            {profile.extra_curricular?.length > 0 ? (
                <div className="space-y-2">
                    {profile.extra_curricular.map((activity, i) => (
                        <div key={i} className="p-3 bg-cyan-50 rounded-lg border border-cyan-200">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-medium">{activity.activity}</p>
                                    {activity.role && <p className="text-sm text-gray-500">Role: {activity.role}</p>}
                                </div>
                                {activity.proof_url && (
                                    <button onClick={() => handleViewDocument(activity.proof_url)} className="text-emerald-600 hover:underline text-sm flex items-center gap-1">
                                        <ExternalLink className="w-4 h-4" /> View Proof
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : <p className="text-gray-500">No extra-curricular activities added</p>}
        </div>
    );
}

function ResumeSection({ profile }: { profile: StudentProfile }) {
    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FiFileText className="w-5 h-5 text-emerald-600" /> Resume
            </h2>
            {profile.resume_url ? (
                <div className="p-4 bg-white rounded-lg border">
                    <button
                        onClick={() => handleViewDocument(profile.resume_url)}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 inline-flex items-center gap-2"
                    >
                        <ExternalLink className="w-4 h-4" /> View Resume
                    </button>
                </div>
            ) : <p className="text-gray-500">No resume uploaded</p>}
        </div>
    );
}
