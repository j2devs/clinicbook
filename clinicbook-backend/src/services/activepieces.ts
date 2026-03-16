import axios from 'axios'

const FLOW_IDS: Record<string, string> = {
  new_appointment: process.env.AP_FLOW_NEW_APPT!,
  appointment_cancelled: process.env.AP_FLOW_CANCEL!,
  survey_response: process.env.AP_FLOW_SURVEY!,
}

export async function triggerActivepieces(event: string, payload: object) {
  const flowId = FLOW_IDS[event]
  if (!flowId) {
    console.warn(`[Activepieces] No flow ID found for event: ${event}`)
    return
  }

  const url = `${process.env.AP_URL}/api/v1/webhooks/${flowId}`
  
  try {
    await axios.post(url, payload, {
      headers: { 
        'X-Secret-Token': process.env.AP_WEBHOOK_SECRET || '' 
      }
    })
  } catch (error: any) {
    console.error(`[Activepieces] Error triggering ${event}:`, error.message)
  }
}
