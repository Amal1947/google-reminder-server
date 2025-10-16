# Google Calendar Reminder Server

This small Node/TypeScript service checks users' Google Calendars and places reminder calls via Twilio a few minutes before events.

## Overview

- `src/service.ts` - Express server and MongoDB connection. Starts the cron job after DB connects.
- `src/cron/checkEventsCron.ts` - Cron that runs every minute (configurable). It queries Google Calendar for upcoming events and triggers `placeCall` when events are about 5 minutes away.
- `src/services/googleService.ts` - Helper to fetch events using a user's refresh token.
- `src/services/twilioServices.ts` - Places calls via Twilio. For Twilio free accounts the called `to` number is set via `TEST_TO_NUMBER` env var or the function's `to` parameter.

## Environment variables

Required:

- `MONGODB_URI` - MongoDB connection string (defaults to `mongodb://localhost:27017/google-reminder`)
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `TWILIO_ACCOUNT_SID` - Twilio account SID
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `TWILIO_FROM_NUMBER` - Twilio phone number to call from

Optional / testing:

- `TEST_TO_NUMBER` - If using Twilio free account, set this to the verified number which will receive the calls.
- `CRON_TIME` - Cron expression for schedule (defaults to `* * * * *` - every minute)
- `LOOK_AHEAD_MINUTES` - How far ahead (in minutes) to query Google Calendar for upcoming events (default 15)
- `TIMEZONE` - Timezone passed to node-cron (default `Asia/Kolkata`)

## Behavior

- The cron runs per `CRON_TIME` (defaults to once per minute).
- For each user with a stored `refreshToken`, we query Google Calendar for events between `now` and `now + LOOK_AHEAD_MINUTES`.
- The cron searches the returned events and will place a call when an event is about 5 minutes away (15s buffer either side by default). The call is placed using `placeCall` from `src/services/twilioServices.ts`.
- For Twilio free accounts, calls can only be made to verified numbers. Use `TEST_TO_NUMBER` to set that verified number.

## Troubleshooting

- If you see no events logged:
  - Ensure users have a valid `refreshToken` stored in MongoDB.
  - Ensure the Google account has events in the time window (check the server logs to see the `Now` and `Until` window).
  - Check `googleService` logs to ensure the API returns events.

- If calls aren't going out:
  - Ensure Twilio credentials are set and `TWILIO_FROM_NUMBER` is a valid Twilio number.
  - If using a free account, set `TEST_TO_NUMBER` to a verified number and ensure it's in E.164 format (e.g. `+918606551445`).

## Local testing

1. Create a calendar event starting 5 minutes from now.
2. Start the server: by "npm run dev"


```

3. Watch logs for the cron tick and `Found event` messages. When the event is ~5 minutes away the service will attempt to call the configured test number.

   