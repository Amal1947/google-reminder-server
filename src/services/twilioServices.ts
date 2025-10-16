// services/twilioService.ts
import Twilio from 'twilio';
import dotenv from 'dotenv';
dotenv.config(); 
const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
const authToken = process.env.TWILIO_AUTH_TOKEN || '';
const twilioFrom = process.env.TWILIO_FROM_NUMBER || '';

if (!accountSid || !authToken || !twilioFrom) {
  // You might want to allow dev env without Twilio for testing, but for production throw
  console.warn('Twilio config missing. Calls will fail until configured.');
}

const client = Twilio(accountSid, authToken);

/**
 * Place a call using TwiML say (simple). For production you might host a TwiML URL/webhook.
 */
export async function placeCall(to: string, textMessage: string) {
  if (!accountSid || !authToken || !twilioFrom) {
    throw new Error('Twilio not configured in env vars');
  }
  const twiml = `<Response><Say voice="alice">${escapeXml(textMessage)}</Say></Response>`;
  // For Twilio free accounts, you may want to use a verified test number.
  // You can provide an override via TEST_TO_NUMBER env var, otherwise the `to` parameter is used.
  const toNumber = process.env.TEST_TO_NUMBER || to; //currently we can set "to" due to free twilio service
  return await client.calls.create({
    to: String(toNumber),
    from: twilioFrom,
    twiml,
  });
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ '<':'&lt;','>':'&gt;','&':'&amp;',"'" :'&apos;','"' :'&quot;' }[c] as string));
}