export type Role = 'STUDENT' | 'RECRUITER' | 'ADMIN'
export type PostingType = 'JOB' | 'INTERNSHIP'
export type PostingStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'
export type ApplicationStatus = 'APPLIED' | 'SHORTLISTED' | 'SELECTED' | 'REJECTED'
export type ResourceType = 'DOCUMENTATION' | 'GUIDE' | 'COURSE' | 'ARTICLE' | 'VIDEO' | 'EXERCISE'

export interface UserDto {
  id: number
  email: string
  fullName: string
  role: Role
}

export interface SkillDto {
  id: number
  name: string
  category: string
  description: string | null
}

export interface StudentProfileDto {
  userId: number
  fullName: string
  email: string
  department: string | null
  graduationYear: number | null
  cgpa: number | null
  bio: string | null
  hasPhoto: boolean
  photoUrl: string | null
  hasResume: boolean
  resumeFilename: string | null
  resumeUrl: string | null
  resumeUpdatedAt: string | null
  atsScore: number | null
  atsGrade: string | null
  atsAnalyzedAt: string | null
  atsEligibleToApply: boolean
  skills: SkillDto[]
}

export interface AtsCategoryScoreDto {
  key: string
  label: string
  score: number
  maxScore: number
  deductionsCount: number
  status: 'GOOD' | 'WARN' | 'CRITICAL' | string
}

export interface AtsDeficitDto {
  categoryKey: string
  categoryLabel: string
  title: string
  suggestion: string
  pointsDeducted: number
  impact: string
}

export interface AtsRagSourceDto {
  sourceType: string
  title: string
  relevancePercent: number
  excerpt: string
  matchedTerms: string[]
  missingTerms: string[]
}

export interface AtsReportDto {
  score: number
  grade: string
  issuesFound: number
  pointsDeducted: number
  eligibleToApply: boolean
  requiredScore: number
  verdict: string
  topFixes: string[]
  categories: AtsCategoryScoreDto[]
  deficits: AtsDeficitDto[]
  matchedKeywords: string[]
  recommendedKeywords: string[]
  detectedSections: string[]
  resumeFilename: string
  wordCount: number
  analyzedAt: string
  extractedPreview: string
  ragEngine: string
  ragSummary: string
  ragSources: AtsRagSourceDto[]
}

export interface SkillQuizQuestionDto {
  id: number
  questionKey: string
  prompt: string
  options: string[]
  topic: string
}

export interface SkillQuizDto {
  skillId: number
  skillName: string
  category: string
  quizSessionToken: string
  totalQuestions: number
  passingScore: number
  passingPercentage: number
  cooldownSecondsRemaining: number
  alreadyVerified: boolean
  bestScore: number | null
  questions: SkillQuizQuestionDto[]
}

export interface SkillLearningLinkDto {
  id: number
  title: string
  provider: string
  resourceUrl: string
  resourceType: string
  practiceTask: string
  estimatedMinutes: number
}

export interface SkillQuizQuestionFeedbackDto {
  questionId: number
  questionKey: string
  topic: string
  prompt: string
  options: string[]
  selectedIndex: number
  correctIndex: number
  correct: boolean
  explanation: string
}

export interface SkillQuizResultDto {
  skillId: number
  skillName: string
  score: number
  totalQuestions: number
  passingScore: number
  percentage: number
  passed: boolean
  skillAdded: boolean
  cooldownSecondsRemaining: number
  autoSubmittedReason: string | null
  missedTopics: string[]
  recommendedResources: SkillLearningLinkDto[]
  updatedProfile: StudentProfileDto
  feedback: SkillQuizQuestionFeedbackDto[]
}

export interface SkillAttemptRecordDto {
  id: number
  score: number
  totalQuestions: number
  percentage: number
  passed: boolean
  missedTopics: string[]
  attemptedAt: string
}

export interface SkillAttemptHistoryGroupDto {
  skillId: number
  skillName: string
  category: string
  verified: boolean
  bestScore: number
  bestPercentage: number
  cooldownSecondsRemaining: number
  cooldownUntil: string | null
  latestMissedTopics: string[]
  recommendedResources: SkillLearningLinkDto[]
  attempts: SkillAttemptRecordDto[]
}

export interface SkillMatchDto {
  matchPercentage: number | null
  matchedCount: number
  requiredCount: number
  noRequiredSkills: boolean
  matchedSkills: SkillDto[]
  missingSkills: SkillDto[]
  explanation: string
}

export interface EligibilityCheckItemDto {
  criterion: string
  label: string
  requiredValue: string
  studentValue: string
  met: boolean
}

export interface EligibilityResultDto {
  hasCriteria: boolean
  eligible: boolean
  summary: string
  checks: EligibilityCheckItemDto[]
}

