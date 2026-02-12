'use client'
import { useState, useEffect } from 'react'
import api, { studentApi } from '@/lib/api'
import { FiUser, FiBook, FiBriefcase, FiCode, FiAward, FiFileText, FiGlobe, FiStar, FiTool, FiFlag, FiBookOpen, FiLayers, FiUpload, FiChevronDown, FiChevronRight, FiSave, FiCheck, FiPlus, FiTrash2, FiX } from 'react-icons/fi'

interface ProfileData {
    id: string;
    profile_photo_url: string | null;
    name: string;
    registration_number: string;
    email: string;
    course: string;
    branch: string;
    year: number;
    batch: string;
    date_of_birth: string | null;
    gender: string | null;
    phone: string | null;
    personal_email: string | null;
    linkedin_url: string | null;
    github_url: string | null;
    portfolio_url: string | null;
    cgpa: number | null;
    education_10th: any;
    education_12th: any;
    semester_grades: any;
    skills: any[];
    languages: any[];
    projects: any[];
    internships: any[];
    awards: any[];
    certifications: any[];
    competitions: any[];
    olympiads: any[];
    patents: any[];
    publications: any[];
    extra_curricular: any[];
    resume_url: string | null;
    profile_completion: number;
    trust_score: number;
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

// Secure Image Component
const SecureImage = ({ path, alt, className }: { path: string, alt: string, className?: string }) => {
    const [src, setSrc] = useState<string>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!path) return;
        if (path.startsWith('http')) {
            setSrc(path);
            setLoading(false);
            return;
        }

