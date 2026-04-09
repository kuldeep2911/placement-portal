'use client'
import { useState, useEffect, useCallback } from 'react'
import { analyticsApi } from '@/lib/api'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area, FunnelChart, Funnel, LabelList,
} from 'recharts'
import {
    Upload, FileText, Trash2, TrendingUp, Users, Briefcase, GraduationCap,
    AlertTriangle, CheckCircle, BarChart3, Download, RefreshCw, Zap,
    Award, Building2, BookOpen, ChevronRight, Activity, SlidersHorizontal,
    Clock, Target, ArrowUpRight, ChevronDown, X
} from 'lucide-react'

// ─── Palette ─────────────────────────────────────────────────────────────────

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#0ea5e9']

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (v: any, suffix = '') => (v !== undefined && v !== null ? `${v}${suffix}` : '—')

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ title, value, sub, icon: Icon, gradient, badge }: {
    title: string; value: any; sub?: string; icon: any; gradient: string; badge?: string
}) {
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0`}>
                <Icon className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
                    {badge && (
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex-shrink-0">
                            {badge}
                        </span>
                    )}
                </div>
                <p className="text-sm text-gray-500 mt-0.5">{title}</p>
                {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
            </div>
        </div>
    )
}

// ─── Section Shell ────────────────────────────────────────────────────────────

function Section({ title, icon: Icon, children, className = '' }: any) {
    return (
        <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${className}`}>
            <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-50">
                <Icon className="w-4 h-4 text-indigo-500" />
                <h3 className="font-bold text-gray-800 text-sm">{title}</h3>
            </div>
            <div className="p-6">{children}</div>
        </div>
    )
}

// ─── Placement Funnel ─────────────────────────────────────────────────────────

