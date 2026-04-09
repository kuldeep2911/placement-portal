'use client'
import { useState, useEffect, useCallback } from 'react'
import {
    Zap, Search, Download, ChevronDown, ChevronRight, Award, Shield,
    X, SlidersHorizontal, RefreshCw, CheckCircle, AlertTriangle, Info,
    TrendingUp, BookOpen, Briefcase, Code, Star, ChevronUp
} from 'lucide-react'
import { adminApi } from '@/lib/api'

// ─── Types ──────────────────────────────────────────────────────────────────

interface Weights {
    skill_weight: number
    project_weight: number
    internship_weight: number
    academic_weight: number
    trust_weight: number
}

interface Candidate {
    id: string
    rank: number
    student_name: string
    registration_number: string
    branch: string
    course: string
    batch: string
    cgpa: number | null
    email: string
    phone: string
    total_score: number
    skill_score: number
    project_score: number
    internship_score: number
    academic_score: number
    trust_score: number
    status: string
    ai_recommendation: string
    ai_notes: string
    score_breakdown: Record<string, any>
    shortlisted_at: string | null
    selected_at: string | null
}

interface RankingData {
    total: number
    rankings: Candidate[]
    weights: Weights
}

// ─── Export Columns Config ───────────────────────────────────────────────────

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
        { key: 'project_score', label: 'Project Score' },
        { key: 'internship_score', label: 'Internship Score' },
        { key: 'academic_score', label: 'Academic Score' },
        { key: 'trust_score', label: 'Trust Score' },
        { key: 'ai_recommendation', label: 'AI Recommendation' },
    ],
}

// ─── Weight Feature Config ───────────────────────────────────────────────────

