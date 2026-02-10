'use client'
import { useState, useCallback, useEffect } from 'react'
import { Upload, FileSpreadsheet, Users, CheckCircle, AlertCircle, Download, X, UserPlus, Send, Eye, Clock, Trash2, Search } from 'lucide-react'
import { adminApi } from '@/lib/api'

interface UploadResult {
    status: string
    total: number
    valid: number
    duplicates: number
    errors: any[]
    preview: any[]
}

interface StudentForm {
    name: string
    email: string
    registration_number: string
    branch: string
    course: string
    mobile_number: string
    cgpa: string
}

const initialForm: StudentForm = {
    name: '',
    email: '',
    registration_number: '',
    branch: '',
    course: 'B.Tech',
    mobile_number: '',
    cgpa: ''
}

const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'CCE', 'AI&ML', 'DS', 'IoT']
const COURSES = ['B.Tech', 'M.Tech', 'BCA', 'MCA', 'MBA']

export default function StudentsPage() {
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [result, setResult] = useState<UploadResult | null>(null)
    const [processing, setProcessing] = useState(false)
    const [stats, setStats] = useState<any>(null)
    const [showAddModal, setShowAddModal] = useState(false)
    const [form, setForm] = useState<StudentForm>(initialForm)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [uploadHistory, setUploadHistory] = useState<any[]>([])

    // Manage Students State
    const [activeTab, setActiveTab] = useState<'onboarding' | 'manage'>('onboarding')
    const [students, setStudents] = useState<any[]>([])
    const [studentSearch, setStudentSearch] = useState('')
    const [loadingStudents, setLoadingStudents] = useState(false)

    // Pagination State
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(50)
    const [totalStudents, setTotalStudents] = useState(0)

    // Load activation stats on mount
    useEffect(() => {
        loadStats()
        loadUploadHistory()
    }, [])

    const loadStats = () => {
        adminApi.getActivationStatus().then((res) => setStats(res.data)).catch(console.error)
    }

    const loadUploadHistory = () => {
        adminApi.getUploadHistory(5).then((res) => setUploadHistory(res.data.uploads || [])).catch(console.error)
    }

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        const droppedFile = e.dataTransfer.files[0]
        if (droppedFile && (droppedFile.name.endsWith('.csv') || droppedFile.name.endsWith('.xlsx'))) {
            setFile(droppedFile)
        }
    }, [])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0]
        if (selected) setFile(selected)
    }

    const handlePreview = async () => {
        if (!file) return
        setUploading(true)
        try {
            const res = await adminApi.uploadStudents(file)
            setResult(res.data)
        } catch (err: any) {
            console.error(err)
        } finally {
            setUploading(false)
        }
    }

    const handleProcess = async () => {
        if (!file) return
        setProcessing(true)
        try {
            const res = await adminApi.processStudents(file)
            setResult(null)
            setFile(null)
            const stats = res.data
            setSuccess(`Processed ${stats.total_records} records. Saved: ${stats.created}, Failed: ${stats.failed}. Emails Sent: ${stats.email_results?.sent || 0}`)
            loadStats()
            loadUploadHistory()
        } catch (err) {
            console.error(err)
            setError('Failed to process file')
        } finally {
            setProcessing(false)
        }
    }

    const resetUpload = () => {
        setFile(null)
        setResult(null)
    }

    const handleFormChange = (field: keyof StudentForm, value: string) => {
        if (field === 'mobile_number') {
            // Only allow digits and max 10 chars
            const cleaning = value.replace(/\D/g, '').slice(0, 10)
            setForm(prev => ({ ...prev, [field]: cleaning }))
        } else {
            setForm(prev => ({ ...prev, [field]: value }))
        }
        setError('')
    }

    const handleAddStudent = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        // Validation
        if (form.mobile_number && form.mobile_number.length !== 10) {
            setError('Mobile number must be exactly 10 digits')
            return
        }

        setSubmitting(true)

        try {
            const res = await adminApi.addStudent(form)
            setSuccess(`Student ${form.name} added successfully! Activation link: ${res.data.activation_link}`)
            setForm(initialForm)
            loadStats()
            setTimeout(() => {
                setShowAddModal(false)
                setSuccess('')
            }, 3000)
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to add student')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDownloadTemplate = async () => {
        try {
            const res = await adminApi.downloadTemplate()
            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', 'student_upload_template.xlsx')
            document.body.appendChild(link)
            link.click()
            link.remove()
        } catch (err) {
            console.error('Failed to download template', err)
        }
    }

    const loadStudents = useCallback(async () => {
        setLoadingStudents(true)
        try {
            const skip = (page - 1) * pageSize
            const res = await adminApi.getStudents({
                search: studentSearch,
                skip,
                limit: pageSize
            })

            // Handle new response format { total, items } or fallback to array
            if (res.data.items) {
                setStudents(res.data.items)
                setTotalStudents(res.data.total)
            } else if (Array.isArray(res.data)) {
                setStudents(res.data)
                setTotalStudents(res.data.length)
            } else {
                setStudents([])
                setTotalStudents(0)
            }
        } catch (err) {
            console.error(err)
        } finally {
            setLoadingStudents(false)
        }
    }, [studentSearch, page, pageSize])

    useEffect(() => {
        if (activeTab === 'manage') {
            const timeout = setTimeout(loadStudents, 300)
            return () => clearTimeout(timeout)
        }
    }, [activeTab, studentSearch, page, pageSize, loadStudents])

    const handleDeleteStudent = async (id: string) => {
        if (!confirm('Are you sure you want to delete this student? All associated data will be removed.')) return
        try {
            await adminApi.deleteStudent(id)
            setSuccess('Student deleted successfully')
            loadStudents()
        } catch (err: any) {
            console.error(err)
            const msg = err.response?.data?.detail || 'Failed to delete student'
            alert(`Error: ${msg}`)
            setError(msg)
        }
    }

    return (
        <div className="p-8 bg-gray-50 min-h-screen">
            {/* Breadcrumb */}
            <div className="text-sm text-gray-500 mb-2">
                Admin / <span className="text-gray-900">Student Onboarding</span>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Student Onboarding & Bulk Upload</h1>
                    <p className="text-gray-500">Onboard your batch in seconds. Upload your master sheet and trigger invites.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <UserPlus className="w-4 h-4" />
                        Add Student
                    </button>
                    <button
                        onClick={handleDownloadTemplate}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <Download className="w-4 h-4" />
                        Download Excel Template
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b mb-6 border-gray-200">
                <button
                    className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${activeTab === 'onboarding'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                    onClick={() => setActiveTab('onboarding')}
                >
                    Onboarding & Upload
                </button>
                <button
                    className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${activeTab === 'manage'
                        ? 'border-indigo-600 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                    onClick={() => setActiveTab('manage')}
                >
                    Manage Students
                </button>
            </div>

            {activeTab === 'onboarding' ? (
                <>
                    {/* Main Content Grid */}
                    <div className="grid grid-cols-2 gap-6 mb-8">
                        {/* Upload Section */}
                        <div className="card p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload File</h3>
                            <div
                                onDrop={handleDrop}
                                onDragOver={(e) => e.preventDefault()}
                                className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-primary-300 transition-colors bg-gray-50"
                            >
                                {file ? (
                                    <div className="flex items-center justify-center gap-4">
                                        <FileSpreadsheet className="w-10 h-10 text-green-500" />
                                        <div className="text-left">
                                            <p className="font-medium text-gray-900">{file.name}</p>
                                            <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                                        </div>
                                        <button onClick={resetUpload} className="text-gray-400 hover:text-red-500 ml-2">
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                                            <Upload className="w-6 h-6 text-primary-500" />
                                        </div>
                                        <p className="text-gray-600 mb-1">Drop files here or click to browse</p>
                                        <p className="text-sm text-gray-400 mb-4">Supports CSV, XLS, XLSX (Max 10MB)</p>
                                        <label className="btn-primary cursor-pointer inline-block">
                                            Browse Files
                                            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} className="hidden" />
                                        </label>
                                    </>
                                )}
                            </div>

                            {file && !result && (
                                <div className="mt-4 flex justify-end">
                                    <button onClick={handlePreview} disabled={uploading} className="btn-primary">
                                        {uploading ? 'Validating...' : 'Validate & Preview'}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Preview Section */}
                        <div className="card p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-gray-900">
                                    Review Data Preview {result?.preview?.length ? `(${result.total} Records)` : ''}
                                </h3>
                                {result && (
                                    <div className="flex gap-2">
                                        <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                                            {result.valid} Valid
                                        </span>
                                        {result.errors.length > 0 && (
                                            <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded">
                                                {result.errors.length} Errors
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {!result ? (
                                success ? (
                                    <div className="text-center py-12">
                                        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">Upload Complete!</h3>
                                        <p className="text-gray-600 mb-6 px-4">{success}</p>
                                        <button
                                            onClick={() => setSuccess('')}
                                            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                                        >
                                            Upload Another
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-gray-400">
                                        <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                        <p>Upload a file to preview data</p>
                                    </div>
                                )
                            ) : (
                                <div className="space-y-6">
                                    {/* Error Section */}
                                    {result.errors && result.errors.length > 0 && (
                                        <div className="bg-red-50 border border-red-100 rounded-lg p-4">
                                            <div className="flex items-center gap-2 text-red-800 font-medium mb-2">
                                                <AlertCircle className="w-4 h-4" />
                                                Found {result.errors.length} Errors
                                            </div>
                                            <div className="max-h-40 overflow-y-auto text-sm text-red-600 space-y-1">
                                                {result.errors.map((e: any, i: number) => (
                                                    <div key={i}>
                                                        Row {e.row}: {Array.isArray(e.errors) ? e.errors.join(', ') : e.error}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Preview Section - Only if valid records exist */}
                                    {result.valid > 0 && (
                                        <>
                                            <div className="flex items-center justify-between mb-3 px-1">
                                                <p className="text-sm font-medium text-green-700">
                                                    <CheckCircle className="w-4 h-4 inline mr-2" />
                                                    Ready to onboard {result.valid} students. Uploaded data is valid.
                                                </p>
                                            </div>

                                            <div className="border rounded-lg overflow-hidden mb-4 max-h-64 overflow-y-auto">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50 sticky top-0">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">REG NO</th>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">NAME</th>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">BRANCH</th>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">EMAIL</th>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">MOBILE</th>
                                                            <th className="px-3 py-2 text-left font-medium text-gray-600">CGPA</th>
                                                            <th className="px-3 py-2 text-center font-medium text-gray-600">STATUS</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y">
                                                        {result.preview?.map((student: any, i: number) => (
                                                            <tr key={i} className="hover:bg-gray-50">
                                                                <td className="px-3 py-2 font-medium">{student.registration_number}</td>
                                                                <td className="px-3 py-2">{student.name}</td>
                                                                <td className="px-3 py-2">{student.branch}</td>
                                                                <td className="px-3 py-2 text-gray-500 truncate max-w-[150px]">{student.email}</td>
                                                                <td className="px-3 py-2">{student.phone || '-'}</td>
                                                                <td className="px-3 py-2">{student.cgpa || '-'}</td>
                                                                <td className="px-3 py-2 text-center">
                                                                    <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                            <button
                                                onClick={handleProcess}
                                                disabled={processing}
                                                className="btn-primary w-full flex items-center justify-center gap-2"
                                            >
                                                <Send className="w-4 h-4" />
                                                {processing ? 'Processing...' : `Process & Send Invites to ${result.valid} Students`}
                                            </button>
                                        </>
                                    )}

                                    {/* Zero valid records state */}
                                    {result.valid === 0 && (
                                        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-dashed">
                                            <p>No valid records to process.</p>
                                            <p className="text-xs mt-1">Please fix the above errors and try again.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Activation Status */}
                    <div className="card p-6 mb-8">
                        <h3 className="text-lg font-semibold text-gray-900 mb-6">Current Activation Status</h3>
                        <div className="grid grid-cols-3 gap-6">
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-gray-600 text-sm">Activation Sent</span>
                                    <Send className="w-5 h-5 text-primary-500" />
                                </div>
                                <p className="text-3xl font-bold text-gray-900">{stats?.total || 0}</p>
                                <p className="text-sm text-gray-500 mt-1">{stats?.activation_rate || 0}% of total batch</p>
                            </div>

                            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-gray-600 text-sm">Profile Activated</span>
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                </div>
                                <p className="text-3xl font-bold text-gray-900">{stats?.activated || 0}</p>
                                <p className="text-sm text-gray-500 mt-1">{stats?.activated && stats?.total ? Math.round((stats.activated / stats.total) * 100) : 0}% conversion rate</p>
                            </div>

                            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-gray-600 text-sm">Pending Activation</span>
                                    <Clock className="w-5 h-5 text-yellow-500" />
                                </div>
                                <p className="text-3xl font-bold text-gray-900">{stats?.pending || 0}</p>
                                <p className="text-sm text-gray-500 mt-1">Reminders scheduled in 2 days</p>
                            </div>
                        </div>
                    </div>

                    {/* Recent Upload History */}
                    <div className="card p-6 mb-8">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold text-gray-900">Recent Upload History</h3>
                            <button className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                                View All History
                            </button>
                        </div>

                        {uploadHistory.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">UPLOAD DATE</th>
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">FILE NAME</th>
                                            <th className="px-4 py-3 text-center font-medium text-gray-500">TOTAL RECORDS</th>
                                            <th className="px-4 py-3 text-center font-medium text-gray-500">STATUS</th>
                                            <th className="px-4 py-3 text-center font-medium text-gray-500">ACTION</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {uploadHistory.map((upload: any) => (
                                            <tr key={upload.id} className="hover:bg-gray-50">
                                                <td className="px-4 py-3 text-gray-600">
                                                    {new Date(upload.created_at).toLocaleDateString('en-US', {
                                                        month: 'short',
                                                        day: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </td>
                                                <td className="px-4 py-3 font-medium text-gray-900">{upload.filename}</td>
                                                <td className="px-4 py-3 text-center">{upload.total_records}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${upload.status === 'completed'
                                                        ? 'bg-green-100 text-green-700'
                                                        : upload.status === 'failed'
                                                            ? 'bg-red-100 text-red-700'
                                                            : 'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {upload.status === 'completed' ? 'Completed' :
                                                            upload.status === 'failed' ? 'Failed (Column Mismatch)' :
                                                                'Processing'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <button className="text-gray-400 hover:text-primary-500">
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-400">
                                <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>No upload history yet</p>
                            </div>
                        )}
                    </div>

                </>
            ) : (
                <div className="card p-6">
                    <div className="flex justify-between items-center mb-6">
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search students..."
                                value={studentSearch}
                                onChange={(e) => setStudentSearch(e.target.value)}
                                className="pl-10 input-field text-sm"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-gray-600">Reg No</th>
                                    <th className="px-4 py-3 text-left font-medium text-gray-600">Branch</th>
                                    <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
                                    <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                                    <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {loadingStudents ? (
                                    <tr><td colSpan={6} className="text-center py-8 text-gray-500">Loading...</td></tr>
                                ) : students.length === 0 ? (
                                    <tr><td colSpan={6} className="text-center py-8 text-gray-500">No students found</td></tr>
                                ) : (
                                    students.map((student) => (
                                        <tr key={student.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-medium text-gray-900">{student.name}</td>
                                            <td className="px-4 py-3 text-gray-600">{student.registration_number}</td>
                                            <td className="px-4 py-3 text-gray-600">{student.branch}</td>
                                            <td className="px-4 py-3 text-gray-600">{student.email}</td>
                                            <td className="px-4 py-3">
                                                {student.is_active ?
                                                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">Active</span> :
                                                    <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs">Pending</span>
                                                }
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    onClick={() => handleDeleteStudent(student.id)}
                                                    className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                                                    title="Delete Student"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Controls */}
                    <div className="flex items-center justify-between mt-4 px-2">
                        <div className="text-sm text-gray-500">
                            Showing {Math.min((page - 1) * pageSize + 1, totalStudents)} to {Math.min(page * pageSize, totalStudents)} of {totalStudents} students
                        </div>
                        <div className="flex items-center gap-2">
                            <select
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value))
                                    setPage(1)
                                }}
                                className="border border-gray-300 rounded text-sm p-1"
                            >
                                <option value="20">20 per page</option>
                                <option value="50">50 per page</option>
                                <option value="100">100 per page</option>
                            </select>
                            <div className="flex gap-1">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50 text-sm"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => setPage(p => p + 1)}
                                    disabled={page * pageSize >= totalStudents}
                                    className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50 text-sm"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Student Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Add Individual Student</h2>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {success ? (
                            <div className="text-center py-8">
                                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                                <p className="text-green-600 font-medium">{success}</p>
                            </div>
                        ) : (
                            <form onSubmit={handleAddStudent}>
                                {error && (
                                    <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">
                                        {error}
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={form.name}
                                            onChange={(e) => handleFormChange('name', e.target.value)}
                                            className="input-field"
                                            placeholder="Enter student name"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Registration Number <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={form.registration_number}
                                            onChange={(e) => handleFormChange('registration_number', e.target.value)}
                                            className="input-field"
                                            placeholder="e.g., 21102034"
                                            required
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Branch <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={form.branch}
                                                onChange={(e) => handleFormChange('branch', e.target.value)}
                                                className="input-field"
                                                required
                                            >
                                                <option value="">Select Branch</option>
                                                {BRANCHES.map(b => (
                                                    <option key={b} value={b}>{b}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Course <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={form.course}
                                                onChange={(e) => handleFormChange('course', e.target.value)}
                                                className="input-field"
                                                required
                                            >
                                                {COURSES.map(c => (
                                                    <option key={c} value={c}>{c}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Email <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={form.email}
                                            onChange={(e) => handleFormChange('email', e.target.value)}
                                            className="input-field"
                                            placeholder="student@muj.manipal.edu"
                                            required
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Mobile Number
                                            </label>
                                            <input
                                                type="tel"
                                                value={form.mobile_number}
                                                onChange={(e) => handleFormChange('mobile_number', e.target.value)}
                                                className="input-field"
                                                placeholder="9876543210"
                                                maxLength={10}
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Overall CGPA
                                            </label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                max="10"
                                                value={form.cgpa}
                                                onChange={(e) => handleFormChange('cgpa', e.target.value)}
                                                className="input-field"
                                                placeholder="e.g., 8.5"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowAddModal(false)}
                                        className="btn-secondary flex-1"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="btn-primary flex-1"
                                    >
                                        {submitting ? 'Adding...' : 'Add Student & Send Invite'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