export interface LearningResourceProgressDto {
  id: number
  skillId: number
  title: string
  provider: string
  resourceUrl: string
  resourceType: ResourceType
  practiceTask: string
  estimatedMinutes: number
  displayOrder: number
  completed: boolean
  completedAt: string | null
}

export interface MissingSkillRoadmapDto {
  skillId: number
  skillName: string
  category: string
  practiceTask: string
  resources: LearningResourceProgressDto[]
}

export interface LearningRoadmapDto {
  completedTasks: number
  totalTasks: number
  progressPercentage: number
  items: MissingSkillRoadmapDto[]
}

export interface ApplicationStatusHistoryDto {
  id: number
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  changedByName: string
  changedByRole: Role
  note: string | null
  changedAt: string
}

export interface StudentApplicationDto {
  id: number
  postingId: number
  postingTitle: string
  companyName: string
  postingType: PostingType
  location: string
  applicationDeadline: string | null
  daysRemaining: number | null
  status: ApplicationStatus
  coverNote: string | null
  appliedAt: string
  updatedAt: string
  history: ApplicationStatusHistoryDto[]
  hiringRounds?: string[]
  currentRoundIndex?: number
}

export interface PostingSummaryDto {
  id: number
  title: string
  companyName: string
  companyId: number | null
  postingType: PostingType
  location: string
  compensation: string | null
  status: PostingStatus
  minCgpa: number | null
  eligibleDepartments: string[]
  eligibleGraduationYear: number | null
  applicationDeadline: string | null
  daysRemaining: number | null
  requiredSkills: SkillDto[]
  applicantCount: number
  publishedAt: string | null
  createdAt: string
  skillMatch: SkillMatchDto | null
  eligibility: EligibilityResultDto | null
  hiringRounds?: string[]
}

export interface PostingDetailDto {
  id: number
  recruiterId: number
  title: string
  companyName: string
  companyIndustry: string | null
  companyWebsite: string | null
  companyLocation: string | null
  companyDescription: string | null
  postingType: PostingType
  location: string
  compensation: string | null
  description: string
  status: PostingStatus
  minCgpa: number | null
  eligibleDepartments: string[]
  eligibleGraduationYear: number | null
  applicationDeadline: string | null
  daysRemaining: number | null
  requiredSkills: SkillDto[]
  publishedAt: string | null
  closedAt: string | null
  createdAt: string
  skillMatch: SkillMatchDto | null
  eligibility: EligibilityResultDto | null
  roadmap: LearningRoadmapDto | null
  alreadyApplied: boolean
  myApplication: StudentApplicationDto | null
  hiringRounds?: string[]
}

export interface RecruiterApplicantDto {
  applicationId: number
  studentId: number
  studentName: string
  studentEmail: string
  department: string | null
  graduationYear: number | null
  cgpa: number | null
  atsScore: number | null
  hasPhoto: boolean
  photoUrl: string | null
  hasResume: boolean
  resumeFilename: string | null
  resumeUrl: string | null
  studentSkills: SkillDto[]
  status: ApplicationStatus
  coverNote: string | null
  dsaScore: number | null
  systemDesignScore: number | null
  hrScore: number | null
  evaluationSummary: string | null
  appliedAt: string
  updatedAt: string
  skillMatch: SkillMatchDto
  eligibility: EligibilityResultDto
  history: ApplicationStatusHistoryDto[]
  hiringRounds?: string[]
  currentRoundIndex?: number
}

export interface CompanyProfileDto {
  id: number | null
  recruiterId: number
  recruiterName: string
  companyName: string
  industry: string | null
  website: string | null
  location: string | null
  description: string | null
  contactEmail: string | null
  publishedOpeningsCount: number
  activeRoles: string[]
  verified: boolean
}

export interface CommonMissingSkillDto {
  skillId: number
  skillName: string
  category: string
  missingApplicationCount: number
}

export interface AdminDailyTrendDto {
  dateLabel: string
  applicationsCount: number
  shortlistedCount: number
  selectedCount: number
}

export interface AdminCompanyHiringStatDto {
  companyName: string
  publishedOpenings: number
  totalApplications: number
  shortlistedCount: number
  selectedCount: number
}

export interface AdminSkillSupplyDemandDto {
  skillId: number
  skillName: string
  category: string
  demandingPostingsCount: number
  verifiedStudentsCount: number
}

export interface RecruiterPostingAnalyticsDto {
  postingId: number
  postingTitle: string
  postingType: PostingType
  status: PostingStatus
  totalApplicants: number
  appliedCount: number
  shortlistedCount: number
  selectedCount: number
  rejectedCount: number
  avgSkillMatchPercent: number
  eligibleCount: number
  eligibilityPassPercent: number
}