const WEIGHT_FEATURES = [
    {
        key: 'academic_weight' as keyof Weights,
        label: 'Academic Marks',
        description: 'CGPA, backlog count, 10th & 12th scores',
        icon: BookOpen,
        color: 'blue',
        gradient: 'from-blue-500 to-blue-600',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        text: 'text-blue-700',
        bar: 'bg-blue-500',
    },
    {
        key: 'skill_weight' as keyof Weights,
        label: 'Skills Match',
        description: 'Required & preferred skill alignment',
        icon: Zap,
        color: 'violet',
        gradient: 'from-violet-500 to-violet-600',
        bg: 'bg-violet-50',
        border: 'border-violet-200',
        text: 'text-violet-700',
        bar: 'bg-violet-500',
    },
    {
        key: 'internship_weight' as keyof Weights,
        label: 'Experience',
        description: 'Internships, roles, and duration',
        icon: Briefcase,
        color: 'amber',
        gradient: 'from-amber-500 to-amber-600',
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        text: 'text-amber-700',
        bar: 'bg-amber-500',
    },
    {
        key: 'project_weight' as keyof Weights,
        label: 'Projects',
        description: 'Project tech-stack relevance & evidence',
        icon: Code,
        color: 'emerald',
        gradient: 'from-emerald-500 to-emerald-600',
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        text: 'text-emerald-700',
        bar: 'bg-emerald-500',
    },
    {
        key: 'trust_weight' as keyof Weights,
        label: 'Profile Credibility',
        description: 'Trust score based on verified data',
        icon: Shield,
        color: 'rose',
        gradient: 'from-rose-500 to-rose-600',
        bg: 'bg-rose-50',
        border: 'border-rose-200',
        text: 'text-rose-700',
        bar: 'bg-rose-500',
    },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DEFAULT_WEIGHTS: Weights = {
    academic_weight: 15,
    skill_weight: 30,
    internship_weight: 20,
    project_weight: 25,
    trust_weight: 10,
}

const getRecommendationStyle = (rec: string) => {
    const map: Record<string, { cls: string; label: string }> = {
        highly_recommended: { cls: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: '⭐ Highly Recommended' },
        recommended: { cls: 'bg-blue-100 text-blue-700 border-blue-200', label: '✓ Recommended' },
        neutral: { cls: 'bg-gray-100 text-gray-600 border-gray-200', label: 'Neutral' },
        not_recommended: { cls: 'bg-red-100 text-red-700 border-red-200', label: '✗ Not Recommended' },
    }
    return map[rec] || map.neutral
}

const getStatusStyle = (status: string) => {
    const map: Record<string, string> = {
        enrolled: 'bg-blue-100 text-blue-700',
        shortlisted: 'bg-emerald-100 text-emerald-700',
        selected: 'bg-purple-100 text-purple-700',
        rejected: 'bg-red-100 text-red-700',
    }
    return map[status] || 'bg-gray-100 text-gray-600'
}

// ─── Weights Config Modal ────────────────────────────────────────────────────

function WeightsModal({
    jobId,
    initialWeights,
    onClose,
    onSaved,
}: {
    jobId: string
    initialWeights: Weights
    onClose: () => void
    onSaved: (weights: Weights) => void
}) {
    const [weights, setWeights] = useState<Weights>({ ...initialWeights })
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const total = Object.values(weights).reduce((a, b) => a + b, 0)
    const remaining = 100 - total
    const isValid = total === 100

    const handleChange = (key: keyof Weights, value: number) => {
        setWeights(prev => ({ ...prev, [key]: Math.max(0, Math.min(100, value)) }))
        setError('')
        setSuccess('')
    }

    const handleAutoBalance = () => {
        // Distribute remaining evenly into the smallest weights
        const keys = Object.keys(weights) as (keyof Weights)[]
        const balanced: Weights = { ...weights }
        const perFeature = Math.floor(100 / keys.length)
        let leftover = 100 - perFeature * keys.length
        keys.forEach((k, i) => {
            balanced[k] = perFeature + (i < leftover ? 1 : 0)
        })
        setWeights(balanced)
    }

    const handleReset = () => {
        setWeights({ ...DEFAULT_WEIGHTS })
        setError('')
        setSuccess('')
    }

    const handleSave = async () => {
        if (!isValid) {
            setError(`Weights must sum to exactly 100. Current total: ${total}`)
            return
        }
        setSaving(true)
        setError('')
        try {
            await adminApi.updateJobWeights(jobId, weights)
            setSuccess('Weights saved & rankings recalculated successfully!')
            setTimeout(() => {
                onSaved(weights)
                onClose()
            }, 1200)
        } catch (err: any) {
            setError(err?.response?.data?.detail || 'Failed to update weights. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-6 border-b flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center">
                            <SlidersHorizontal className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">Configure AI Ranking Weights</h3>
                            <p className="text-sm text-gray-500">Set importance of each factor. Total must equal 100%</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                    {/* Total indicator */}
                    <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-colors ${isValid ? 'bg-emerald-50 border-emerald-300' : remaining > 0 ? 'bg-amber-50 border-amber-300' : 'bg-red-50 border-red-300'}`}>
                        <div className="flex items-center gap-2">
                            {isValid ? (
                                <CheckCircle className="w-5 h-5 text-emerald-600" />
                            ) : (
                                <AlertTriangle className="w-5 h-5 text-amber-600" />
                            )}
                            <span className={`font-semibold text-sm ${isValid ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {isValid ? 'Weights are balanced ✓' : remaining > 0 ? `${remaining}% remaining to allocate` : `${Math.abs(remaining)}% over the limit`}
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`text-2xl font-bold ${isValid ? 'text-emerald-600' : remaining < 0 ? 'text-red-600' : 'text-amber-600'}`}>
                                {total}<span className="text-sm font-normal">/100</span>
                            </span>
                        </div>
                    </div>

                    {/* Combined weight bar */}
                    <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                        {WEIGHT_FEATURES.map((f) => (
                            <div
                                key={f.key}
                                className={`${f.bar} transition-all duration-300`}
                                style={{ width: `${weights[f.key]}%` }}
                                title={`${f.label}: ${weights[f.key]}%`}
                            />
                        ))}
                        {remaining > 0 && (
                            <div className="bg-gray-200 flex-1" title={`Unallocated: ${remaining}%`} />
                        )}
                    </div>
                    <div className="flex gap-3 flex-wrap">
                        {WEIGHT_FEATURES.map((f) => (
                            <div key={f.key} className="flex items-center gap-1.5 text-xs text-gray-600">
                                <div className={`w-2.5 h-2.5 rounded-full ${f.bar}`} />
                                {f.label}
                            </div>
                        ))}
                    </div>

                    {/* Feature sliders */}
                    <div className="space-y-3 pt-2">
                        {WEIGHT_FEATURES.map((f) => {
                            const Icon = f.icon
                            const val = weights[f.key]
                            return (
                                <div key={f.key} className={`p-4 rounded-xl border ${f.border} ${f.bg}`}>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${f.gradient} flex items-center justify-center`}>
                                                <Icon className="w-4 h-4 text-white" />
                                            </div>
                                            <div>
                                                <p className={`font-semibold text-sm ${f.text}`}>{f.label}</p>
                                                <p className="text-xs text-gray-500">{f.description}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleChange(f.key, val - 5)}
                                                className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors font-bold text-sm"
                                            >−</button>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    value={val}
                                                    onChange={(e) => handleChange(f.key, parseInt(e.target.value) || 0)}
                                                    className={`w-16 text-center font-bold text-lg rounded-lg border-2 ${f.border} bg-white ${f.text} py-1 outline-none focus:ring-2 focus:ring-offset-1`}
                                                />
                                                <span className={`absolute -right-5 top-1/2 -translate-y-1/2 text-sm font-semibold ${f.text}`}>%</span>
                                            </div>
                                            <button
                                                onClick={() => handleChange(f.key, val + 5)}
                                                className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors font-bold text-sm"
                                            >+</button>
                                        </div>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        value={val}
                                        onChange={(e) => handleChange(f.key, parseInt(e.target.value))}
                                        className="w-full h-2 appearance-none rounded-full cursor-pointer accent-violet-600"
                                        style={{ background: `linear-gradient(to right, var(--tw-gradient-stops, #7c3aed) ${val}%, #e5e7eb ${val}%)` }}
                                    />
                                </div>
                            )
                        })}
                    </div>

                    {/* Error / Success */}
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
                            <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            {success}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t bg-gray-50 rounded-b-2xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleReset}
                            className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors"
                        >
                            Reset to Defaults
                        </button>
                        <button
                            onClick={handleAutoBalance}
                            className="px-3 py-2 text-sm text-indigo-600 hover:text-indigo-800 border border-indigo-200 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors"
                        >
                            Auto-Balance
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors">
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !isValid}
                            className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-lg hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-sm"
                        >
                            {saving ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    Recalculating...
                                </>
                            ) : (
                                <>
                                    <Zap className="w-4 h-4" />
                                    Save & Recalculate Rankings
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ─── Score Breakdown Row ─────────────────────────────────────────────────────

function ScoreBar({ label, score, weight, color }: { label: string; score: number; weight: number; color: string }) {
    const weighted = (score * weight) / 100
    return (
        <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500 w-28 flex-shrink-0 text-right">{label}</span>
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${score}%` }} />
            </div>
            <span className="font-mono text-gray-700 w-12 text-right">{score.toFixed(1)}</span>
            <span className="text-gray-400 w-6 text-center">×</span>
            <span className="font-mono text-gray-500 w-8">{weight}%</span>
            <span className="font-mono font-semibold text-gray-800 w-10 text-right">{weighted.toFixed(1)}</span>
        </div>
    )
}

// ─── Export Modal ────────────────────────────────────────────────────────────

function ExportModal({
    jobId,
    onClose,
}: {
    jobId: string
    onClose: () => void
}) {
    const [exportColumns, setExportColumns] = useState<string[]>([
        'registration_number', 'name', 'branch', 'cgpa', 'total_score', 'skill_score', 'ai_recommendation', 'status'
    ])
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(EXPORT_COLUMNS)))
    const [exporting, setExporting] = useState(false)

    const toggleColumn = (key: string) => {
        setExportColumns(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        )
    }
    const toggleCategory = (cat: string) => {
        setExpandedCategories(prev => {
            const s = new Set(prev)
            s.has(cat) ? s.delete(cat) : s.add(cat)
            return s
        })
    }

    const handleExport = async () => {
        if (exportColumns.length === 0) { alert('Please select at least one column.'); return }
        setExporting(true)
        try {
            const res = await adminApi.exportShortlist(jobId, exportColumns, 'xlsx')
            const url = URL.createObjectURL(res.data)
            const a = document.createElement('a')
            a.href = url
            a.download = 'rankings.xlsx'
            a.click()
            onClose()
        } catch (err) {
            console.error(err)
        } finally {
            setExporting(false)
        }
    }

    const getLabel = (key: string) => {
        for (const cols of Object.values(EXPORT_COLUMNS)) {
            const c = cols.find(c => c.key === key)
            if (c) return c.label
        }
        return key
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col">
                <div className="p-5 border-b flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900">Export Rankings</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-5 overflow-y-auto flex-1 space-y-4">
                    {/* Selected chips */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-semibold text-gray-700">Selected Columns ({exportColumns.length})</span>
                            <button onClick={() => setExportColumns([])} className="text-xs text-red-500 hover:text-red-700">Clear All</button>
                        </div>
                        {exportColumns.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {exportColumns.map((key, i) => (
                                    <div key={key} className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200 rounded-full text-sm">
                                        <span className="text-indigo-400 font-mono text-xs">{i + 1}.</span>
                                        <span className="text-indigo-800">{getLabel(key)}</span>
                                        <button onClick={() => toggleColumn(key)} className="text-indigo-400 hover:text-red-500">
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-400 italic">Click columns below to add them</p>
                        )}
                    </div>

                    {/* Available columns */}
                    <div className="border-t pt-4 space-y-2">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-semibold text-gray-700">Available Columns</span>
                            <button
                                onClick={() => setExportColumns(Object.values(EXPORT_COLUMNS).flat().map(c => c.key))}
                                className="text-xs text-indigo-600 hover:text-indigo-800"
                            >
                                Select All
                            </button>
                        </div>
                        {Object.entries(EXPORT_COLUMNS).map(([cat, cols]) => {
                            const isExpanded = expandedCategories.has(cat)
                            return (
                                <div key={cat} className="border rounded-xl overflow-hidden">
                                    <button
                                        onClick={() => toggleCategory(cat)}
                                        className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-2">
                                            {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
                                            <span className="font-medium text-sm text-gray-700">{cat}</span>
                                            <span className="text-xs text-gray-400">
                                                ({cols.filter(c => exportColumns.includes(c.key)).length}/{cols.length})
                                            </span>
                                        </div>
                                    </button>
                                    {isExpanded && (
                                        <div className="p-3 border-t grid grid-cols-2 gap-2">
                                            {cols.map(col => {
                                                const sel = exportColumns.includes(col.key)
                                                return (
                                                    <button
                                                        key={col.key}
                                                        onClick={() => toggleColumn(col.key)}
                                                        className={`flex items-center justify-between p-2 rounded-lg border text-sm text-left transition-colors ${sel ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                                                    >
                                                        <span>{col.label}</span>
                                                        {sel && <span className="text-xs bg-indigo-200 text-indigo-700 px-1.5 rounded-full">#{exportColumns.indexOf(col.key) + 1}</span>}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="p-4 border-t bg-gray-50 rounded-b-2xl flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-lg bg-white hover:bg-gray-50">Cancel</button>
                    <button
                        onClick={handleExport}
                        disabled={exporting || exportColumns.length === 0}
                        className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                    >
                        <Download className="w-4 h-4" />
                        {exporting ? 'Exporting...' : `Export ${exportColumns.length} Columns`}
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Main Rankings Page ──────────────────────────────────────────────────────

export default function RankingsPage() {
    const [jobs, setJobs] = useState<any[]>([])
    const [selectedJob, setSelectedJob] = useState<string>('')
    const [data, setData] = useState<RankingData | null>(null)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(false)
    const [search, setSearch] = useState('')
    const [expandedId, setExpandedId] = useState<string | null>(null)
    const [showWeightsModal, setShowWeightsModal] = useState(false)
    const [showExportModal, setShowExportModal] = useState(false)

    useEffect(() => {
        adminApi.listJobs().then((res) => {
            setJobs(res.data)
            if (res.data.length > 0) setSelectedJob(res.data[0].id)
        })
    }, [])

    useEffect(() => {
        if (selectedJob) loadRankings()
    }, [selectedJob])

    const loadRankings = useCallback(async () => {
        setLoading(true)
        setSelectedIds(new Set())
        try {
            const res = await adminApi.getRankings(selectedJob)
            setData(res.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [selectedJob])

    const handleShortlist = async () => {
        if (selectedIds.size === 0) return
        await adminApi.shortlist(selectedJob, Array.from(selectedIds))
        loadRankings()
        setSelectedIds(new Set())
    }

    const toggleSelect = (id: string) => {
        setSelectedIds(prev => {
            const s = new Set(prev)
            s.has(id) ? s.delete(id) : s.add(id)
            return s
        })
    }

    const toggleExpand = (id: string) => {
        setExpandedId(prev => (prev === id ? null : id))
    }

    const filteredCandidates = data?.rankings.filter(c =>
        c.student_name.toLowerCase().includes(search.toLowerCase()) ||
        c.registration_number.toLowerCase().includes(search.toLowerCase())
    ) || []

    const currentWeights = data?.weights || DEFAULT_WEIGHTS

    // Stat cards
    const statCards = data ? [
        { label: 'Total Candidates', value: data.total, icon: TrendingUp, color: 'from-blue-500 to-blue-600' },
        {
            label: 'Ever Shortlisted',
            // Root-cause fix: count all who passed through shortlist
            // (shortlisted_at is set), not just current status='shortlisted'
            value: data.rankings.filter(r => r.shortlisted_at !== null && r.shortlisted_at !== undefined).length,
            icon: Award,
            color: 'from-emerald-500 to-emerald-600'
        },
        {
            label: 'Avg Score',
            value: data.rankings.length
                ? (data.rankings.reduce((a, r) => a + r.total_score, 0) / data.rankings.length).toFixed(1)
                : '—',
            icon: Star,
            color: 'from-amber-500 to-amber-600'
        },
        {
            label: 'Highly Recommended',
            value: data.rankings.filter(r => r.ai_recommendation === 'highly_recommended').length,
            icon: Zap,
            color: 'from-violet-500 to-violet-600'
        },
    ] : []

    return (
        <div className="p-6 lg:p-8 space-y-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center">
                            <Zap className="w-5 h-5 text-white" />
                        </div>
                        AI Ranking Engine
                    </h1>
                    <p className="text-gray-500 mt-1">Explainable, JD-based candidate rankings with configurable weights</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowExportModal(true)}
                        disabled={!data}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-40 transition-all shadow-sm"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </button>
                    <button
                        onClick={() => setShowWeightsModal(true)}
                        disabled={!selectedJob}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-indigo-700 border border-indigo-200 rounded-xl bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 transition-all shadow-sm"
                    >
                        <SlidersHorizontal className="w-4 h-4" />
                        Configure Weights
                    </button>
                    <button
                        onClick={handleShortlist}
                        disabled={selectedIds.size === 0}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl hover:from-indigo-700 hover:to-violet-700 disabled:opacity-40 transition-all shadow-sm"
                    >
                        <Award className="w-4 h-4" />
                        Shortlist ({selectedIds.size})
                    </button>
                </div>
            </div>

            {/* Job Selector + Search */}
            <div className="flex items-center gap-4">
                <div className="relative">
                    <select
                        value={selectedJob}
                        onChange={(e) => setSelectedJob(e.target.value)}
                        className="pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm bg-white shadow-sm appearance-none min-w-[320px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        <option value="">Select a job posting...</option>
                        {jobs.map(j => (
                            <option key={j.id} value={j.id}>
                                {j.title} at {j.company} ({j.status})
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
                <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search candidates..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm w-full bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
                <button
                    onClick={loadRankings}
                    disabled={loading || !selectedJob}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-600 border border-gray-200 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-40 transition-all shadow-sm"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-500' : ''}`} />
                    Refresh
                </button>
            </div>

            {/* Active Weights Display */}
            {data && (
                <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
                            Active Ranking Weights
                        </h3>
                        <button
                            onClick={() => setShowWeightsModal(true)}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                            Edit Weights →
                        </button>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                        {WEIGHT_FEATURES.map(f => (
                            <div key={f.key} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${f.border} ${f.bg}`}>
                                <f.icon className={`w-3.5 h-3.5 ${f.text}`} />
                                <span className={`text-xs font-medium ${f.text}`}>{f.label}</span>
                                <span className={`text-sm font-bold ${f.text}`}>{currentWeights[f.key]}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Stat Cards */}
            {statCards.length > 0 && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {statCards.map((s) => (
                        <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center flex-shrink-0`}>
                                <s.icon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                                <p className="text-xs text-gray-500">{s.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Rankings Table */}
            {loading ? (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mx-auto mb-4" />
                    <p className="font-medium text-gray-600">Calculating AI Rankings...</p>
                    <p className="text-sm text-gray-400 mt-1">Analysing skills, projects, academic scores & more</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="w-12 px-4 py-3">
                                    <input
                                        type="checkbox"
                                        className="rounded border-gray-300 accent-indigo-600"
                                        checked={filteredCandidates.length > 0 && selectedIds.size === filteredCandidates.length}
                                        onChange={e => {
                                            if (e.target.checked) setSelectedIds(new Set(filteredCandidates.map(c => c.id)))
                                            else setSelectedIds(new Set())
                                        }}
                                    />
                                </th>
                                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Rank</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Candidate</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Branch / CGPA</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Score</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Scores</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">AI Assessment</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-3 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {filteredCandidates.map(c => (
                                <>
                                    <tr
                                        key={c.id}
                                        onClick={() => toggleExpand(c.id)}
                                        className={`hover:bg-indigo-50/30 cursor-pointer transition-colors ${expandedId === c.id ? 'bg-indigo-50/50' : ''}`}
                                    >
                                        <td className="px-4 py-4" onClick={e => e.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(c.id)}
                                                onChange={() => toggleSelect(c.id)}
                                                className="rounded border-gray-300 accent-indigo-600"
                                            />
                                        </td>
                                        <td className="px-3 py-4">
                                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${c.rank === 1 ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-md' : c.rank === 2 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white' : c.rank === 3 ? 'bg-gradient-to-br from-orange-300 to-orange-400 text-white' : 'bg-gray-100 text-gray-600'}`}>
                                                {c.rank}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-gray-900 text-sm">{c.student_name}</p>
                                            <p className="text-xs text-gray-400 mt-0.5">{c.registration_number}</p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="text-sm text-gray-700 font-medium">{c.branch}</p>
                                            {c.cgpa !== null && (
                                                <p className="text-xs text-gray-500">CGPA: {c.cgpa.toFixed(2)}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-4 text-center">
                                            <div className="flex flex-col items-center gap-1">
                                                <span className={`text-xl font-bold ${c.total_score >= 75 ? 'text-emerald-600' : c.total_score >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                                                    {c.total_score.toFixed(1)}
                                                </span>
                                                <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${c.total_score >= 75 ? 'bg-emerald-500' : c.total_score >= 50 ? 'bg-amber-500' : 'bg-red-400'}`}
                                                        style={{ width: `${c.total_score}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-1.5 justify-center flex-wrap">
                                                {[
                                                    { label: 'S', score: c.skill_score, title: 'Skill', color: 'bg-violet-400' },
                                                    { label: 'P', score: c.project_score, title: 'Project', color: 'bg-emerald-400' },
                                                    { label: 'A', score: c.academic_score, title: 'Academic', color: 'bg-blue-400' },
                                                    { label: 'E', score: c.internship_score, title: 'Experience', color: 'bg-amber-400' },
                                                ].map(s => (
                                                    <div key={s.label} title={`${s.title}: ${s.score.toFixed(1)}`} className="flex flex-col items-center gap-0.5">
                                                        <div className="w-8 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                            <div className={`h-full ${s.color} rounded-full`} style={{ width: `${s.score}%` }} />
                                                        </div>
                                                        <span className="text-[10px] text-gray-400">{s.label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs border font-medium ${getRecommendationStyle(c.ai_recommendation).cls}`}>
                                                {getRecommendationStyle(c.ai_recommendation).label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-center">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusStyle(c.status)}`}>
                                                {c.status}
                                            </span>
                                        </td>
                                        <td className="px-3 py-4 text-gray-400">
                                            {expandedId === c.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                        </td>
                                    </tr>

                                    {/* Expandable Score Breakdown */}
                                    {expandedId === c.id && (
                                        <tr key={`${c.id}-breakdown`}>
                                            <td colSpan={9} className="bg-indigo-50/60 px-8 py-5 border-b border-indigo-100">
                                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                                    {/* Left: Score breakdown */}
                                                    <div>
                                                        <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                                                            <TrendingUp className="w-4 h-4 text-indigo-500" />
                                                            Score Breakdown
                                                        </h4>
                                                        <div className="bg-white rounded-xl border border-indigo-100 p-4 space-y-3">
                                                            <div className="flex items-center gap-3 text-xs text-gray-400 mb-1">
                                                                <span className="w-28 text-right">Component</span>
                                                                <span className="flex-1">Raw Score (0-100)</span>
                                                                <span className="w-12 text-right">Raw</span>
                                                                <span className="w-6"></span>
                                                                <span className="w-8">Wt.</span>
                                                                <span className="w-10 text-right">Points</span>
                                                            </div>
                                                            <ScoreBar label="Academic" score={c.academic_score} weight={currentWeights.academic_weight} color="bg-blue-400" />
                                                            <ScoreBar label="Skills" score={c.skill_score} weight={currentWeights.skill_weight} color="bg-violet-400" />
                                                            <ScoreBar label="Experience" score={c.internship_score} weight={currentWeights.internship_weight} color="bg-amber-400" />
                                                            <ScoreBar label="Projects" score={c.project_score} weight={currentWeights.project_weight} color="bg-emerald-400" />
                                                            <ScoreBar label="Trust Score" score={c.trust_score} weight={currentWeights.trust_weight} color="bg-rose-400" />
                                                            <div className="pt-2 border-t border-gray-100 flex justify-end items-center gap-2">
                                                                <span className="text-sm text-gray-500">Total:</span>
                                                                <span className="text-lg font-bold text-gray-900">{c.total_score.toFixed(2)}</span>
                                                                <span className="text-xs text-gray-400">/ 100</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Right: AI notes + contact */}
                                                    <div className="space-y-4">
                                                        <div>
                                                            <h4 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                                                                <Info className="w-4 h-4 text-indigo-500" />
                                                                AI Assessment Notes
                                                            </h4>
                                                            <div className="bg-white rounded-xl border border-indigo-100 p-4">
                                                                <p className="text-sm text-gray-700 leading-relaxed">
                                                                    {c.ai_notes || 'No additional notes available.'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-sm font-bold text-gray-800 mb-2">Contact</h4>
                                                            <div className="bg-white rounded-xl border border-indigo-100 p-4 space-y-1.5 text-sm">
                                                                <p className="text-gray-700"><span className="text-gray-400 mr-2">Email:</span>{c.email}</p>
                                                                {c.phone && <p className="text-gray-700"><span className="text-gray-400 mr-2">Phone:</span>{c.phone}</p>}
                                                                {c.batch && <p className="text-gray-700"><span className="text-gray-400 mr-2">Batch:</span>{c.batch}</p>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ))}
                        </tbody>
                    </table>
                    {filteredCandidates.length === 0 && !loading && (
                        <div className="p-16 text-center text-gray-400">
                            <Zap className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="font-medium">No candidates found.</p>
                            <p className="text-sm mt-1">Select a job with enrolled students to view rankings.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Modals */}
            {showWeightsModal && (
                <WeightsModal
                    jobId={selectedJob}
                    initialWeights={currentWeights}
                    onClose={() => setShowWeightsModal(false)}
                    onSaved={() => {
                        setShowWeightsModal(false)
                        loadRankings()
                    }}
                />
            )}
            {showExportModal && (
                <ExportModal
                    jobId={selectedJob}
                    onClose={() => setShowExportModal(false)}
                />
            )}
        </div>
    )
}
