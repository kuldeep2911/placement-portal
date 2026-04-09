import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api'

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Request interceptor for auth token
api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = sessionStorage.getItem('token')
        console.log("DEBUG: API Request to", config.url);
        console.log("DEBUG: Token present:", !!token);
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
    }
    return config
})

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            if (typeof window !== 'undefined') {
                sessionStorage.removeItem('token')
                sessionStorage.removeItem('user')
                window.location.href = '/login'
            }
        }
        return Promise.reject(error)
    }
)

// Auth API
export const authApi = {
    login: (email: string, password: string) =>
        api.post('/auth/login', new URLSearchParams({ username: email, password }), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        }),
    activate: (token: string, password: string) =>
        api.post('/auth/activate', { token, password, confirm_password: password }),
    verifyToken: (token: string) => api.get(`/auth/verify-token?token=${token}`),
}

// Student Profile API - Section-based updates
export const studentApi = {
    getProfile: () => api.get('/student/profile'),

    // Section updates
    updateBasicDetails: (data: any) => api.put('/student/profile/basic', data),
    updateAcademic: (data: any) => api.put('/student/profile/academic', data),
    updateInternships: (internships: any[]) => api.put('/student/profile/internships', { internships }),
    updateSkills: (skills: any[]) => api.put('/student/profile/skills', { skills }),
    updateLanguages: (languages: any[]) => api.put('/student/profile/languages', { languages }),
    updateProjects: (projects: any[]) => api.put('/student/profile/projects', { projects }),
    updateAwards: (awards: any[]) => api.put('/student/profile/awards', { awards }),
    updateCertifications: (certifications: any[]) => api.put('/student/profile/certifications', { certifications }),
    updateCompetitions: (competitions: any[]) => api.put('/student/profile/competitions', { competitions }),
    updateOlympiads: (olympiads: any[]) => api.put('/student/profile/olympiads', { olympiads }),
    updatePatents: (patents: any[]) => api.put('/student/profile/patents', { patents }),
    updatePublications: (publications: any[]) => api.put('/student/profile/publications', { publications }),
    updateExtracurricular: (extra_curricular: any[]) => api.put('/student/profile/extracurricular', { extra_curricular }),

    // File uploads
    uploadResume: (file: File) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post('/student/profile/resume', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    uploadProfilePhoto: (file: File) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post('/student/profile/photo', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    uploadDocument: (file: File, category: string) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post(`/student/profile/upload?category=${category}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },

    // Applications
    getApplications: () => api.get('/student/applications'),

    // Legacy compatibility
    updateProfile: (data: any) => api.put('/student/profile/basic', data),
}

// Jobs API
export const jobsApi = {
    list: () => api.get('/jobs'),
    get: (id: string) => api.get(`/jobs/${id}`),
    enroll: (jobId: string, data: any) => api.post(`/jobs/${jobId}/enroll`, data),

    // Applications
    getMyApplications: () => api.get('/jobs/my-applications'),
    getApplicationDetails: (id: string) => api.get(`/jobs/my-applications/${id}`),
    withdrawApplication: (id: string) => api.delete(`/jobs/my-applications/${id}`),
}

// Admin API
export const adminApi = {
    uploadStudents: (file: File) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post('/admin/students/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    downloadTemplate: () =>
        api.get('/admin/students/template', { responseType: 'blob' }),
    processStudents: (file: File) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post('/admin/students/process', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    getActivationStatus: () => api.get('/admin/students/activation-status'),
    addStudent: (data: any) => api.post('/admin/students/add', data),
    getUploadHistory: (limit: number = 10) => api.get(`/admin/students/upload-history?limit=${limit}`),
    createJob: (data: any) => api.post('/admin/jobs', data),
    listJobs: () => api.get('/admin/jobs'),
    publishJob: (id: string) => api.post(`/admin/jobs/${id}/publish`),
    deleteJob: (id: string) => api.delete(`/admin/jobs/${id}`),
    getRankings: (jobId: string) => api.get(`/admin/jobs/${jobId}/rankings`),
    updateJobWeights: (jobId: string, weights: {
        skill_weight: number,
        project_weight: number,
        internship_weight: number,
        academic_weight: number,
        trust_weight: number,
    }) => api.put(`/admin/jobs/${jobId}/weights`, weights),
    shortlist: (jobId: string, enrollmentIds: string[]) =>
        api.post(`/admin/jobs/${jobId}/shortlist`, { enrollment_ids: enrollmentIds }),
    select: (jobId: string, enrollmentIds: string[]) =>
        api.post(`/admin/jobs/${jobId}/select`, { enrollment_ids: enrollmentIds }),
    reject: (jobId: string, enrollmentIds: string[]) =>
        api.post(`/admin/jobs/${jobId}/reject`, { enrollment_ids: enrollmentIds }),
    revertToShortlisted: (jobId: string, enrollmentIds: string[]) =>
        api.post(`/admin/jobs/${jobId}/revert-to-shortlisted`, { enrollment_ids: enrollmentIds }),
    revertToApplied: (jobId: string, enrollmentIds: string[]) =>
        api.post(`/admin/jobs/${jobId}/revert-to-applied`, { enrollment_ids: enrollmentIds }),
    selectByUpload: (jobId: string, file: File, status: string = 'selected', rejectOthers: boolean = true) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post(`/admin/jobs/${jobId}/select-by-upload?target_status=${status}&reject_others=${rejectOthers}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    exportShortlist: (jobId: string, columns: string[], format: string = 'csv', statusFilter?: string[]) =>
        api.post(`/admin/jobs/${jobId}/export?format=${format}`, { columns, status_filter: statusFilter }, { responseType: 'blob' }),
    getStudents: (params?: any) => api.get('/admin/students', { params }),
    deleteStudent: (id: string) => api.delete(`/admin/students/${id}`),

    // Admin Management
    listAdmins: () => api.get('/admin/admins'),
    inviteAdmin: (data: { email: string; role: string; branch?: string }) => api.post('/admin/admins', data),
    deleteAdmin: (id: string) => api.delete(`/admin/admins/${id}`),
    resendInvite: (id: string) => api.post(`/admin/admins/${id}/resend-invite`),
}

// Analytics API
export const analyticsApi = {
    getOverview: () => api.get('/analytics/overview'),
    getDashboard: () => api.get('/analytics/dashboard'),
    getSkillDistribution: () => api.get('/analytics/skills/distribution'),
    getSkillDemand: () => api.get('/analytics/skills/demand'),
    getRecentActivity: () => api.get('/analytics/activity'),

    // JD Analysis
    uploadJobDescription: (file: File, year: number, title: string, company: string) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post(`/analytics/jd/upload?year=${year}&title=${encodeURIComponent(title)}&company=${encodeURIComponent(company)}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    listJobDescriptions: (year?: number) => api.get('/analytics/jd/list', { params: { year } }),
    deleteJobDescription: (id: string) => api.delete(`/analytics/jd/${id}`),
    getSkillGapAnalysis: (year?: number) => api.get('/analytics/gap-analysis', { params: { year } }),
    getSkillTrends: () => api.get('/analytics/trends'),
}

// Student Explorer API
export const studentExplorerApi = {
    search: (query: string, page: number = 1, pageSize: number = 20) =>
        api.post('/admin/student-explorer/search', { query, page, page_size: pageSize, no_cache: true }),
    listStudents: (page: number = 1, pageSize: number = 20, search?: string) =>
        api.get('/admin/student-explorer/students', { params: { page, page_size: pageSize, search } }),
    getStudentProfile: (studentId: string) =>
        api.get(`/admin/student-explorer/students/${studentId}`),
    getStats: () => api.get('/admin/student-explorer/stats'),
    exportStudents: (studentIds: string[], columns: string[], format: string = 'csv') =>
        api.post(`/admin/student-explorer/export?format=${format}`, { student_ids: studentIds, columns }, { responseType: 'blob' }),
}

export default api