export interface AdminDashboardDto {
  publishedOpenings: number
  totalPostings: number
  totalApplications: number
  appliedCount: number
  shortlistedCount: number
  selectedCount: number
  rejectedCount: number
  upcomingDrivesCount: number
  jobCount: number
  internshipCount: number
  commonMissingSkills: CommonMissingSkillDto[]
  dailyApplicationTrend: AdminDailyTrendDto[]
  topHiringCompanies: AdminCompanyHiringStatDto[]
  skillDemandSupply: AdminSkillSupplyDemandDto[]
}

export interface PlacementDriveDto {
  id: number
  postingId: number
  postingTitle: string
  companyName: string
  postingType: PostingType
  recruiterId: number
  title: string
  driveDate: string
  locationOrMode: string
  instructions: string | null
}

export interface AiPrepSkillDto {
  name: string
  category: string
  priority: string
  rationale: string
  keyConcepts: string[]
}

export interface AiPrepDayPlanDto {
  dayLabel: string
  title: string
  intensity: string
  focusSummary: string
  topics: string[]
  practiceTask: string
  studyHours: number
}

export interface AiPrepRoadmapDto {
  postingId: number
  postingTitle: string
  companyName: string
  jobDescription: string
  applicationDeadline: string
  daysRemaining: number
  planMode: 'SHORT_SPRINT' | 'DEEP_MASTERY' | string
  strategyTitle: string
  timelineSubtitle: string
  engineUsed: string
  jdSkills: AiPrepSkillDto[]
  dailySchedule: AiPrepDayPlanDto[]
}

export interface NotificationDto {
  id: number
  type: string
  title: string
  message: string
  linkUrl: string | null
  read: boolean
  createdAt: string
}

export interface NotificationSummaryDto {
  unreadCount: number
  items: NotificationDto[]
}

export interface AdminStudentSummaryDto {
  userId: number
  fullName: string
  email: string
  department: string | null
  graduationYear: number | null
  cgpa: number | null
  atsScore: number | null
  atsGrade: string | null
  hasPhoto: boolean
  photoUrl: string | null
  hasResume: boolean
  resumeFilename: string | null
  resumeUrl: string | null
  skills: SkillDto[]
  applicationsCount: number
  shortlistedCount: number
  selectedCount: number
  registeredAt: string
}

export interface AdminRecruiterPostingRefDto {
  id: number
  title: string
  postingType: PostingType
  status: PostingStatus
  location: string
  applicantCount: number
  applicationDeadline: string | null
}

export interface AdminRecruiterSummaryDto {
  userId: number
  fullName: string
  email: string
  companyName: string
  industry: string | null
  location: string | null
  website: string | null
  contactEmail: string | null
  verified: boolean
  postings: AdminRecruiterPostingRefDto[]
  registeredAt: string
}

export interface DepartmentReportRowDto {
  department: string
  totalStudents: number
  appliedStudents: number
  shortlistedCount: number
  selectedCount: number
  averageCgpa: number
  averageAtsScore: number
  topCompensation: string
}

export interface AdminBroadcastResultDto {
  postingId: number
  postingTitle: string
  notifiedCount: number
}

export interface AdminApplicationRecordDto {
  applicationId: number
  postingId: number
  postingTitle: string
  companyName: string
  postingType: PostingType
  studentUserId: number
  studentName: string
  studentEmail: string
  department: string | null
  graduationYear: number | null
  cgpa: number | null
  hasPhoto: boolean
  photoUrl: string | null
  hasResume: boolean
  resumeUrl: string | null
  status: ApplicationStatus
  appliedAt: string
  updatedAt: string
  latestNote: string | null
}

export interface ProctoringEventDto {
  eventType: string
  detail: string
  timestamp: string
  snapshotDataUrl?: string | null
}

export interface AdminProctoringLogDto {
  attemptId: number
  studentId: number
  studentName: string
  studentEmail: string
  skillId: number
  skillName: string
  score: number
  totalQuestions: number
  percentage: number
  passed: boolean
  violationCount: number
  autoSubmittedReason: string | null
  proctoringEvents: ProctoringEventDto[]
  adminOverrideVerified: boolean
  overrideNote: string | null
  attemptedAt: string
}

export interface PlacementPolicyDto {
  lockAfterSelection: boolean
  maxCoreOffers: number
  maxDreamOffers: number
  dreamCtcThresholdLpa: number
  upgradeMultiplier: number
  updatedAt: string
}

export interface StudentPolicyStatusDto {
  policy: PlacementPolicyDto
  selectedOffersCount: number
  highestSelectedCtcLpa: number | null
  applicationsLockedForStandardRoles: boolean
  minNextEligibleCtcLpa: number
  summaryMessage: string
}

export interface AlumniInsightDto {
  id: number
  recruiterId: number
  authorName: string
  graduationYear: number | null
  currentRole: string
  insightType: string
  roundDetails: string
  resumeTips: string | null
  referralAvailable: boolean
  createdAt: string
}

export interface DriveReminderResultDto {
  upcomingDrivesCount: number
  closingPostingsCount: number
  notificationsSent: number
  digestMessage: string
}
