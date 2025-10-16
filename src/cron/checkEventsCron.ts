// cron/checkEventsCron.ts
import cron from 'node-cron';
import { User } from '../models/User';
import { getUpcomingEvents } from '../services/googleService';
import { placeCall } from '../services/twilioServices';

// Default look-ahead time in minutes (can be overridden via LOOK_AHEAD_MINUTES env var)
const DEFAULT_LOOK_AHEAD = 15;
const MINUTE_IN_MS = 60 * 1000;

/**
 * Creates and starts the cron job.
 * runs every minute by default. CRON expression provided via env or default.
 */
export function startEventChecker() {
  const cronTime = process.env.CRON_TIME || '* * * * *'; // every minute
  const lookAheadMinutes = parseInt(process.env.LOOK_AHEAD_MINUTES || String(DEFAULT_LOOK_AHEAD));
  console.log('Starting cron job with expression:', cronTime);

  cron.schedule(cronTime, async () => {
    try {
      const now = new Date();
      console.log('[cron] tick - checking users for events', now.toISOString());

      // Fetch all users who have a refreshToken
      const users = await User.find({ refreshToken: { $exists: true, $ne: null } }).lean();
      console.log(`[cron] Found ${users.length} users with refresh tokens`);
      if (users.length === 0) {
        console.log('[cron] No users found with Google Calendar access - check if users are authenticated');
        return;
      }
      

      // Look ahead for events based on LOOK_AHEAD_MINUTES env var (default 15 minutes)
      // This gives us a window to catch upcoming events and ensures we don't miss any
      const lookAheadMs = lookAheadMinutes * MINUTE_IN_MS;
      const timeMin = new Date(now.getTime()).toISOString();
      const timeMax = new Date(now.getTime() + lookAheadMs).toISOString();
      console.log(`[cron] Checking for events between:
        Now: ${timeMin}
        Until: ${timeMax}`);

      for (const u of users) {
        try {
          // Phone number check removed: Twilio free account only calls a hardcoded number
          console.log(`[cron] Checking calendar for user: ${u.email}`);

          // Query Google Calendar for upcoming events in the time window - fresh API call each time
          const events = await getUpcomingEvents(u.refreshToken, timeMin, timeMax);
          if (!events || events.length === 0) {
            console.log(`[cron] No events found for user ${u.email} in time window`);
            continue;
          }

          const ev = events[0];
          const evStart = ev.start?.dateTime || ev.start?.date;
          
          console.log(`[cron] Latest event data from Google Calendar:
            Event: ${ev.summary}
            Original Start: ${ev.originalStartTime?.dateTime || 'N/A'}
            Updated Start: ${evStart}
            Last Updated: ${ev.updated || 'N/A'}`); 
          if (!evStart) {
            console.error(`[cron] Event has no start time:`, ev);
            continue;
          }
          const evSummary = ev.summary || 'an event';
          
          const eventStartTime = new Date(evStart);
          // Calculate exact minutes and seconds until event (no rounding)
          const msUntilEvent = eventStartTime.getTime() - now.getTime();
          const minutesUntilEvent = msUntilEvent / (60 * 1000);
          const exactMinutes = Math.floor(minutesUntilEvent);
          const seconds = Math.floor((minutesUntilEvent % 1) * 60);
          
          console.log(`[cron] Found event "${evSummary}" for ${u.email}, starts in ${exactMinutes}m ${seconds}s`);

          // Make call ONLY when event is almost exactly 5 minutes away (small buffer for cron timing)
          const TARGET_MINUTES = 5;
          const BUFFER_SECONDS = 15; // 15 second buffer on either side
          const bufferInMinutes = BUFFER_SECONDS / 60;
          
          if (Math.abs(minutesUntilEvent - TARGET_MINUTES) > bufferInMinutes) {
            console.log(`[cron] Skipping call - event not at ${TARGET_MINUTES} minute mark (${exactMinutes}m ${seconds}s away)`);
            continue;
          }

          // Prevent calling repeatedly for the same event
          const lastCall = (u as any).lastCallAt ? new Date((u as any).lastCallAt) : null;
          if (lastCall && (Date.now() - lastCall.getTime()) < 3 * 60 * 1000) { // reduced to 3 minutes to ensure we don't skip the 4-5 minute window
            console.log(`[cron] Skipping call - last call too recent (${Math.round((Date.now() - lastCall.getTime()) / (60 * 1000))} minutes ago)`);
            continue;
          }

          // Build message
          const startTimeStr = evStart ? new Date(evStart).toLocaleString() : '';
          const message = `Hello. This is an automated reminder. You have ${evSummary} starting at ${startTimeStr}.`;

          // Place call via Twilio
          await placeCall("null", message);  // "null" because we use TEST_TO_NUMBER or verified number in Twilio
          
          // Update lastCallAt in DB
          await User.updateOne({ _id: u._id }, { $set: { lastCallAt: new Date() } });
          console.log(`[cron] Called ${u.email} at ${u.phoneNumber} for event "${evSummary}"`);
        } catch (userErr) {
          console.error('[cron] error for user', u.email, userErr);
        }
      }

    } catch (err) {
      console.error('[cron] top level error', err);
    }
  }, {
    timezone: process.env.TIMEZONE || "Asia/Kolkata",
  });
}