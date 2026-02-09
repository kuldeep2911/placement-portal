'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Plus, X } from 'lucide-react'
import Link from 'next/link'
import { adminApi } from '@/lib/api'

export default function NewJobPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        title: '',
        company: '',
        description: '',
        type: 'job',
        location: '',
        salary_min: '',
        salary_max: '',
        stipend: '',
        min_cgpa: '6.0',
        max_backlogs: '0',
        eligible_branches: [] as string[],
        eligible_batch: '',
        required_skills: [] as { name: string; weight: number }[],
        enrollment_deadline: '',
    })
    const [newSkill, setNewSkill] = useState('')

    const branches = ['CSE', 'ECE', 'EE', 'ME', 'CE', 'IT', 'AI/ML', 'DS']

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const payload = {
                ...formData,
                salary_min: formData.salary_min ? parseFloat(formData.salary_min) : null,
                salary_max: formData.salary_max ? parseFloat(formData.salary_max) : null,
                stipend: formData.stipend ? parseFloat(formData.stipend) : null,
                min_cgpa: parseFloat(formData.min_cgpa),
                max_backlogs: parseInt(formData.max_backlogs),
                enrollment_deadline: formData.enrollment_deadline ? `${formData.enrollment_deadline}T23:59:59` : null,
            }
            await adminApi.createJob(payload)
            router.push('/admin/jobs')
        } catch (err: any) {
            console.error(err)
            let msg = err.response?.data?.detail || 'Failed to create job. Check console.'
            if (typeof msg === 'object') {
                msg = JSON.stringify(msg, null, 2)
            }
            alert(`Error: ${msg}`)
        } finally {
            setLoading(false)
        }
    }

    const addSkill = () => {
        if (newSkill.trim()) {
            setFormData({
                ...formData,
                required_skills: [...formData.required_skills, { name: newSkill.trim(), weight: 10 }]
            })
            setNewSkill('')
        }
    }

    const removeSkill = (index: number) => {
        setFormData({
            ...formData,
            required_skills: formData.required_skills.filter((_, i) => i !== index)
        })
    }

    const toggleBranch = (branch: string) => {
        const current = formData.eligible_branches
        if (current.includes(branch)) {
            setFormData({ ...formData, eligible_branches: current.filter(b => b !== branch) })
        } else {
            setFormData({ ...formData, eligible_branches: [...current, branch] })
        }
    }

    return (
        <div className="p-8 max-w-4xl">
            {/* Header */}
            <div className="mb-8">
                <Link href="/admin/jobs" className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Jobs
                </Link>
                <h1 className="text-2xl font-bold text-gray-900">Create New Job Posting</h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Basic Information</h2>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Job Title</label>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                className="input"
                                placeholder="e.g. Software Engineer"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Company</label>
                            <input
                                type="text"
                                value={formData.company}
                                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                className="input"
                                placeholder="e.g. Google"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Job Type</label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                className="input"
                            >
                                <option value="job">Full Time</option>
                                <option value="internship">Internship</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                            <input
                                type="text"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                className="input"
                                placeholder="e.g. Bangalore"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Stipend (₹/month) {formData.type === 'internship' && <span className="text-red-500">*</span>}
                            </label>
                            <input
                                type="number"
                                value={formData.stipend}
                                onChange={(e) => setFormData({ ...formData, stipend: e.target.value })}
                                className="input"
                                placeholder="e.g. 25000"
                            />
                            <p className="text-xs text-gray-500 mt-1">Monthly stipend for internships</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Enrollment Deadline</label>
                            <input
                                type="date"
                                value={formData.enrollment_deadline}
                                onChange={(e) => setFormData({ ...formData, enrollment_deadline: e.target.value })}
                                className="input"
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="input min-h-[100px]"
                                placeholder="Job description and responsibilities..."
                            />
                        </div>
                    </div>
                </div>

                {/* Eligibility */}
                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Eligibility Criteria</h2>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Minimum CGPA</label>
                            <input
                                type="number"
                                step="0.1"
                                value={formData.min_cgpa}
                                onChange={(e) => setFormData({ ...formData, min_cgpa: e.target.value })}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Max Backlogs</label>
                            <input
                                type="number"
                                value={formData.max_backlogs}
                                onChange={(e) => setFormData({ ...formData, max_backlogs: e.target.value })}
                                className="input"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Eligible Batch (Passing Out Year)</label>
                        <input
                            type="number"
                            min="2020"
                            max="2035"
                            value={formData.eligible_batch}
                            onChange={(e) => setFormData({ ...formData, eligible_batch: e.target.value })}
                            className="input"
                            placeholder="e.g. 2027"
                        />
                        <p className="text-xs text-gray-500 mt-1">Only students with this passing out year can apply. Leave empty for all batches.</p>
                    </div>

                    <label className="block text-sm font-medium text-gray-700 mb-2">Eligible Branches</label>
                    <div className="flex flex-wrap gap-2">
                        {branches.map((branch) => (
                            <button
                                key={branch}
                                type="button"
                                onClick={() => toggleBranch(branch)}
                                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors
                  ${formData.eligible_branches.includes(branch)
                                        ? 'bg-primary-500 text-white border-primary-500'
                                        : 'border-gray-200 hover:border-primary-300'}`}
                            >
                                {branch}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Skills */}
                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Required Skills</h2>
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            value={newSkill}
                            onChange={(e) => setNewSkill(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                            className="input flex-1"
                            placeholder="Add a skill..."
                        />
                        <button type="button" onClick={addSkill} className="btn-secondary">
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {formData.required_skills.map((skill, i) => (
                            <span key={i} className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm">
                                {skill.name}
                                <button type="button" onClick={() => removeSkill(i)} className="hover:text-red-500">
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end gap-3">
                    <Link href="/admin/jobs" className="btn-secondary">Cancel</Link>
                    <button type="submit" disabled={loading} className="btn-primary">
                        {loading ? 'Creating...' : 'Create Job Posting'}
                    </button>
                </div>
            </form>
        </div>
    )
}
