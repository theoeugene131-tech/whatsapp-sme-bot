require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const { onMessage, confirmOrderPayment } = require('./lib/handlers');
const { startReminderJob } = require('./jobs/reminders');

const app = express();

// Capture the raw request body too, so the Paystack webhook can verify
// its signature (which is computed over the raw, unparsed JSON).
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);

const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'verify_me';
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => res.send('WhatsApp SME Bot is running.'));

// Meta calls this once, on setup, to confirm you own the webhook URL.
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Incoming WhatsApp messages land here.
app.post('/webhook', async (req, res) => {
  res.sendStatus(200); // ack immediately — WhatsApp expects a fast response
  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const message = value?.messages?.[0];
    if (!message) return; // status updates, etc. — nothing to do

    const from = message.from;
    const text =
      message.text?.body ||
      message.interactive?.list_reply?.id ||
      message.interactive?.button_reply?.id ||
      '';
    await onMessage(from, text.trim());
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
  }
});

// Paystack calls this when a payment succeeds.
app.post('/paystack/webhook', async (req, res) => {
  const secret = process.env.PAYSTACK_SECRET;
  if (secret) {
    const hash = crypto.createHmac('sha512', secret).update(req.rawBody).digest('hex');
    if (hash !== req.headers['x-paystack-signature']) {
      return res.sendStatus(401);
    }
  }
  res.sendStatus(200);

  try {
    const event = req.body;
    if (event.event === 'charge.success') {
      await confirmOrderPayment(event.data.reference);
    }
  } catch (err) {
    console.error('Paystack webhook error:', err);
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReminderJob();
});
