const axios = require('axios');

const GRAPH_VERSION = 'v22.0';
const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

function isConfigured() {
  return Boolean(TOKEN && PHONE_NUMBER_ID);
}

// Sends a plain text WhatsApp message. Falls back to a console "dry run"
// log when no WhatsApp credentials are configured yet, so the bot's
// conversation flow can be tested before any accounts are set up.
async function sendText(to, body) {
  if (!isConfigured()) {
    console.log(`[DRY RUN] -> ${to}: ${body}`);
    return { dryRun: true };
  }

  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${PHONE_NUMBER_ID}/messages`;
  try {
    const res = await axios.post(
      url,
      {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body }
      },
      { headers: { Authorization: `Bearer ${TOKEN}` } }
    );
    return res.data;
  } catch (err) {
    console.error('WhatsApp send error:', err.response?.data || err.message);
    throw err;
  }
}

module.exports = { sendText, isConfigured };
