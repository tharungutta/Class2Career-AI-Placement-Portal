import type { PlacementDriveDto, PostingDetailDto } from '@/types/api'

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function buildIcsEventLines(drive: PlacementDriveDto, stamp: string): string[] {
  const start = new Date(drive.driveDate)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const summary = `${drive.companyName}: ${drive.title}`
  const description = [
    `Role: ${drive.postingTitle}`,
    drive.instructions ? `Instructions: ${drive.instructions}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  return [
    'BEGIN:VEVENT',
    `UID:drive-${drive.id}@placementpath.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(drive.locationOrMode)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
  ]
}

function triggerIcsDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Builds a Google Calendar event creation URL (1-hour default assessment slot).
 */
export function buildGoogleCalendarUrl(drive: PlacementDriveDto): string {
  const start = new Date(drive.driveDate)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const detailsParts = [
    `${drive.companyName} — ${drive.postingTitle}`,
    drive.instructions ? `Instructions: ${drive.instructions}` : '',
  ].filter(Boolean)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${drive.companyName}: ${drive.title}`,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    location: drive.locationOrMode,
    details: detailsParts.join('\n\n'),
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Generates and downloads an RFC 5545 .ics calendar file for an assessment/interview drive.
 */
export function downloadDriveIcs(drive: PlacementDriveDto): void {
  const stamp = toIcsUtc(new Date())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Class to Career//PlacementPath//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...buildIcsEventLines(drive, stamp),
    'END:VCALENDAR',
  ]
  const safeName = `${drive.companyName}-${drive.title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  triggerIcsDownload(lines.join('\r\n'), `${safeName || `drive-${drive.id}`}.ics`)
}

/**
 * Generates a single combined .ics calendar bundle for all upcoming drives.
 */
export function downloadBulkDrivesIcs(drives: PlacementDriveDto[]): void {
  if (drives.length === 0) return
  const stamp = toIcsUtc(new Date())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Class to Career//PlacementPath//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...drives.flatMap((d) => buildIcsEventLines(d, stamp)),
    'END:VCALENDAR',
  ]
  triggerIcsDownload(lines.join('\r\n'), 'class2career-upcoming-drives.ics')
}

export function buildPostingDeadlineGoogleUrl(detail: PostingDetailDto): string | null {
  if (!detail.applicationDeadline) return null
  const start = new Date(`${detail.applicationDeadline}T09:00:00`)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Apply Deadline: ${detail.title} @ ${detail.companyName}`,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    location: detail.location,
    details: `Application deadline reminder for ${detail.title} (${detail.companyName}) on Class to Career.`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function downloadPostingDeadlineIcs(detail: PostingDetailDto): void {
  if (!detail.applicationDeadline) return
  const start = new Date(`${detail.applicationDeadline}T09:00:00`)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const stamp = toIcsUtc(new Date())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Class to Career//PlacementPath//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:deadline-${detail.id}@placementpath.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(`Apply Deadline: ${detail.title} @ ${detail.companyName}`)}`,
    `LOCATION:${escapeIcsText(detail.location)}`,
    `DESCRIPTION:${escapeIcsText(`Submit application before ${detail.applicationDeadline} on Class to Career.`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  triggerIcsDownload(lines.join('\r\n'), `deadline-${detail.id}.ics`)
}
