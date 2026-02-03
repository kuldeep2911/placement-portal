'use client'
import { useState, useEffect } from 'react'
import { analyticsApi } from '@/lib/api'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import {
    Upload, FileText, Trash2, TrendingUp, Users, Briefcase, GraduationCap,
    AlertTriangle, CheckCircle, BarChart3, Calendar, Download, RefreshCw
} from 'lucide-react'

// Metrics Component
const MetricCard = ({ title, value, subtext, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
                <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
            </div>
            {subtext && <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">{subtext}</span>}
        </div>
        <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
        <p className="text-sm text-gray-500 mt-1">{title}</p>
    </div>
)

export default function AnalyticsPage() {
    const [activeTab, setActiveTab] = useState('overview')
    const [loading, setLoading] = useState(true)
    const [stats, setStats] = useState<any>(null)
    const [skillGap, setSkillGap] = useState<any>(null)
    const [trends, setTrends] = useState<any[]>([])
    const [jds, setJds] = useState<any[]>([])
    const [uploading, setUploading] = useState(false)
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

    // Initial Load
    useEffect(() => {
        loadData()
    }, [selectedYear])

    const loadData = async () => {
        setLoading(true)
        try {
            // Parallel fetch
            const [statsRes, gapRes, trendsRes, jdsRes] = await Promise.all([
                analyticsApi.getDashboard(),
                analyticsApi.getSkillGapAnalysis(selectedYear),
                analyticsApi.getSkillTrends(),
                analyticsApi.listJobDescriptions(selectedYear)
            ])
            setStats(statsRes.data)
            setSkillGap(gapRes.data)
            setTrends(trendsRes.data)
            setJds(jdsRes.data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.length) return
        setUploading(true)
        try {
            const file = e.target.files[0]
            // Simple prompt for title/company (could be improved with modal)
            const title = prompt("Enter Job Role (e.g. Software Engineer):", "Software Engineer") || "Unknown Role"
            const company = prompt("Enter Company Name:", "Unknown Company") || "Unknown Company"

            await analyticsApi.uploadJobDescription(file, selectedYear, title, company)
            loadData() // Refresh
        } catch (err) {
            alert('Upload failed')
        } finally {
            setUploading(false)
        }
    }

    const handleDeleteJD = async (id: string) => {
        if (!confirm('Are you sure?')) return
        await analyticsApi.deleteJobDescription(id)
        loadData()
    }

    if (loading && !stats) return <div className="p-8 text-center">Loading Analytics...</div>

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Analytics & Skill Gap Analysis</h1>
                    <p className="text-gray-500">Data-driven insights for placement strategies</p>
                </div>
                <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-gray-200">
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer"
                    >
                        {[2023, 2024, 2025, 2026].map(y => (
                            <option key={y} value={y}>Year {y}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard title="Total Students" value={stats?.total_students} icon={Users} color="bg-blue-500" />
                <MetricCard title="Active Jobs" value={stats?.active_jobs} icon={Briefcase} color="bg-indigo-500" />
                <MetricCard title="Analyzed JDs" value={skillGap?.total_documents_analyzed} icon={FileText} color="bg-orange-500" />
                <MetricCard title="Placement Rate" value={`${stats?.enrollment_rate}%`} subtext="+5.2%" icon={TrendingUp} color="bg-green-500" />
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="flex space-x-8">
                    {['overview', 'skill-gap', 'jd-manager', 'trends'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${activeTab === tab
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            {tab.replace('-', ' ')}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Content */}
            <div className="space-y-6">

                {/* SKILL GAP ANALYSIS */}
                {(activeTab === 'overview' || activeTab === 'skill-gap') && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Supply vs Demand Chart */}
                        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Market Demand vs Student Skills</h3>
                            <div className="h-[400px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={skillGap?.analysis?.slice(0, 10) || []} layout="vertical" margin={{ left: 40 }}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                        <XAxis type="number" unit="%" domain={[0, 100]} />
                                        <YAxis dataKey="skill" type="category" width={100} />
                                        <Tooltip cursor={{ fill: 'transparent' }} />
                                        <Legend />
                                        <Bar dataKey="demand" name="Market Demand %" fill="#4f46e5" radius={[0, 4, 4, 0]} barSize={20} />
                                        <Bar dataKey="supply" name="Student Supply %" fill="#10b981" radius={[0, 4, 4, 0]} barSize={20} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Critical Gaps List */}
                        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm lg:col-span-1">
                            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-amber-500" />
                                Critical Skill Gaps
                            </h3>
                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {skillGap?.analysis
                                    ?.filter((i: any) => i.gap > 0)
                                    .sort((a: any, b: any) => b.gap - a.gap)
                                    .map((item: any, idx: number) => (
                                        <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-100">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="font-semibold text-gray-900">{item.skill}</span>
                                                <span className="text-xs font-bold text-red-600 bg-white px-2 py-0.5 rounded border border-red-200">
                                                    -{item.gap}% Gap
                                                </span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                                                <div className="bg-red-500 h-1.5 rounded-full" style={{ width: `${item.demand}%` }}></div>
                                            </div>
                                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                                                <span>Start Training Program</span>
                                                <span>Demand: {item.demand}%</span>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* JD MANAGEMENT */}
                {(activeTab === 'jd-manager') && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Upload Section */}
                        <div className="lg:col-span-1">
                            <div className="bg-white p-6 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 text-center">
                                <Upload className="w-12 h-12 text-indigo-500 mx-auto mb-4" />
                                <h3 className="text-lg font-bold text-gray-900">Upload Job Description</h3>
                                <p className="text-sm text-gray-500 mb-6">Upload PDF, Docx or Text files to analyze required skills.</p>

                                <label className="btn-primary w-full py-2 flex items-center justify-center gap-2 cursor-pointer">
                                    {uploading ? 'Analyzing...' : 'Choose File'}
                                    <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} accept=".txt,.pdf,.docx" />
                                </label>
                                <p className="text-xs text-gray-400 mt-4">Automated skill extraction powered by Groq Llama 3</p>
                            </div>
                        </div>

                        {/* List Section */}
                        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="p-4 border-b bg-gray-50 font-medium text-gray-700">
                                Analyzed Job Descriptions ({selectedYear})
                            </div>
                            <div className="divide-y divide-gray-100">
                                {jds.length === 0 ? (
                                    <div className="p-8 text-center text-gray-500">No JDs uploaded for {selectedYear}</div>
                                ) : jds.map((jd) => (
                                    <div key={jd.id} className="p-4 hover:bg-gray-50 flex items-center justify-between group">
                                        <div className="flex items-start gap-3">
                                            <div className="p-2 bg-blue-100 text-blue-600 rounded">
                                                <FileText className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900">{jd.title}</h4>
                                                <p className="text-sm text-gray-500">{jd.company} • {jd.skills_extracted?.length || 0} skills found</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-gray-400">
                                                {new Date(jd.created_at).toLocaleDateString()}
                                            </span>
                                            <button
                                                onClick={() => handleDeleteJD(jd.id)}
                                                className="p-2 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* TRENDS */}
                {(activeTab === 'trends') && (
                    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                        <h3 className="text-lg font-bold text-gray-900 mb-6">Year-over-Year Skill Demand Trends</h3>
                        <div className="h-[400px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trends}>
                                    <defs>
                                        <linearGradient id="colorPython" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorReact" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#82ca9d" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="year" />
                                    <YAxis />
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <Tooltip />
                                    <Legend />
                                    {/* Dynamically render lines based on data keys exclusion of 'year' */}
                                    {trends.length > 0 && Object.keys(trends[0]).filter(k => k !== 'year').map((key, i) => (
                                        <Area
                                            key={key}
                                            type="monotone"
                                            dataKey={key}
                                            stroke={`hsl(${i * 60}, 70%, 50%)`}
                                            fillOpacity={1}
                                            fill={`url(#color${key})`}
                                        />
                                    ))}
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