        const fetchUrl = async () => {
            try {
                // Use global API client for consistent auth (sessionStorage)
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

    if (loading) return <div className={`animate-pulse bg-gray-200 ${className}`}></div>;
    if (!src) return <div className={`bg-gray-100 flex items-center justify-center text-gray-400 ${className}`}><FiFileText /></div>;

    return <img src={src} alt={alt} className={className} />;
};

// Helper to open document in new tab
const handleViewDocument = async (path: string | null | undefined) => {
    if (!path) return;
    if (path.startsWith('http')) {
        window.open(path, '_blank');
        return;
    }

    try {
        // Use global API client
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

export default function StudentProfilePage() {
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState<string>('basic');
    const [expandedSections, setExpandedSections] = useState<string[]>(['skills', 'awards']);
    const [saving, setSaving] = useState<string | null>(null);
    const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const response = await studentApi.getProfile();
            setProfile(response.data);
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const toggleSection = (key: string) => {
        setExpandedSections(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    };

    const showSaveSuccess = (section: string) => {
        setSaveSuccess(section);
        setTimeout(() => setSaveSuccess(null), 2000);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <p className="text-red-600 mb-4">{error}</p>
                    <button onClick={loadProfile} className="btn btn-primary">Retry</button>
                </div>
            </div>
        );
    }

    if (!profile) return null;

    return (
        <div className="flex min-h-screen bg-gray-50">
            {/* Sidebar */}
            <aside className="w-72 bg-white border-r border-gray-200 fixed h-full overflow-y-auto">
                <div className="p-6 border-b">
                    <h2 className="font-bold text-lg text-gray-900">{profile.name}</h2>
                    <p className="text-sm text-gray-500">{profile.registration_number}</p>
                    <div className="mt-4">
                        <div className="flex justify-between text-sm mb-1">
                            <span>Profile Completion</span>
                            <span className="font-semibold">{profile.profile_completion}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all"
                                style={{ width: `${profile.profile_completion}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                <nav className="p-4">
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
                                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg mb-1 transition-all ${activeSection === section.key || (section.subsections && section.subsections.some(s => activeSection === s.key))
                                    ? 'bg-indigo-50 text-indigo-700'
                                    : 'hover:bg-gray-100 text-gray-700'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <section.icon className="w-5 h-5" />
                                    <span className="font-medium">{section.label}</span>
                                </div>
                                {section.subsections && (
                                    expandedSections.includes(section.key)
                                        ? <FiChevronDown className="w-4 h-4" />
                                        : <FiChevronRight className="w-4 h-4" />
                                )}
                            </button>
                            {section.subsections && expandedSections.includes(section.key) && (
                                <div className="ml-8 mb-2">
                                    {section.subsections.map(sub => (
                                        <button
                                            key={sub.key}
                                            onClick={() => setActiveSection(sub.key)}
                                            className={`w-full text-left px-4 py-2 rounded-lg mb-1 text-sm transition-all ${activeSection === sub.key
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
            <main className="ml-72 flex-1 p-8">
                <div className="max-w-4xl">
                    {activeSection === 'basic' && (
                        <BasicDetailsSection
                            profile={profile}
                            onSave={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'academic' && (
                        <AcademicSection
                            profile={profile}
                            onSave={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'internships' && (
                        <ListSection
                            title="Internship & Work Experience"
                            description="Add your internship and work experience details"
                            items={profile.internships || []}
                            fields={[
                                { key: 'company', label: 'Company Name', type: 'text', required: true },
                                { key: 'role', label: 'Job Title', type: 'text', required: true },
                                { key: 'location', label: 'Location', type: 'text' },
                                { key: 'start_date', label: 'Start Date', type: 'month', required: true },
                                { key: 'end_date', label: 'End Date', type: 'month' },
                                { key: 'is_current', label: 'Currently Working Here', type: 'checkbox' },
                                { key: 'stipend', label: 'Stipend (₹/month)', type: 'text' },
                                { key: 'description', label: 'Job Description', type: 'textarea' },
                                { key: 'learnings', label: 'Key Learnings', type: 'textarea' },
                                { key: 'skills_used', label: 'Skills Used (comma separated)', type: 'tags' },
                                { key: 'skills_gained', label: 'Skills Gained (comma separated)', type: 'tags' },
                                { key: 'certificate_url', label: 'Certificate', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateInternships(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="internships"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'skills' && (
                        <ListSection
                            title="Technical Skills"
                            description="Add your technical skills and proficiency levels"
                            items={profile.skills || []}
                            fields={[
                                { key: 'name', label: 'Skill Name', type: 'text', required: true },
                                { key: 'proficiency', label: 'Proficiency Level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced', 'Expert'] },
                                { key: 'certificate_issuer', label: 'Certificate From', type: 'text' },
                                { key: 'certificate_url', label: 'Certificate', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateSkills(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="skills"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'languages' && (
                        <ListSection
                            title="Languages"
                            description="Add languages you speak and your proficiency"
                            items={profile.languages || []}
                            fields={[
                                { key: 'name', label: 'Language', type: 'text', required: true },
                                { key: 'proficiency', label: 'Proficiency', type: 'select', options: ['Basic', 'Conversational', 'Fluent', 'Native'] }
                            ]}
                            onSave={(items: any[]) => studentApi.updateLanguages(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="languages"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'projects' && (
                        <ListSection
                            title="Projects"
                            description="Showcase your projects and technical work"
                            items={profile.projects || []}
                            fields={[
                                { key: 'title', label: 'Project Title', type: 'text', required: true },
                                { key: 'domain', label: 'Domain', type: 'select', options: ['Web Development', 'Mobile App', 'Machine Learning', 'Data Science', 'IoT', 'Blockchain', 'Cloud', 'DevOps', 'Other'] },
                                { key: 'start_date', label: 'Start Date', type: 'month' },
                                { key: 'end_date', label: 'End Date', type: 'month' },
                                { key: 'description', label: 'Description', type: 'textarea' },
                                { key: 'tech_stack', label: 'Technologies Used (comma separated)', type: 'tags' },
                                { key: 'github_url', label: 'GitHub URL', type: 'url' },
                                { key: 'screenshots', label: 'Screenshots', type: 'multifile', accept: '.jpg,.png,.webp' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateProjects(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="projects"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'awards' && (
                        <ListSection
                            title="Awards & Recognition"
                            description="Add your awards and recognitions"
                            items={profile.awards || []}
                            fields={[
                                { key: 'title', label: 'Award Title', type: 'text', required: true },
                                { key: 'issuer', label: 'Issuing Organization', type: 'text' },
                                { key: 'date', label: 'Date', type: 'month' },
                                { key: 'description', label: 'Description', type: 'textarea' },
                                { key: 'proof_url', label: 'Proof/Certificate', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateAwards(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="awards"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'certifications' && (
                        <ListSection
                            title="Certifications"
                            description="Add your professional certifications"
                            items={profile.certifications || []}
                            fields={[
                                { key: 'name', label: 'Certification Name', type: 'text', required: true },
                                { key: 'issuer', label: 'Issuing Organization', type: 'text', required: true },
                                { key: 'issue_date', label: 'Issue Date', type: 'month', required: true },
                                { key: 'expiry_date', label: 'Expiry Date', type: 'month' },
                                { key: 'credential_id', label: 'Credential ID', type: 'text' },
                                { key: 'credential_url', label: 'Credential URL', type: 'url' },
                                { key: 'certificate_url', label: 'Upload Certificate', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateCertifications(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="certifications"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'competitions' && (
                        <ListSection
                            title="Competitions"
                            description="Add hackathons, coding contests, and other competitions"
                            items={profile.competitions || []}
                            fields={[
                                { key: 'name', label: 'Competition Name', type: 'text', required: true },
                                { key: 'organizer', label: 'Organizer', type: 'text' },
                                { key: 'date', label: 'Date', type: 'month' },
                                { key: 'rank', label: 'Rank/Position', type: 'text' },
                                { key: 'description', label: 'Description', type: 'textarea' },
                                { key: 'proof_url', label: 'Proof/Certificate', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateCompetitions(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="competitions"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'olympiads' && (
                        <ListSection
                            title="Olympiads & Tests"
                            description="Add standardized test scores and olympiad results"
                            items={profile.olympiads || []}
                            fields={[
                                { key: 'name', label: 'Test/Olympiad Name', type: 'text', required: true },
                                { key: 'score', label: 'Score', type: 'text' },
                                { key: 'percentile', label: 'Percentile', type: 'text' },
                                { key: 'date', label: 'Date', type: 'month' },
                                { key: 'proof_url', label: 'Score Card', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateOlympiads(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="olympiads"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'patents' && (
                        <ListSection
                            title="Patents"
                            description="Add your patent applications and grants"
                            items={profile.patents || []}
                            fields={[
                                { key: 'title', label: 'Patent Title', type: 'text', required: true },
                                { key: 'status', label: 'Status', type: 'select', options: ['Application', 'Granted'], required: true },
                                { key: 'application_number', label: 'Application Number', type: 'text' },
                                { key: 'filing_date', label: 'Filing Date', type: 'date' },
                                { key: 'grant_date', label: 'Grant Date', type: 'date' },
                                { key: 'description', label: 'Description', type: 'textarea' },
                                { key: 'proof_url', label: 'Document', type: 'file', accept: '.pdf' }
                            ]}
                            onSave={(items: any[]) => studentApi.updatePatents(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="patents"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'publications' && (
                        <ListSection
                            title="Publications"
                            description="Add your research papers and publications"
                            items={profile.publications || []}
                            fields={[
                                { key: 'title', label: 'Publication Title', type: 'text', required: true },
                                { key: 'journal', label: 'Journal/Conference', type: 'text' },
                                { key: 'date', label: 'Publication Date', type: 'month' },
                                { key: 'doi', label: 'DOI', type: 'text' },
                                { key: 'co_authors', label: 'Co-authors (comma separated)', type: 'tags' },
                                { key: 'abstract', label: 'Abstract', type: 'textarea' },
                                { key: 'proof_url', label: 'Paper/Proof', type: 'file', accept: '.pdf' }
                            ]}
                            onSave={(items: any[]) => studentApi.updatePublications(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="publications"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'extracurricular' && (
                        <ListSection
                            title="Extra-curricular Activities"
                            description="Add clubs, sports, volunteering, and other activities"
                            items={profile.extra_curricular || []}
                            fields={[
                                { key: 'activity', label: 'Activity', type: 'text', required: true },
                                { key: 'organization', label: 'Organization', type: 'text' },
                                { key: 'role', label: 'Role', type: 'text' },
                                { key: 'start_date', label: 'Start Date', type: 'month' },
                                { key: 'end_date', label: 'End Date', type: 'month' },
                                { key: 'description', label: 'Description', type: 'textarea' },
                                { key: 'proof_url', label: 'Proof', type: 'file', accept: '.pdf,.jpg,.png' }
                            ]}
                            onSave={(items: any[]) => studentApi.updateExtracurricular(items)}
                            onSuccess={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            sectionKey="extracurricular"
                            showSuccess={showSaveSuccess}
                        />
                    )}
                    {activeSection === 'resume' && (
                        <ResumeSection
                            profile={profile}
                            onSave={loadProfile}
                            saving={saving}
                            setSaving={setSaving}
                            showSuccess={showSaveSuccess}
                        />
                    )}
                </div>
            </main>

            {/* Save success toast */}
            {saveSuccess && (
                <div className="fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-fadeIn">
                    <FiCheck /> Saved successfully!
                </div>
            )}
        </div>
    );
}

// ============== Section Components ==============

function BasicDetailsSection({ profile, onSave, saving, setSaving, showSuccess }: any) {
    const [formData, setFormData] = useState({
        date_of_birth: profile.date_of_birth?.split('T')[0] || '',
        gender: profile.gender || '',
        phone: profile.phone || '',
        personal_email: profile.personal_email || '',
        linkedin_url: profile.linkedin_url || '',
        github_url: profile.github_url || '',
        portfolio_url: profile.portfolio_url || '',
        batch: profile.batch || ''
    });

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSaving('photo');
        const formData = new FormData();
        formData.append('file', file);

        try {
            // Use the API method
            await studentApi.uploadProfilePhoto(file);



            await onSave();
            showSuccess('photo');
        } catch (err) {
            alert('Failed to upload photo');
        } finally {
            setSaving(null);
        }
    };

    const handleSave = async () => {
        setSaving('basic');
        try {
            await studentApi.updateBasicDetails(formData);
            await onSave();
            showSuccess('basic');
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to save');
        } finally {
            setSaving(null);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Basic Details</h1>
                    <p className="text-gray-600 mt-1">Your personal information (some fields are read-only)</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving === 'basic'}
                    className="btn btn-primary flex items-center gap-2"
                >
                    {saving === 'basic' ? (
                        <><span className="animate-spin">⟳</span> Saving...</>
                    ) : (
                        <><FiSave /> Save Changes</>
                    )}
                </button>
            </div>

            {/* Photo Upload Section */}
            <div className="card p-6 mb-6 flex items-center gap-6">
                <div className="relative group">
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 border-2 border-white shadow-md">
                        {profile.profile_photo_url ? (
                            <SecureImage
                                path={profile.profile_photo_url}
                                alt="Profile"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <FiUser className="w-10 h-10" />
                            </div>
                        )}

                        {/* Overlay with upload icon */}
                        <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                            <FiUpload className="text-white w-6 h-6" />
                            <input
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={handlePhotoUpload}
                                disabled={saving === 'photo'}
                            />
                        </label>
                    </div>
                    {saving === 'photo' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full">
                            <span className="animate-spin text-indigo-600">⟳</span>
                        </div>
                    )}
                </div>
                <div>
                    <h3 className="font-semibold text-gray-900">Profile Photo</h3>
                    <p className="text-sm text-gray-500 mb-2">Upload a professional photo (JPG, PNG). Max 2MB.</p>
                </div>
            </div>

            {/* Read-only section */}
            <div className="card p-6 mb-6">
                <h3 className="font-semibold text-gray-700 mb-4">Official Details (Read-Only)</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Full Name</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">{profile.name}</div>
                    </div>
                    <div>
                        <label className="label">Registration Number</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">{profile.registration_number}</div>
                    </div>
                    <div>
                        <label className="label">College Email</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">{profile.email}</div>
                    </div>
                    <div>
                        <label className="label">Course</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">{profile.course}</div>
                    </div>
                    <div>
                        <label className="label">Branch</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">{profile.branch}</div>
                    </div>
                    <div>
                        <label className="label">Overall CGPA</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">
                            {profile.cgpa ? `${profile.cgpa} / 10` : '-'}
                        </div>
                    </div>
                    <div>
                        <label className="label">Overall CGPA (In %)</label>
                        <div className="p-3 bg-gray-100 rounded-lg border text-gray-700">
                            {profile.cgpa ? `${(profile.cgpa * 10).toFixed(1)}%` : '-'}
                        </div>
                    </div>

                </div>
            </div>

            {/* Editable section */}
            <div className="card p-6">
                <h3 className="font-semibold text-gray-700 mb-4">Additional Information</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Date of Birth</label>
                        <input
                            type="date"
                            className="input"
                            value={formData.date_of_birth}
                            onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="label">Passing Out Year</label>
                        <input
                            type="number"
                            className="input"
                            placeholder="2025"
                            min="2000"
                            max="2035"
                            value={formData.batch}
                            onChange={e => setFormData({ ...formData, batch: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="label">Gender</label>
                        <select
                            className="input"
                            value={formData.gender}
                            onChange={e => setFormData({ ...formData, gender: e.target.value })}
                        >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                    </div>
                    <div>
                        <label className="label">Phone Number</label>
                        <input
                            type="tel"
                            className="input"
                            placeholder="+91 XXXXXXXXXX"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="label">Personal Email</label>
                        <input
                            type="email"
                            className="input"
                            placeholder="your.email@gmail.com"
                            value={formData.personal_email}
                            onChange={e => setFormData({ ...formData, personal_email: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="label">LinkedIn URL</label>
                        <input
                            type="url"
                            className="input"
                            placeholder="https://linkedin.com/in/yourprofile"
                            value={formData.linkedin_url}
                            onChange={e => setFormData({ ...formData, linkedin_url: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="label">GitHub URL</label>
                        <input
                            type="url"
                            className="input"
                            placeholder="https://github.com/yourusername"
                            value={formData.github_url}
                            onChange={e => setFormData({ ...formData, github_url: e.target.value })}
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="label">Portfolio URL</label>
                        <input
                            type="url"
                            className="input"
                            placeholder="https://yourportfolio.com"
                            value={formData.portfolio_url}
                            onChange={e => setFormData({ ...formData, portfolio_url: e.target.value })}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function AcademicSection({ profile, onSave, saving, setSaving, showSuccess }: any) {
    const [education10th, setEducation10th] = useState(profile.education_10th || {});
    const [education12th, setEducation12th] = useState(profile.education_12th || {});
    const [semesterGrades, setSemesterGrades] = useState<any>(profile.semester_grades || {});

    const handleSave = async () => {
        setSaving('academic');
        try {
            await studentApi.updateAcademic({
                education_10th: education10th,
                education_12th: education12th,
                semester_grades: semesterGrades
            });
            await onSave();
            showSuccess('academic');
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to save');
        } finally {
            setSaving(null);
        }
    };

    const addSemester = () => {
        const semNum = Object.keys(semesterGrades).length + 1;
        setSemesterGrades({ ...semesterGrades, [`sem${semNum}`]: { gpa: '', credits: '' } });
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Education Details</h1>
                    <p className="text-gray-600 mt-1">Your academic background and grades</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving === 'academic'}
                    className="btn btn-primary flex items-center gap-2"
                >
                    {saving === 'academic' ? (
                        <><span className="animate-spin">⟳</span> Saving...</>
                    ) : (
                        <><FiSave /> Save Changes</>
                    )}
                </button>
            </div>

            {/* 10th Education */}
            <div className="card p-6 mb-6">
                <h3 className="font-semibold text-gray-700 mb-4">10th Standard</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Percentage</label>
                        <input
                            type="number"
                            step="0.01"
                            max="100"
                            className="input"
                            placeholder="95.5"
                            value={education10th.percentage || ''}
                            onChange={e => setEducation10th({ ...education10th, percentage: parseFloat(e.target.value) || '' })}
                        />
                    </div>
                    <div>
                        <label className="label">Board</label>
                        <select
                            className="input"
                            value={education10th.board || ''}
                            onChange={e => setEducation10th({ ...education10th, board: e.target.value })}
                        >
                            <option value="">Select Board</option>
                            <option value="CBSE">CBSE</option>
                            <option value="ICSE">ICSE</option>
                            <option value="State Board">State Board</option>
                            <option value="IB">IB</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="label">Year of Passing</label>
                        <input
                            type="number"
                            className="input"
                            placeholder="2019"
                            value={education10th.year || ''}
                            onChange={e => setEducation10th({ ...education10th, year: parseInt(e.target.value) || '' })}
                        />
                    </div>
                    <div>
                        <label className="label">School Name</label>
                        <input
                            type="text"
                            className="input"
                            placeholder="Delhi Public School"
                            value={education10th.school || ''}
                            onChange={e => setEducation10th({ ...education10th, school: e.target.value })}
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="label">10th Marksheet</label>
                        <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="input"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    try {
                                        const response = await studentApi.uploadDocument(file, 'marksheets');
                                        // Backend returns { path: "..." }, not url
                                        setEducation10th({ ...education10th, marksheet_url: response.data.path });
                                    } catch (err) {
                                        alert('Upload failed');
                                    }
                                }
                            }}
                        />
                        {education10th.marksheet_url && (
                            <button
                                type="button"
                                onClick={() => handleViewDocument(education10th.marksheet_url)}
                                className="text-sm text-indigo-600 mt-1 block hover:underline text-left"
                            >
                                ✓ View uploaded marksheet
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 12th Education */}
            <div className="card p-6 mb-6">
                <h3 className="font-semibold text-gray-700 mb-4">12th Standard</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Percentage</label>
                        <input
                            type="number"
                            step="0.01"
                            max="100"
                            className="input"
                            placeholder="92.0"
                            value={education12th.percentage || ''}
                            onChange={e => setEducation12th({ ...education12th, percentage: parseFloat(e.target.value) || '' })}
                        />
                    </div>
                    <div>
                        <label className="label">Board</label>
                        <select
                            className="input"
                            value={education12th.board || ''}
                            onChange={e => setEducation12th({ ...education12th, board: e.target.value })}
                        >
                            <option value="">Select Board</option>
                            <option value="CBSE">CBSE</option>
                            <option value="ICSE">ICSE</option>
                            <option value="State Board">State Board</option>
                            <option value="IB">IB</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="label">Year of Passing</label>
                        <input
                            type="number"
                            className="input"
                            placeholder="2021"
                            value={education12th.year || ''}
                            onChange={e => setEducation12th({ ...education12th, year: parseInt(e.target.value) || '' })}
                        />
                    </div>
                    <div>
                        <label className="label">School Name</label>
                        <input
                            type="text"
                            className="input"
                            placeholder="Delhi Public School"
                            value={education12th.school || ''}
                            onChange={e => setEducation12th({ ...education12th, school: e.target.value })}
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="label">Stream</label>
                        <select
                            className="input"
                            value={education12th.stream || ''}
                            onChange={e => setEducation12th({ ...education12th, stream: e.target.value })}
                        >
                            <option value="">Select Stream</option>
                            <option value="Science (PCM)">Science (PCM)</option>
                            <option value="Science (PCB)">Science (PCB)</option>
                            <option value="Commerce">Commerce</option>
                            <option value="Arts">Arts</option>
                        </select>
                    </div>
                    <div className="col-span-2">
                        <label className="label">12th Marksheet</label>
                        <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="input"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    try {
                                        const response = await studentApi.uploadDocument(file, 'marksheets');
                                        // Backend returns { path: "..." }, not url
                                        setEducation12th({ ...education12th, marksheet_url: response.data.path });
                                    } catch (err) {
                                        alert('Upload failed');
                                    }
                                }
                            }}
                        />
                        {education12th.marksheet_url && (
                            <button
                                type="button"
                                onClick={() => handleViewDocument(education12th.marksheet_url)}
                                className="text-sm text-indigo-600 mt-1 block hover:underline text-left"
                            >
                                ✓ View uploaded marksheet
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Semester Grades */}
            <div className="card p-6">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold text-gray-700">Semester-wise GPA</h3>
                    <button onClick={addSemester} className="btn btn-secondary btn-sm flex items-center gap-1">
                        <FiPlus /> Add Semester
                    </button>
                </div>
                <div className="grid grid-cols-4 gap-4">
                    {Object.entries(semesterGrades).map(([sem, data]: [string, any], idx) => (
                        <div key={sem} className="p-4 border rounded-lg">
                            <label className="label text-sm">Semester {idx + 1}</label>
                            <input
                                type="number"
                                step="0.01"
                                max="10"
                                className="input text-center"
                                placeholder="GPA"
                                value={data.gpa || ''}
                                onChange={e => setSemesterGrades({
                                    ...semesterGrades,
                                    [sem]: { ...data, gpa: parseFloat(e.target.value) || '' }
                                })}
                            />
                        </div>
                    ))}
                </div>
                {Object.keys(semesterGrades).length === 0 && (
                    <p className="text-gray-500 text-center py-4">Click "Add Semester" to add your semester GPAs</p>
                )}
            </div>
        </div>
    );
}

function ListSection({
    title, description, items, fields, onSave, onSuccess, saving, setSaving, sectionKey, showSuccess
}: any) {
    const [localItems, setLocalItems] = useState(items);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    useEffect(() => {
        setLocalItems(items);
    }, [items]);

    const handleSave = async () => {
        setSaving(sectionKey);
        try {
            await onSave(localItems);
            await onSuccess();
            showSuccess(sectionKey);
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to save');
        } finally {
            setSaving(null);
        }
    };

    const addItem = () => {
        const newItem: any = { id: `temp_${Date.now()}` };
        fields.forEach((f: any) => {
            if (f.type === 'tags' || f.type === 'multifile') {
                newItem[f.key] = [];
            } else if (f.type === 'checkbox') {
                newItem[f.key] = false;
            } else {
                newItem[f.key] = '';
            }
        });
        setLocalItems([...localItems, newItem]);
        setEditingIndex(localItems.length);
    };

    const removeItem = (index: number) => {
        setLocalItems(localItems.filter((_: any, i: number) => i !== index));
        setEditingIndex(null);
    };

    const updateItem = (index: number, key: string, value: any) => {
        const updated = [...localItems];
        updated[index] = { ...updated[index], [key]: value };
        setLocalItems(updated);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
                    <p className="text-gray-600 mt-1">{description}</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={addItem} className="btn btn-secondary flex items-center gap-2">
                        <FiPlus /> Add New
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving === sectionKey}
                        className="btn btn-primary flex items-center gap-2"
                    >
                        {saving === sectionKey ? (
                            <><span className="animate-spin">⟳</span> Saving...</>
                        ) : (
                            <><FiSave /> Save All</>
                        )}
                    </button>
                </div>
            </div>

            {localItems.length === 0 ? (
                <div className="card p-12 text-center">
                    <p className="text-gray-500 mb-4">No items added yet</p>
                    <button onClick={addItem} className="btn btn-primary">
                        <FiPlus className="mr-2" /> Add Your First Entry
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {localItems.map((item: any, index: number) => (
                        <div key={item.id || index} className="card p-6">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="font-semibold text-gray-800">
                                    {item[fields[0].key] || `Entry ${index + 1}`}
                                </h3>
                                <div className="flex gap-2">
                                    {editingIndex !== index ? (
                                        <button
                                            onClick={() => setEditingIndex(index)}
                                            className="text-indigo-600 hover:text-indigo-800 text-sm"
                                        >
                                            Edit
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setEditingIndex(null)}
                                            className="text-green-600 hover:text-green-800 text-sm"
                                        >
                                            Done
                                        </button>
                                    )}
                                    <button
                                        onClick={() => removeItem(index)}
                                        className="text-red-600 hover:text-red-800"
                                    >
                                        <FiTrash2 />
                                    </button>
                                </div>
                            </div>

                            {editingIndex === index ? (
                                <div className="grid grid-cols-2 gap-4">
                                    {fields.map((field: any) => (
                                        <div key={field.key} className={field.type === 'textarea' ? 'col-span-2' : ''}>
                                            <label className="label">
                                                {field.label}
                                                {field.required && <span className="text-red-500">*</span>}
                                            </label>
                                            {field.type === 'select' ? (
                                                <select
                                                    className="input"
                                                    value={item[field.key] || ''}
                                                    onChange={e => updateItem(index, field.key, e.target.value)}
                                                >
                                                    <option value="">Select...</option>
                                                    {field.options.map((opt: string) => (
                                                        <option key={opt} value={opt}>{opt}</option>
                                                    ))}
                                                </select>
                                            ) : field.type === 'textarea' ? (
                                                <textarea
                                                    className="input min-h-[100px]"
                                                    value={item[field.key] || ''}
                                                    onChange={e => updateItem(index, field.key, e.target.value)}
                                                    placeholder={field.label}
                                                />
                                            ) : field.type === 'checkbox' ? (
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={item[field.key] || false}
                                                        onChange={e => updateItem(index, field.key, e.target.checked)}
                                                    />
                                                    <span className="text-gray-700">{field.label}</span>
                                                </label>
                                            ) : field.type === 'tags' ? (
                                                <div>
                                                    <div className="flex gap-2 mb-2">
                                                        <input
                                                            type="text"
                                                            className="input flex-1"
                                                            placeholder={`Add ${field.label.toLowerCase().replace('(comma separated)', '').trim()}...`}
                                                            onKeyPress={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                                                if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    const input = e.currentTarget;
                                                                    const value = input.value.trim();
                                                                    if (value) {
                                                                        const current = item[field.key] || [];
                                                                        if (!current.includes(value)) {
                                                                            updateItem(index, field.key, [...current, value]);
                                                                        }
                                                                        input.value = '';
                                                                    }
                                                                }
                                                            }}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-secondary px-3"
                                                            onClick={(e) => {
                                                                const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                                                                const value = input.value.trim();
                                                                if (value) {
                                                                    const current = item[field.key] || [];
                                                                    if (!current.includes(value)) {
                                                                        updateItem(index, field.key, [...current, value]);
                                                                    }
                                                                    input.value = '';
                                                                }
                                                            }}
                                                        >
                                                            <FiPlus />
                                                        </button>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {(item[field.key] || []).map((tag: string, tagIdx: number) => (
                                                            <span key={tagIdx} className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm">
                                                                {tag}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const current = item[field.key] || [];
                                                                        updateItem(index, field.key, current.filter((_: string, i: number) => i !== tagIdx));
                                                                    }}
                                                                    className="hover:text-red-500 ml-1"
                                                                >
                                                                    <FiX className="w-3 h-3" />
                                                                </button>
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : field.type === 'multifile' ? (
                                                <div className="col-span-2">
                                                    <input
                                                        type="file"
                                                        accept={field.accept}
                                                        multiple
                                                        className="input mb-2"
                                                        onChange={async (e) => {
                                                            const files = e.target.files;
                                                            if (files && files.length > 0) {
                                                                const currentUrls = item[field.key] || [];
                                                                for (let i = 0; i < files.length; i++) {
                                                                    try {
                                                                        const response = await studentApi.uploadDocument(files[i], 'screenshots');
                                                                        currentUrls.push(response.data.path);
                                                                    } catch (err) {
                                                                        alert(`Failed to upload ${files[i].name}`);
                                                                    }
                                                                }
                                                                updateItem(index, field.key, [...currentUrls]);
                                                            }
                                                        }}
                                                    />
                                                    {(item[field.key] || []).length > 0 && (
                                                        <div className="flex flex-wrap gap-3 mt-2">
                                                            {(item[field.key] || []).map((url: string, imgIdx: number) => (
                                                                <div key={imgIdx} className="relative group">
                                                                    <div key={imgIdx} className="relative group cursor-pointer" onClick={() => handleViewDocument(url)}>
                                                                        <SecureImage
                                                                            path={url}
                                                                            alt={`Screenshot ${imgIdx + 1}`}
                                                                            className="w-24 h-24 object-cover rounded-lg border hover:opacity-80 transition-opacity"
                                                                        />
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            const current = item[field.key] || [];
                                                                            updateItem(index, field.key, current.filter((_: string, i: number) => i !== imgIdx));
                                                                        }}
                                                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    >
                                                                        <FiX className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : field.type === 'file' ? (
                                                <div>
                                                    <input
                                                        type="file"
                                                        accept={field.accept}
                                                        className="input"
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) {
                                                                try {
                                                                    const response = await studentApi.uploadDocument(file, sectionKey);
                                                                    // Backend returns { path: "..." }, not url
                                                                    updateItem(index, field.key, response.data.path);
                                                                } catch (err) {
                                                                    alert('Upload failed');
                                                                }
                                                            }
                                                        }}
                                                    />
                                                    {item[field.key] && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleViewDocument(item[field.key])}
                                                            className="text-sm text-indigo-600 mt-1 block hover:underline text-left"
                                                        >
                                                            ✓ View uploaded file
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <input
                                                    type={field.type || 'text'}
                                                    className="input"
                                                    value={item[field.key] || ''}
                                                    onChange={e => updateItem(index, field.key, e.target.value)}
                                                    placeholder={field.label}
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 gap-2 text-sm text-gray-600">
                                    {fields.slice(1, 4).map((field: any) => (
                                        item[field.key] && (
                                            <div key={field.key}>
                                                <span className="text-gray-400">{field.label}: </span>
                                                {Array.isArray(item[field.key]) ? item[field.key].join(', ') : item[field.key]}
                                            </div>
                                        )
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function ResumeSection({ profile, onSave, saving, setSaving, showSuccess }: any) {
    const [uploading, setUploading] = useState(false);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.pdf')) {
            alert('Please upload a PDF file');
            return;
        }

        setUploading(true);
        try {
            await studentApi.uploadResume(file);
            await onSave();
            showSuccess('resume');
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div>
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Resume</h1>
                <p className="text-gray-600 mt-1">Upload your latest resume (PDF format only)</p>
            </div>

            <div className="card p-8">
                {profile.resume_url ? (
                    <div className="text-center">
                        <div className="w-20 h-20 bg-indigo-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                            <FiFileText className="w-10 h-10 text-indigo-600" />
                        </div>
                        <p className="font-medium text-gray-800 mb-2">Resume Uploaded</p>
                        <button
                            type="button"
                            onClick={() => handleViewDocument(profile.resume_url)}
                            className="text-indigo-600 hover:underline mb-4 block"
                        >
                            View Current Resume
                        </button>
                        <label className="btn btn-secondary cursor-pointer">
                            {uploading ? 'Uploading...' : 'Upload New Resume'}
                            <input type="file" accept=".pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
                        </label>
                    </div>
                ) : (
                    <div className="text-center">
                        <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                            <FiUpload className="w-10 h-10 text-gray-400" />
                        </div>
                        <p className="text-gray-600 mb-4">No resume uploaded yet</p>
                        <label className="btn btn-primary cursor-pointer">
                            {uploading ? 'Uploading...' : 'Upload Resume'}
                            <input type="file" accept=".pdf" className="hidden" onChange={handleUpload} disabled={uploading} />
                        </label>
                    </div>
                )}
            </div>
        </div>
    );
}
