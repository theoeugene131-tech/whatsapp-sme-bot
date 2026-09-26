# WhatsApp SME Bot

A WhatsApp bot for Nigerian small businesses. A customer messages your
WhatsApp number and the bot:

- Shows a menu → takes an order step by step (item → quantity → name → address → email)
- Generates a **Paystack payment link** for the order
- Confirms payment automatically via a Paystack webhook and messages the customer
- Lets a customer check their last order ("3")
- Lets a customer set a payment reminder, sent automatically by an hourly job

It runs in a **dry-run mode** with no WhatsApp/Paystack keys configured — messages
are printed to the console instead of sent — so you can read through the flow
before creating any accounts.

## 1. Run it locally

```bash
npm install
cp .env.example .env
npm run dev
```

With `.env` empty (aside from `PORT`), you can hit the webhook manually with
`curl` to see the dry-run replies in your terminal — see "Testing without
WhatsApp" below.

## 2. Get WhatsApp Cloud API credentials (free)

1. Create a [Meta developer account](https://developers.facebook.com/) and a new app (type: **Business**).
2. Add the **WhatsApp** product to the app.
3. Under **API Setup** you'll get a temporary access token, a test phone number, and a **Phone Number ID**.
   Put the Phone Number ID in `WHATSAPP_PHONE_NUMBER_ID`. For a token that
   doesn't expire in 24 hours, generate a **permanent token** under
   System Users (Business Settings).
4. Put that token in `WHATSAPP_TOKEN`.
5. Pick any string for `VERIFY_TOKEN` in `.env` — you'll enter the same value in the next step.

## 3. Configure the webhook

WhatsApp needs a public HTTPS URL to send messages to. For local testing:

```bash
npx ngrok http 3000
```

Copy the `https://...ngrok...` URL. In the Meta app, under **WhatsApp > Configuration**:

- Callback URL: `https://your-ngrok-url/webhook`
- Verify token: the same value as `VERIFY_TOKEN` in `.env`
- Subscribe to the `messages` field

For production, deploy the app (step 5) and use that URL instead of ngrok.

## 4. Add Paystack (for payment links)

1. Create a free account at [dashboard.paystack.com](https://dashboard.paystack.com).
2. Copy your **secret key** (test key to start) into `PAYSTACK_SECRET`.
3. Under **Settings > API Keys & Webhooks**, add a webhook URL:
   `https://your-domain/paystack/webhook`

Without a Paystack key, the bot still records orders and tells the customer
payment isn't set up yet — nothing breaks.

## 5. Deploy

This app needs a server that stays running (for the hourly reminder job), so
**Render** or **Railway** are a better fit than Vercel:

1. Push this folder to a GitHub repo.
2. On Render/Railway, create a new Web Service from that repo.
3. Set the environment variables from `.env.example` in the dashboard.
4. Start command: `npm start`.
5. Use the deployed URL for the WhatsApp and Paystack webhook settings above.

## Testing without WhatsApp

You can simulate an incoming message with `curl` once the server is running:

```bash
curl -X POST http://localhost:3000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "entry": [{
      "changes": [{
        "value": {
          "messages": [{ "from": "2348000000000", "text": { "body": "hi" } }]
        }
      }]
    }]
  }'
```

Watch the terminal for the `[DRY RUN]` reply.

## Pricing this to customers

A realistic starting price for a Nigerian SME is **₦3,000–₦5,000/month**. The
WhatsApp Cloud API is free for roughly the first 1,000 conversations a month,
and Paystack charges about 1.5% + ₦100 per transaction (capped) — no
PayPal/Stripe account needed.

## Project structure

```
server.js          Express app + WhatsApp/Paystack webhooks
lib/whatsapp.js     Sends WhatsApp messages (Graph API)
lib/paystack.js      Creates and verifies Paystack payments
lib/store.js         Simple JSON file database (data/db.json, created on first run)
lib/handlers.js       Conversation flow (menu, orders, reminders)
jobs/reminders.js       Hourly check for due payment reminders
```
