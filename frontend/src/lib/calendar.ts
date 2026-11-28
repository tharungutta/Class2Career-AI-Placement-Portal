import type { PlacementDriveDto } from '@/types/api'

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
  const start = new Date(drive.driveDate)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const stamp = toIcsUtc(new Date())
  const summary = `${drive.companyName}: ${drive.title}`
  const description = [
    `Role: ${drive.postingTitle}`,
    drive.instructions ? `Instructions: ${drive.instructions}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Class to Career//PlacementPath//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:drive-${drive.id}@placementpath.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(drive.locationOrMode)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const safeName = `${drive.companyName}-${drive.title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeName || `drive-${drive.id}`}.ics`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