function PlacementFunnel({ funnel }: { funnel: any }) {
    if (!funnel) return null
    const stages = [
        { label: 'Applied', value: funnel.enrolled, color: 'bg-indigo-500', pct: 100 },
        { label: 'Shortlisted', value: funnel.shortlisted, color: 'bg-violet-500', pct: funnel.shortlist_rate },
        { label: 'Selected', value: funnel.selected, color: 'bg-emerald-500', pct: funnel.selection_rate },
        { label: 'Rejected', value: funnel.rejected, color: 'bg-red-400', pct: funnel.enrolled > 0 ? Math.round(funnel.rejected / funnel.enrolled * 100) : 0 },
    ]
    return (
        <div className="space-y-3">
            {stages.map((s) => (
                <div key={s.label}>
                    <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-gray-700">{s.label}</span>
                        <span className="font-bold text-gray-900">{s.value} <span className="text-gray-400 font-normal text-xs">({s.pct}%)</span></span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${s.color} rounded-full transition-all duration-700`} style={{ width: `${s.pct}%` }} />
                    </div>
                </div>
            ))}
        </div>
    )
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null
    return (
        <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
            <p className="font-semibold text-gray-800 mb-1">{label}</p>
            {payload.map((p: any) => (
                <p key={p.name} style={{ color: p.color }} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
                    {p.name}: <span className="font-bold ml-1">{p.value}{p.unit || ''}</span>
                </p>
            ))}
        </div>
    )
}

// ─── JD Upload Modal ──────────────────────────────────────────────────────────

function JDUploadModal({ onClose, onUploaded, year }: { onClose: () => void; onUploaded: () => void; year: number }) {
    const [title, setTitle] = useState('')
    const [company, setCompany] = useState('')
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')

    const handleUpload = async () => {
        if (!file || !title || !company) { setError('All fields are required.'); return }
        setUploading(true)
        try {
            await analyticsApi.uploadJobDescription(file, year, title, company)
            onUploaded()
            onClose()
        } catch {
            setError('Upload failed. Please try again.')
        } finally {
            setUploading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                <div className="p-5 border-b flex items-center justify-between">
                    <h3 className="font-bold text-gray-900">Upload Job Description</h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
                </div>
                <div className="p-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                        <input
                            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="e.g. Software Engineer"
                            value={title} onChange={e => setTitle(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                        <input
                            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="e.g. Google"
                            value={company} onChange={e => setCompany(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">JD File</label>
                        <label className="flex items-center gap-2 w-full border-2 border-dashed border-indigo-200 rounded-xl px-4 py-5 cursor-pointer hover:bg-indigo-50 transition-colors">
                            <Upload className="w-5 h-5 text-indigo-400" />
                            <span className="text-sm text-gray-600">
                                {file ? file.name : 'Choose .txt, .pdf, or .docx'}
                            </span>
                            <input type="file" className="hidden" accept=".txt,.pdf,.docx" onChange={e => setFile(e.target.files?.[0] || null)} />
                        </label>
                    </div>
                    {error && <p className="text-sm text-red-600 flex items-center gap-1"><AlertTriangle className="w-4 h-4" />{error}</p>}
                </div>
                <div className="p-4 border-t flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-200 rounded-xl bg-white hover:bg-gray-50">Cancel</button>
                    <button
                        onClick={handleUpload}
                        disabled={uploading}
                        className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                    >
                        {uploading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Analyzing...</> : <><Zap className="w-4 h-4" /> Upload & Analyze</>}
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ data }: { data: any }) {
    if (!data) return null
    const { dashboard, placement_funnel, branch_breakdown, top_companies, cgpa_distribution, skill_distribution, recent_activity } = data

    const kpis = [
        { title: 'Total Students', value: fmt(dashboard?.total_students), icon: Users, gradient: 'from-blue-500 to-blue-600' },
        { title: 'Active Jobs', value: fmt(dashboard?.active_jobs), icon: Briefcase, gradient: 'from-indigo-500 to-indigo-600' },
        { title: 'Avg Trust Score', value: fmt(dashboard?.avg_trust_score, '/100'), icon: Award, gradient: 'from-amber-500 to-amber-600' },
        { title: 'Placement Rate', value: fmt(placement_funnel?.selection_rate, '%'), icon: TrendingUp, gradient: 'from-emerald-500 to-emerald-600', badge: `${placement_funnel?.selected || 0} students` },
    ]

    return (
        <div className="space-y-6">
            {/* KPI row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {kpis.map(k => <StatCard key={k.title} {...k} />)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Placement Funnel */}
                <Section title="Placement Funnel" icon={Target}>
                    <PlacementFunnel funnel={placement_funnel} />
                    <div className="mt-4 pt-4 border-t flex items-center justify-between text-xs text-gray-500">
                        <span>Total Applications: <b className="text-gray-700">{placement_funnel?.enrolled || 0}</b></span>
                        <span>Selected: <b className="text-emerald-600">{placement_funnel?.selected || 0}</b></span>
                    </div>
                </Section>

                {/* Top Skills */}
                <Section title="Top Student Skills" icon={Zap} className="lg:col-span-2">
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={skill_distribution?.slice(0, 12) || []} margin={{ top: 0, right: 0, bottom: 20, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="count" name="Students" radius={[4, 4, 0, 0]}>
                                    {(skill_distribution || []).slice(0, 12).map((_: any, i: number) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* CGPA Distribution */}
                <Section title="CGPA Distribution" icon={GraduationCap} className="lg:col-span-2">
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={cgpa_distribution || []} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="count" name="Students" fill="#6366f1" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Section>

                {/* Top Companies */}
                <Section title="Top Hiring Companies" icon={Building2}>
                    {top_companies?.length > 0 ? (
                        <div className="space-y-3">
                            {top_companies.map((c: any, i: number) => (
                                <div key={c.company} className="flex items-center gap-3">
                                    <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                        {i + 1}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-800 truncate">{c.company}</p>
                                        <div className="h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                                                style={{ width: `${Math.round(c.placements / (top_companies[0]?.placements || 1) * 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 flex-shrink-0">{c.placements}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-400 text-center py-8">No placement data yet.</p>
                    )}
                </Section>
            </div>

            {/* Branch Breakdown */}
            <Section title="Branch-wise Performance" icon={BarChart3}>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100">
                                {['Branch', 'Students', 'Applications', 'Selected', 'Placement Rate'].map(h => (
                                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider pb-3 pr-4">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {(branch_breakdown || []).map((b: any) => (
                                <tr key={b.branch} className="hover:bg-gray-50 transition-colors">
                                    <td className="py-3 pr-4 font-medium text-gray-800">{b.branch}</td>
                                    <td className="py-3 pr-4 text-gray-600">{b.total_students}</td>
                                    <td className="py-3 pr-4 text-gray-600">{b.total_enrolled}</td>
                                    <td className="py-3 pr-4 text-emerald-600 font-semibold">{b.total_selected}</td>
                                    <td className="py-3 pr-4">
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[80px]">
                                                <div
                                                    className="h-full bg-emerald-500 rounded-full"
                                                    style={{ width: `${b.placement_rate}%` }}
                                                />
                                            </div>
                                            <span className="text-gray-700 font-semibold">{b.placement_rate}%</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {(!branch_breakdown || branch_breakdown.length === 0) && (
                        <p className="text-sm text-gray-400 text-center py-8">No branch data available.</p>
                    )}
                </div>
            </Section>

            {/* Recent Activity */}
            {recent_activity?.length > 0 && (
                <Section title="Recent Activity" icon={Activity}>
                    <div className="space-y-3">
                        {recent_activity.map((a: any, i: number) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Briefcase className="w-4 h-4 text-indigo-600" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-800">{a.message}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{a.time ? new Date(a.time).toLocaleString() : ''}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>
            )}
        </div>
    )
}

// ─── Skill Gap Tab ────────────────────────────────────────────────────────────

const GAP_STATUS_STYLE: Record<string, { bg: string; text: string; dot: string }> = {
    'Critical Shortage': { bg: 'bg-red-50 border-red-200', text: 'text-red-700', dot: 'bg-red-500' },
    'Moderate Shortage': { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
    'Sufficient': { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    'Surplus': { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', dot: 'bg-blue-500' },
}

function SkillGapTab({ skillGap, year, onYearChange }: { skillGap: any; year: number; onYearChange: (y: number) => void }) {
    const [filter, setFilter] = useState<string>('all')
    if (!skillGap) return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
            <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-200" />
            <p className="font-medium text-gray-500">No JDs uploaded for {year}.</p>
            <p className="text-sm text-gray-400 mt-1">Upload Job Descriptions in the JD Manager tab to generate skill gap analysis.</p>
        </div>
    )

    const all = skillGap.analysis || []
    const filtered = filter === 'all' ? all : all.filter((s: any) => s.status === filter)

    const statusCounts = all.reduce((acc: any, s: any) => {
        acc[s.status] = (acc[s.status] || 0) + 1
        return acc
    }, {})

    const pieData = Object.entries(statusCounts).map(([name, val]: any) => ({ name, value: val }))
    const PIE_COLORS = { 'Critical Shortage': '#ef4444', 'Moderate Shortage': '#f59e0b', 'Sufficient': '#10b981', 'Surplus': '#6366f1' }

    return (
        <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Critical Gaps', value: statusCounts['Critical Shortage'] || 0, color: 'text-red-600', bg: 'bg-red-50', icon: AlertTriangle },
                    { label: 'Moderate Gaps', value: statusCounts['Moderate Shortage'] || 0, color: 'text-amber-600', bg: 'bg-amber-50', icon: SlidersHorizontal },
                    { label: 'Sufficient', value: statusCounts['Sufficient'] || 0, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle },
                    { label: 'Surplus', value: statusCounts['Surplus'] || 0, color: 'text-blue-600', bg: 'bg-blue-50', icon: ArrowUpRight },
                ].map(s => (
                    <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
                        <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                            <s.icon className={`w-5 h-5 ${s.color}`} />
                        </div>
                        <div>
                            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                            <p className="text-xs text-gray-500">{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chart */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                        <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-indigo-500" />
                            Market Demand vs Student Supply
                        </h3>
                        <div className="flex items-center gap-2 text-xs">
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />Demand</span>
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />Supply</span>
                        </div>
                    </div>
                    <div className="p-6">
                        <div className="h-[380px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={all.slice(0, 15)}
                                    layout="vertical"
                                    margin={{ left: 60, right: 20, top: 0, bottom: 0 }}
                                    barGap={2}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                                    <XAxis type="number" unit="%" domain={[0, 100]} tick={{ fontSize: 11 }} />
                                    <YAxis dataKey="skill" type="category" width={90} tick={{ fontSize: 11 }} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Bar dataKey="demand" name="Demand" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={10} unit="%" />
                                    <Bar dataKey="supply" name="Supply" fill="#10b981" radius={[0, 4, 4, 0]} barSize={10} unit="%" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Pie + stats */}
                <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-2">
                            <Target className="w-4 h-4 text-indigo-500" />
                            <span className="font-bold text-gray-800 text-sm">Gap Status Breakdown</span>
                        </div>
                        <div className="p-4">
                            <div className="h-44">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" labelLine={false}>
                                            {pieData.map((entry: any) => (
                                                <Cell key={entry.name} fill={(PIE_COLORS as any)[entry.name] || '#9ca3af'} />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<CustomTooltip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="space-y-2 mt-1">
                                {Object.entries(GAP_STATUS_STYLE).map(([label, style]) => (
                                    <div key={label} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                                            <span className="text-gray-600">{label}</span>
                                        </div>
                                        <span className="font-semibold text-gray-800">{statusCounts[label] || 0}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-sm space-y-1">
                        <div className="flex justify-between"><span className="text-gray-500">JDs Analyzed</span><b>{skillGap.total_documents_analyzed}</b></div>
                        <div className="flex justify-between"><span className="text-gray-500">Students Analyzed</span><b>{skillGap.total_students_analyzed}</b></div>
                        <div className="flex justify-between"><span className="text-gray-500">Skills Tracked</span><b>{all.length}</b></div>
                    </div>
                </div>
            </div>

            {/* Detail table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                    <h3 className="font-bold text-gray-800 text-sm">Skill-by-Skill Analysis</h3>
                    <div className="flex items-center gap-2">
                        {['all', 'Critical Shortage', 'Moderate Shortage', 'Sufficient'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`text-xs px-3 py-1 rounded-full border transition-colors ${filter === f ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                {f === 'all' ? 'All' : f}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Skill</th>
                                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Market Demand</th>
                                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student Supply</th>
                                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Gap</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {filtered.map((item: any, i: number) => {
                                const s = GAP_STATUS_STYLE[item.status] || GAP_STATUS_STYLE['Sufficient']
                                return (
                                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-3 font-medium text-gray-800">{item.skill}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${s.bg} ${s.text}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${item.demand}%` }} />
                                                </div>
                                                <span className="font-mono text-gray-700 w-10">{item.demand}%</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${item.supply}%` }} />
                                                </div>
                                                <span className="font-mono text-gray-700 w-10">{item.supply}%</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-3 text-right">
                                            <span className={`font-bold font-mono ${item.gap > 0 ? 'text-red-600' : item.gap < 0 ? 'text-blue-600' : 'text-gray-600'}`}>
                                                {item.gap > 0 ? '+' : ''}{item.gap}%
                                            </span>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {filtered.length === 0 && (
                        <div className="p-12 text-center text-gray-400">
                            <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-20" />
                            <p>No skills match this filter.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// ─── JD Manager Tab ───────────────────────────────────────────────────────────

function JDManagerTab({ jds, year, onDelete, onUpload }: { jds: any[]; year: number; onDelete: (id: string) => void; onUpload: () => void }) {
    const [showModal, setShowModal] = useState(false)
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div>
                <div className="bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100 rounded-2xl p-6 text-center">
                    <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
                        <Upload className="w-7 h-7 text-indigo-500" />
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1">Upload Job Description</h3>
                    <p className="text-sm text-gray-500 mb-5">Powered by Groq Llama 3 — automatically extracts required skills.</p>
                    <button
                        onClick={() => setShowModal(true)}
                        className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors"
                    >
                        Choose File & Analyze
                    </button>
                    <p className="text-xs text-gray-400 mt-3">Supports .txt, .pdf, .docx</p>
                </div>
            </div>
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b bg-gray-50 flex items-center justify-between">
                    <span className="font-semibold text-gray-700 text-sm">JDs for {year} ({jds.length})</span>
                </div>
                <div className="divide-y divide-gray-50">
                    {jds.length === 0 ? (
                        <div className="p-12 text-center text-gray-400">
                            <FileText className="w-10 h-10 mx-auto mb-2 opacity-20" />
                            <p>No JDs uploaded for {year}.</p>
                        </div>
                    ) : jds.map((jd) => (
                        <div key={jd.id} className="p-4 hover:bg-gray-50 flex items-center justify-between group transition-colors">
                            <div className="flex items-start gap-3">
                                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                                    <FileText className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900 text-sm">{jd.title}</h4>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {jd.company} • <span className="text-indigo-600">{jd.skills_extracted?.length || 0} skills extracted</span>
                                    </p>
                                    {jd.skills_extracted?.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                            {jd.skills_extracted.slice(0, 6).map((s: any, i: number) => (
                                                <span key={i} className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                                    {s.name}
                                                </span>
                                            ))}
                                            {jd.skills_extracted.length > 6 && (
                                                <span className="text-[10px] text-gray-400">+{jd.skills_extracted.length - 6} more</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-400">{new Date(jd.created_at).toLocaleDateString()}</span>
                                <button
                                    onClick={() => onDelete(jd.id)}
                                    className="p-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded-lg hover:bg-red-50"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            {showModal && (
                <JDUploadModal
                    year={year}
                    onClose={() => setShowModal(false)}
                    onUploaded={() => { setShowModal(false); onUpload() }}
                />
            )}
        </div>
    )
}

// ─── Trends Tab ───────────────────────────────────────────────────────────────

function TrendsTab({ trends }: { trends: any[] }) {
    if (!trends.length) return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center text-gray-400">
            <TrendingUp className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p>No trend data yet. Upload JDs for multiple years to see trends.</p>
        </div>
    )
    const skills = Object.keys(trends[0]).filter(k => k !== 'year')
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="px-6 py-4 border-b flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                <h3 className="font-bold text-gray-800 text-sm">Year-over-Year Skill Demand Trends</h3>
            </div>
            <div className="p-6">
                <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trends} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                            <defs>
                                {skills.map((skill, i) => (
                                    <linearGradient key={skill} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                                        <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                                    </linearGradient>
                                ))}
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                            <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} unit="%" />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            {skills.map((skill, i) => (
                                <Area
                                    key={skill}
                                    type="monotone"
                                    dataKey={skill}
                                    name={skill.charAt(0).toUpperCase() + skill.slice(1)}
                                    stroke={COLORS[i % COLORS.length]}
                                    fill={`url(#grad-${i})`}
                                    strokeWidth={2}
                                />
                            ))}
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'skill-gap', label: 'Skill Gap Analysis', icon: AlertTriangle },
    { id: 'jd-manager', label: 'JD Manager', icon: FileText },
    { id: 'trends', label: 'Skill Trends', icon: TrendingUp },
]

export default function AnalyticsPage() {
    const [activeTab, setActiveTab] = useState('overview')
    const [overviewData, setOverviewData] = useState<any>(null)
    const [skillGap, setSkillGap] = useState<any>(null)
    const [trends, setTrends] = useState<any[]>([])
    const [jds, setJds] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

    const loadAll = useCallback(async () => {
        setLoading(true)
        try {
            const [overviewRes, gapRes, trendsRes, jdsRes] = await Promise.all([
                analyticsApi.getOverview(),
                analyticsApi.getSkillGapAnalysis(selectedYear),
                analyticsApi.getSkillTrends(),
                analyticsApi.listJobDescriptions(selectedYear),
            ])
            setOverviewData(overviewRes.data)
            setSkillGap(gapRes.data?.analysis?.length ? gapRes.data : null)
            setTrends(trendsRes.data || [])
            setJds(jdsRes.data || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [selectedYear])

    useEffect(() => { loadAll() }, [loadAll])

    const handleDeleteJD = async (id: string) => {
        if (!confirm('Delete this JD?')) return
        await analyticsApi.deleteJobDescription(id)
        loadAll()
    }

    return (
        <div className="p-6 lg:p-8 space-y-6 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center">
                            <BarChart3 className="w-5 h-5 text-white" />
                        </div>
                        Analytics & Insights
                    </h1>
                    <p className="text-gray-500 mt-1">Data-driven insights for placement strategy</p>
                </div>
                <div className="flex items-center gap-3">
                    <select
                        value={selectedYear}
                        onChange={e => setSelectedYear(Number(e.target.value))}
                        className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <button
                        onClick={loadAll}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-40 shadow-sm"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-500' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Tab Bar */}
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-2xl p-1 shadow-sm w-fit">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === tab.id
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                            }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            {loading ? (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
                    <div className="w-12 h-12 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mx-auto mb-4" />
                    <p className="font-medium text-gray-600">Loading Analytics...</p>
                </div>
            ) : (
                <>
                    {activeTab === 'overview' && <OverviewTab data={overviewData} />}
                    {activeTab === 'skill-gap' && (
                        <SkillGapTab skillGap={skillGap} year={selectedYear} onYearChange={setSelectedYear} />
                    )}
                    {activeTab === 'jd-manager' && (
                        <JDManagerTab
                            jds={jds}
                            year={selectedYear}
                            onDelete={handleDeleteJD}
                            onUpload={() => {
                                loadAll()
                                setActiveTab('skill-gap')
                            }}
                        />
                    )}
                    {activeTab === 'trends' && <TrendsTab trends={trends} />}
                </>
            )}
        </div>
    )
}
