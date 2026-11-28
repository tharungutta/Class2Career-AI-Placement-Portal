import { apiRequest, refreshCsrfToken } from './client'
import type {
  AdminDashboardDto,
  AiPrepRoadmapDto,
  ApplicationStatus,
  AtsReportDto,
  CompanyProfileDto,
  LearningRoadmapDto,
  PlacementDriveDto,
  PostingDetailDto,
  PostingSummaryDto,
  PostingType,
  RecruiterApplicantDto,
  SkillDto,
  SkillQuizDto,
  SkillQuizResultDto,
  StudentApplicationDto,
  StudentProfileDto,
  UserDto,
} from '@/types/api'

export const authApi = {
  csrf: () => refreshCsrfToken(),
  me: () => apiRequest<UserDto>('/api/auth/me', { skipAuthRedirect: true }),
  login: async (email: string, password: string) => {
    const user = await apiRequest<UserDto>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    })
    await refreshCsrfToken()
    return user
  },
  register: async (payload: {
    fullName: string
    email: string
    password: string
    role: 'STUDENT' | 'RECRUITER'
    companyName?: string
    department?: string
    graduationYear?: number
    cgpa?: number
  }) => {
    const user = await apiRequest<UserDto>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRedirect: true,
    })
    await refreshCsrfToken()
    return user
  },
  logout: async () => {
    await apiRequest<void>('/api/auth/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    })
    await refreshCsrfToken()
  },
}

export const skillApi = {
  list: () => apiRequest<SkillDto[]>('/api/skills'),
}

