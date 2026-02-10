'use client'
import { useState, useEffect } from 'react'
import { adminApi } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { UserPlus, Trash2, Mail, Shield, ShieldCheck, Building2, RefreshCw, Users, X, AlertTriangle } from 'lucide-react'

const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'CCE', 'AI&ML', 'DS', 'IoT']

interface Admin {
    id: string
    email: string
    role: string
    department_branch: string | null
    is_active: boolean
    is_verified: boolean
    created_at: string | null
    last_login: string | null
}

export default function SettingsPage() {
    const { user } = useAuthStore()
    const [admins, setAdmins] = useState<Admin[]>([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
    const [inviteForm, setInviteForm] = useState({ email: '', role: 'admin', branch: '' })
    const [inviteError, setInviteError] = useState('')
    const [inviteLoading, setInviteLoading] = useState(false)
    const [actionLoading, setActionLoading] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState('')

    useEffect(() => {
        loadAdmins()
    }, [])

    useEffect(() => {
        if (successMessage) {
            const timer = setTimeout(() => setSuccessMessage(''), 4000)
            return () => clearTimeout(timer)
        }
    }, [successMessage])

    const loadAdmins = async () => {
        setLoading(true)
        try {
            const res = await adminApi.listAdmins()
            setAdmins(res.data.admins)
        } catch (err) {
            console.error('Failed to load admins', err)
        } finally {
            setLoading(false)
        }
    }

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault()
        setInviteError('')
        setInviteLoading(true)

        try {
            const payload: any = {
                email: inviteForm.email,
                role: inviteForm.role,
            }
            if (inviteForm.role === 'department_admin') {
                payload.branch = inviteForm.branch
            }
            await adminApi.inviteAdmin(payload)
            setSuccessMessage(`Invitation sent to ${inviteForm.email}`)
            setShowModal(false)
            setInviteForm({ email: '', role: 'admin', branch: '' })
            loadAdmins()
        } catch (err: any) {
            setInviteError(err.response?.data?.detail || 'Failed to send invitation')
        } finally {
            setInviteLoading(false)
        }
    }

    const handleDelete = async (id: string) => {
        setActionLoading(id)
        try {
            await adminApi.deleteAdmin(id)
            setSuccessMessage('Admin deleted successfully')
            setShowDeleteConfirm(null)
            loadAdmins()
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to delete admin')
        } finally {
            setActionLoading(null)
        }
    }

    const handleResendInvite = async (id: string) => {
        setActionLoading(id)
        try {
            await adminApi.resendInvite(id)
            setSuccessMessage('Invitation resent successfully')
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to resend invitation')
        } finally {
            setActionLoading(null)
        }
    }

    const adminCount = admins.filter(a => a.role === 'admin').length
    const deptAdminCount = admins.filter(a => a.role === 'department_admin').length
    const pendingCount = admins.filter(a => !a.is_active).length

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                    <p className="text-gray-500 mt-1">Manage administrators and department admins</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium shadow-sm"
                >
                    <UserPlus className="w-4 h-4" />
                    Add Admin
                </button>
            </div>

            {/* Success Message */}
            {successMessage && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5" />
                    {successMessage}
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-gray-100 p-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                            <Shield className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900">{adminCount}</p>
                            <p className="text-sm text-gray-500">Admins</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl border border-gray-100 p-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900">{deptAdminCount}</p>
                            <p className="text-sm text-gray-500">Dept Admins</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl border border-gray-100 p-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                            <Mail className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-gray-900">{pendingCount}</p>
                            <p className="text-sm text-gray-500">Pending Activation</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Admin Table */}
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-gray-400" />
                        <h2 className="font-semibold text-gray-900">All Administrators</h2>
                    </div>
                    <button onClick={loadAdmins} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                {loading ? (
                    <div className="p-12 text-center text-gray-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                        Loading administrators...
                    </div>
                ) : admins.length === 0 ? (
                    <div className="p-12 text-center text-gray-400">
                        <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No administrators found
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <th className="px-6 py-3">Email</th>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3">Branch</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Created</th>
                                    <th className="px-6 py-3">Last Login</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {admins.map((admin) => {
                                    const isSelf = user?.email === admin.email
                                    return (
                                        <tr key={admin.id} className={`hover:bg-gray-50 transition-colors ${isSelf ? 'bg-indigo-50/30' : ''}`}>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                                                        ${admin.role === 'admin' ? 'bg-indigo-100 text-indigo-600' : 'bg-purple-100 text-purple-600'}`}>
                                                        {admin.email.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            {admin.email}
                                                            {isSelf && <span className="ml-2 text-xs text-indigo-500 font-normal">(You)</span>}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full
                                                    ${admin.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                                                    {admin.role === 'admin' ? (
                                                        <><Shield className="w-3 h-3" /> Admin</>
                                                    ) : (
                                                        <><Building2 className="w-3 h-3" /> Dept Admin</>
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600">
                                                {admin.department_branch || '—'}
                                            </td>
                                            <td className="px-6 py-4">
                                                {admin.is_active ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                                        Active
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-700">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                                        Pending
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {admin.created_at ? new Date(admin.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {admin.last_login ? new Date(admin.last_login).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never'}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {!admin.is_active && (
                                                        <button
                                                            onClick={() => handleResendInvite(admin.id)}
                                                            disabled={actionLoading === admin.id}
                                                            className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Resend Invitation"
                                                        >
                                                            <Mail className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {!isSelf && (
                                                        <button
                                                            onClick={() => setShowDeleteConfirm(admin.id)}
                                                            disabled={actionLoading === admin.id}
                                                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Delete Admin"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Dialog */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">Delete Admin</h3>
                        </div>
                        <p className="text-gray-600 mb-2">
                            Are you sure you want to delete <strong>{admins.find(a => a.id === showDeleteConfirm)?.email}</strong>?
                        </p>
                        <p className="text-sm text-gray-500 mb-6">
                            This action cannot be undone. The admin will lose all access to the portal.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDelete(showDeleteConfirm)}
                                disabled={actionLoading === showDeleteConfirm}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50"
                            >
                                {actionLoading === showDeleteConfirm ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Invite Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <UserPlus className="w-5 h-5 text-indigo-600" />
                                <h3 className="text-lg font-semibold text-gray-900">Invite Admin</h3>
                            </div>
                            <button onClick={() => { setShowModal(false); setInviteError('') }} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleInvite} className="p-6 space-y-4">
                            {inviteError && (
                                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                                    {inviteError}
                                </div>
                            )}

                            {/* Email */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={inviteForm.email}
                                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                                    placeholder="admin@muj.manipal.edu"
                                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                                />
                            </div>

                            {/* Role */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setInviteForm({ ...inviteForm, role: 'admin', branch: '' })}
                                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all
                                            ${inviteForm.role === 'admin'
                                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                                : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                                    >
                                        <Shield className="w-4 h-4" />
                                        Admin
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setInviteForm({ ...inviteForm, role: 'department_admin' })}
                                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all
                                            ${inviteForm.role === 'department_admin'
                                                ? 'border-purple-500 bg-purple-50 text-purple-700'
                                                : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                                    >
                                        <Building2 className="w-4 h-4" />
                                        Dept Admin
                                    </button>
                                </div>
                            </div>

                            {/* Branch (only for department admin) */}
                            {inviteForm.role === 'department_admin' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
                                    <select
                                        required
                                        value={inviteForm.branch}
                                        onChange={(e) => setInviteForm({ ...inviteForm, branch: e.target.value })}
                                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                                    >
                                        <option value="">Select Branch</option>
                                        {BRANCHES.map(b => (
                                            <option key={b} value={b}>{b}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Info Box */}
                            <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600">
                                <p className="font-medium text-gray-700 mb-1">What happens next?</p>
                                <p>An activation email will be sent to the provided email address. They can set their password and log in to the portal.</p>
                            </div>

                            {/* Submit */}
                            <div className="flex gap-3 justify-end pt-2">
                                <button
                                    type="button"
                                    onClick={() => { setShowModal(false); setInviteError('') }}
                                    className="px-4 py-2.5 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={inviteLoading}
                                    className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 flex items-center gap-2"
                                >
                                    {inviteLoading ? (
                                        <><RefreshCw className="w-4 h-4 animate-spin" /> Sending...</>
                                    ) : (
                                        <><Mail className="w-4 h-4" /> Send Invitation</>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
