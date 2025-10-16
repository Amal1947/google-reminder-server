// services/googleService.ts
import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';

export function createOAuth2Client(): OAuth2Client {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw new Error('Missing Google client envs');
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
}

/**
 * Returns upcoming events between timeMin and timeMax for the user (using refreshToken)
 */
export async function getUpcomingEvents(refreshToken: string, timeMinISO: string, timeMaxISO: string) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
  console.log(`[google] Fetching events for time window:
    Start: ${timeMinISO}
    End: ${timeMaxISO}`);
    
  const res = await calendar.events.list({
    calendarId: 'primary',
    timeMin: timeMinISO,
    timeMax: timeMaxISO,
    singleEvents: true,
    orderBy: 'startTime',
    maxResults: 10,
  });
  
  const events = res.data.items ?? [];
  console.log(`[google] Found ${events.length} events in window`);
  if (events.length > 0) {
    console.log('[google] Events found:', events.map(e => ({
      summary: e.summary,
      start: e.start?.dateTime || e.start?.date,
      status: e.status
    })));
  }
  return events;
}