export const studentApi = {
  getProfile: () => apiRequest<StudentProfileDto>('/api/students/me'),
  updateProfile: (payload: {
    fullName: string
    department: string | null
    graduationYear: number | null
    cgpa: number | null
    bio: string | null
    skillIds: number[]
  }) =>
    apiRequest<StudentProfileDto>('/api/students/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateSkills: (skillIds: number[]) =>
    apiRequest<StudentProfileDto>('/api/students/me/skills', {
      method: 'PUT',
      body: JSON.stringify({ skillIds }),
    }),
  recommendations: () => apiRequest<PostingSummaryDto[]>('/api/students/me/recommendations'),
  updateRoadmapProgress: (payload: {
    postingId: number
    skillId: number
    learningResourceId: number
    completed: boolean
  }) =>
    apiRequest<LearningRoadmapDto>('/api/students/me/roadmap-progress', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  uploadPhoto: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiRequest<StudentProfileDto>('/api/students/me/photo', {
      method: 'POST',
      body: form,
    })
  },
  deletePhoto: () =>
    apiRequest<StudentProfileDto>('/api/students/me/photo', {
      method: 'DELETE',
    }),
  uploadResume: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiRequest<StudentProfileDto>('/api/students/me/resume', {
      method: 'POST',
      body: form,
    })
  },
  deleteResume: () =>
    apiRequest<StudentProfileDto>('/api/students/me/resume', {
      method: 'DELETE',
    }),
  getAtsReport: () => apiRequest<AtsReportDto>('/api/students/me/ats-report'),
  runAtsCheck: () =>
    apiRequest<AtsReportDto>('/api/students/me/ats-check', {
      method: 'POST',
    }),
  uploadAndCheckAts: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiRequest<AtsReportDto>('/api/students/me/ats-check/upload', {
      method: 'POST',
      body: form,
    })
  },
  getSkillQuiz: (skillId: number) =>
    apiRequest<SkillQuizDto>(`/api/students/me/skill-tests/${skillId}`),
  submitSkillQuiz: (skillId: number, answers: number[]) =>
    apiRequest<SkillQuizResultDto>(`/api/students/me/skill-tests/${skillId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  getAiRoadmap: (postingId: number, customDays?: number) => {
    const qs = customDays ? `?customDays=${customDays}` : ''
    return apiRequest<AiPrepRoadmapDto>(`/api/students/me/ai-roadmap/${postingId}${qs}`)
  },
}

export const postingApi = {
  list: (params: {
    keyword?: string
    type?: PostingType | ''
    location?: string
    skillIds?: number[]
  }) => {
    const search = new URLSearchParams()
    if (params.keyword?.trim()) search.set('keyword', params.keyword.trim())
    if (params.type) search.set('type', params.type)
    if (params.location?.trim()) search.set('location', params.location.trim())
    if (params.skillIds && params.skillIds.length > 0) {
      params.skillIds.forEach((id) => search.append('skillIds', String(id)))
    }
    const qs = search.toString()
    return apiRequest<PostingSummaryDto[]>(`/api/postings${qs ? `?${qs}` : ''}`)
  },
  detail: (id: number) => apiRequest<PostingDetailDto>(`/api/postings/${id}`),
  apply: (id: number, coverNote?: string) =>
    apiRequest<StudentApplicationDto>(`/api/postings/${id}/apply`, {
      method: 'POST',
      body: JSON.stringify({ coverNote: coverNote || '' }),
    }),
}

export const applicationApi = {
  mine: () => apiRequest<StudentApplicationDto[]>('/api/applications/me'),
}

export const recruiterApi = {
  getCompany: () => apiRequest<CompanyProfileDto>('/api/recruiter/company'),
  updateCompany: (payload: {
    companyName: string
    industry: string | null
    website: string | null
    location: string | null
    description: string | null
    contactEmail: string | null
  }) =>
    apiRequest<CompanyProfileDto>('/api/recruiter/company', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  listPostings: () => apiRequest<PostingSummaryDto[]>('/api/recruiter/postings'),
  createPosting: (payload: {
    title: string
    companyName?: string
    postingType: PostingType
    location: string
    compensation: string | null
    description: string
    minCgpa: number | null
    eligibleDepartments: string[]
    eligibleGraduationYear: number | null
    applicationDeadline?: string | null
    requiredSkillIds: number[]
    publishImmediately: boolean
  }) =>
    apiRequest<PostingSummaryDto>('/api/recruiter/postings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePosting: (
    id: number,
    payload: {
      title: string
      companyName?: string
      postingType: PostingType
      location: string
      compensation: string | null
      description: string
      minCgpa: number | null
      eligibleDepartments: string[]
      eligibleGraduationYear: number | null
      applicationDeadline?: string | null
      requiredSkillIds: number[]
      publishImmediately: boolean
    }
  ) =>
    apiRequest<PostingSummaryDto>(`/api/recruiter/postings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  publishPosting: (id: number) =>
    apiRequest<PostingSummaryDto>(`/api/recruiter/postings/${id}/publish`, {
      method: 'POST',
    }),
  closePosting: (id: number) =>
    apiRequest<PostingSummaryDto>(`/api/recruiter/postings/${id}/close`, {
      method: 'POST',
    }),
  listApplicants: (postingId: number) =>
    apiRequest<RecruiterApplicantDto[]>(`/api/recruiter/postings/${postingId}/applicants`),
  updateApplicationStatus: (
    applicationId: number,
    status: ApplicationStatus,
    note?: string
  ) =>
    apiRequest<RecruiterApplicantDto>(`/api/recruiter/applications/${applicationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note: note || '' }),
    }),
  listDrives: () => apiRequest<PlacementDriveDto[]>('/api/recruiter/drives'),
  createDrive: (payload: {
    postingId: number
    title: string
    driveDate: string
    locationOrMode: string
    instructions: string | null
  }) =>
    apiRequest<PlacementDriveDto>('/api/recruiter/drives', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteDrive: (driveId: number) =>
    apiRequest<void>(`/api/recruiter/drives/${driveId}`, {
      method: 'DELETE',
    }),
}

export const adminApi = {
  dashboard: () => apiRequest<AdminDashboardDto>('/api/admin/dashboard'),
}

export const companyApi = {
  list: () => apiRequest<CompanyProfileDto[]>('/api/companies'),
}

export const driveApi = {
  listUpcoming: () => apiRequest<PlacementDriveDto[]>('/api/drives'),
}
