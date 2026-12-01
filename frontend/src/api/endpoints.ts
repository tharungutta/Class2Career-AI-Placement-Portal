import { apiRequest, getCookie, refreshCsrfToken } from './client'
import type {
  AdminApplicationRecordDto,
  AdminBroadcastResultDto,
  AdminDashboardDto,
  AdminProctoringLogDto,
  AdminRecruiterSummaryDto,
  AdminStudentSummaryDto,
  AiPrepRoadmapDto,
  AlumniInsightDto,
  ApplicationStatus,
  AtsReportDto,
  CompanyProfileDto,
  DepartmentReportRowDto,
  DriveReminderResultDto,
  LearningRoadmapDto,
  NotificationSummaryDto,
  PlacementDriveDto,
  PlacementPolicyDto,
  PostingDetailDto,
  PostingSummaryDto,
  PostingType,
  ProctoringEventDto,
  RecruiterApplicantDto,
  RecruiterPostingAnalyticsDto,
  SkillAttemptHistoryGroupDto,
  SkillDto,
  SkillQuizDto,
  SkillQuizResultDto,
  StudentApplicationDto,
  StudentPolicyStatusDto,
  StudentProfileDto,
  UserDto,
} from '@/types/api'

export const authApi = {
  csrf: () => refreshCsrfToken(),
  me: () => apiRequest<UserDto>('/api/auth/me', { skipAuthRedirect: true }),
  touch: () =>
    apiRequest<void>('/api/auth/touch', {
      method: 'POST',
      skipAuthRedirect: true,
    }),
  touchKeepalive: () => {
    const xsrf = getCookie('XSRF-TOKEN')
    const headers: Record<string, string> = {}
    if (xsrf) {
      headers['X-XSRF-TOKEN'] = xsrf
    }
    return fetch('/api/auth/touch', {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
      headers,
    }).catch(() => {})
  },
  googleConfig: () =>
    apiRequest<{ enabled: boolean; clientId: string }>('/api/auth/google-config', {
      skipAuthRedirect: true,
    }),
  googleLogin: async (
    credential: string,
    role?: 'STUDENT' | 'RECRUITER' | 'ADMIN',
    companyName?: string
  ) => {
    const user = await apiRequest<UserDto>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        credential,
        role: role ?? null,
        companyName: companyName?.trim() || null,
      }),
      skipAuthRedirect: true,
    })
    await refreshCsrfToken()
    return user
  },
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
  missedOpportunities: () => apiRequest<PostingSummaryDto[]>('/api/students/me/missed-opportunities'),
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
  getSkillHistory: () =>
    apiRequest<SkillAttemptHistoryGroupDto[]>('/api/students/me/skill-history'),
  submitSkillQuiz: (
    skillId: number,
    answers: number[],
    quizSessionToken?: string,
    autoSubmittedReason?: string | null,
    proctoringEvents?: ProctoringEventDto[]
  ) =>
    apiRequest<SkillQuizResultDto>(`/api/students/me/skill-tests/${skillId}/submit`, {
      method: 'POST',
      body: JSON.stringify({
        quizSessionToken: quizSessionToken ?? null,
        answers,
        autoSubmittedReason: autoSubmittedReason ?? null,
        proctoringEvents: proctoringEvents ?? [],
      }),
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
  analytics: () => apiRequest<RecruiterPostingAnalyticsDto[]>('/api/recruiter/analytics'),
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
    hiringRounds?: string[]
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
      hiringRounds?: string[]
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
  clonePosting: (id: number) =>
    apiRequest<PostingSummaryDto>(`/api/recruiter/postings/${id}/clone`, {
      method: 'POST',
    }),
  listApplicants: (postingId: number) =>
    apiRequest<RecruiterApplicantDto[]>(`/api/recruiter/postings/${postingId}/applicants`),
  updateApplicationStatus: (
    applicationId: number,
    status: ApplicationStatus,
    note?: string,
    currentRoundIndex?: number
  ) =>
    apiRequest<RecruiterApplicantDto>(`/api/recruiter/applications/${applicationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note: note || '', currentRoundIndex: currentRoundIndex ?? null }),
    }),
  saveEvaluation: (
    applicationId: number,
    payload: {
      dsaScore: number | null
      systemDesignScore: number | null
      hrScore: number | null
      evaluationSummary: string | null
    }
  ) =>
    apiRequest<RecruiterApplicantDto>(`/api/recruiter/applications/${applicationId}/evaluation`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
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
  students: () => apiRequest<AdminStudentSummaryDto[]>('/api/admin/students'),
  recruiters: () => apiRequest<AdminRecruiterSummaryDto[]>('/api/admin/recruiters'),
  verifyRecruiter: (userId: number, verified: boolean) =>
    apiRequest<void>(`/api/admin/recruiters/${userId}/verify?verified=${verified}`, {
      method: 'PATCH',
    }),
  openings: () => apiRequest<PostingSummaryDto[]>('/api/admin/openings'),
  broadcastOpening: (postingId: number) =>
    apiRequest<AdminBroadcastResultDto>(`/api/admin/openings/${postingId}/broadcast`, {
      method: 'POST',
    }),
  applications: (status?: ApplicationStatus) =>
    apiRequest<AdminApplicationRecordDto[]>(
      status ? `/api/admin/applications?status=${status}` : '/api/admin/applications'
    ),
  departmentReport: () => apiRequest<DepartmentReportRowDto[]>('/api/admin/department-report'),
  proctoringLogs: () => apiRequest<AdminProctoringLogDto[]>('/api/admin/proctoring-logs'),
  overrideProctoring: (attemptId: number, note?: string) =>
    apiRequest<void>(`/api/admin/proctoring-logs/${attemptId}/override`, {
      method: 'POST',
      body: JSON.stringify({ note: note || '' }),
    }),
  getPolicy: () => apiRequest<PlacementPolicyDto>('/api/admin/policy'),
  updatePolicy: (payload: Omit<PlacementPolicyDto, 'updatedAt'>) =>
    apiRequest<PlacementPolicyDto>('/api/admin/policy', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  sendDriveReminders: () =>
    apiRequest<DriveReminderResultDto>('/api/admin/drives/send-reminders', {
      method: 'POST',
    }),
}

export const companyApi = {
  list: () => apiRequest<CompanyProfileDto[]>('/api/companies'),
  listInsights: (recruiterId: number) =>
    apiRequest<AlumniInsightDto[]>(`/api/companies/${recruiterId}/insights`),
  createInsight: (
    recruiterId: number,
    payload: {
      graduationYear: number | null
      currentRole: string
      insightType: string
      roundDetails: string
      resumeTips: string | null
      referralAvailable: boolean
    }
  ) =>
    apiRequest<AlumniInsightDto>(`/api/companies/${recruiterId}/insights`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const policyApi = {
  myStatus: () => apiRequest<StudentPolicyStatusDto>('/api/policy'),
}

export const driveApi = {
  listUpcoming: () => apiRequest<PlacementDriveDto[]>('/api/drives'),
}

export const notificationApi = {
  list: () => apiRequest<NotificationSummaryDto>('/api/notifications'),
  markRead: (id: number) =>
    apiRequest<NotificationSummaryDto>(`/api/notifications/${id}/read`, {
      method: 'POST',
    }),
  markAllRead: () =>
    apiRequest<NotificationSummaryDto>('/api/notifications/read-all', {
      method: 'POST',
    }),
}
