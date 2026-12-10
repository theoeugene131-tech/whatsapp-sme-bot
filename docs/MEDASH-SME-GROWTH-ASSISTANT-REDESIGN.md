# Medash SME Growth Assistant — Product Redesign

## Product decision
- Brand: Medash SME Growth Assistant
- Markets: Nigeria and international
- Revenue model: recurring software subscriptions plus one-time implementation/growth-service fees
- Starting point: preserve and evolve the existing WhatsApp SME Bot, including its working WhatsApp ordering and Paystack foundations.

## Product promise
Help small businesses establish a digital storefront, attract customers, sell through WhatsApp and online channels, and manage daily business operations from one simple workspace.

## Target customers
1. Micro and small retailers: fashion, beauty, gadgets, food and home goods.
2. Service businesses: salons, repair services, consultants and local providers.
3. Growing SMEs needing storefronts, customer follow-up, order management and reporting.
4. Agencies or implementation partners managing multiple SME workspaces (later phase).

## Product modules
### 1. Business workspace and onboarding
- Secure registration, login, password reset and business profile.
- One workspace per SME, with strict tenant-level data isolation.
- Country, timezone, currency, language, contact details and tax/shipping preferences.
- Guided setup checklist and demo workspace.

### 2. Product catalogue and inventory
- Products, variants, SKU, category, images, descriptions, cost and selling price.
- Stock quantity, low-stock threshold and out-of-stock status.
- CSV import/export.
- Price and stock changes with preview, confirmation, audit trail and undo where safe.

### 3. Orders and payments
- Cart/order creation from WhatsApp and storefront.
- Quantity-based line-item pricing, delivery fees, discounts and totals.
- Order lifecycle: draft, pending payment, paid, processing, fulfilled, cancelled/refunded.
- Paystack first for supported Nigerian businesses; provider abstraction for international payment integrations.
- Verify payment status server-side; never rely only on browser redirects or untrusted webhook payloads.
- Idempotent webhook processing and reconciliation.

### 4. WhatsApp customer assistant
- Meta WhatsApp Cloud API integration, inbound webhook handling and outbound messages.
- Product discovery, FAQs, order capture, payment links, order status and human handoff.
- Message templates, opt-in/consent records, delivery status and conversation history.
- Per-business WhatsApp credentials and connection status; future embedded onboarding.
- Graceful fallback when WhatsApp is disconnected.

### 5. Online storefront
- Public mobile-first storefront for each SME.
- Product/category pages, search, cart, checkout and order confirmation.
- Custom domain support as a paid setup service.
- SEO metadata, shareable product links and social-channel links.

### 6. Customer CRM
- Customer profiles, consent/preferences and purchase history.
- Tags and segments, follow-up tasks and interaction timeline.
- Manual and approved automated follow-up workflows.
- Suppression/opt-out controls and messaging policy compliance.

### 7. Marketing studio and growth services
- AI-assisted product descriptions, captions, campaign copy and creative briefs.
- Content calendar and downloadable campaign assets.
- Campaign setup services for Google, Meta and TikTok.
- Campaign spend is paid directly by the client to the advertising platform.
- Initial release prepares campaigns and tracks results; direct ad buying/management requires approved platform integrations and permissions.

### 8. AI Business Copilot
- Natural-language queries for sales, orders, products and stock.
- Draft product edits, bulk price changes, summaries and follow-up messages.
- Preview proposed changes and require owner confirmation before material write actions.
- Role checks, tenant scoping, audit logs and reversible changes where possible.
- Distinguish generated recommendations from verified business data.

### 9. Reports and analytics
- Sales, order, payment, product and customer summaries.
- Date filters, currency-aware reporting and CSV export.
- Dashboard metrics derived from persisted transactional records.

### 10. Platform administration and subscriptions
- Platform admin workspace for tenant support, plans, usage and service health.
- Subscription plans, trial/activation, renewal, failed-payment and cancellation states.
- Usage limits for products, messages, staff seats and AI requests.
- Implementation projects and optional growth-service add-ons billed separately.

## Commercial model
### Software subscriptions
Indicative tiers to validate with customers:
- Starter: ₦10,000/month
- Growth: ₦25,000/month
- Professional: ₦50,000/month

International customers should see localized currency and region-appropriate payment methods. Final prices, usage limits and provider fees must be confirmed before launch.

### Implementation and growth services
- Complete Growth Setup: from ₦300,000, scoped per business.
- Optional store setup, product uploads, payment setup, WhatsApp onboarding, branding/content production and campaign setup.
- Advertising spend, third-party subscriptions, provider transaction charges, advanced custom work and recurring hosting/domain renewals are disclosed separately.
- Never promise guaranteed sales or guaranteed advertising outcomes.

## Recommended technical evolution
### Preserve initially
- Node.js/Express WhatsApp webhook service.
- WhatsApp Cloud API message-sending module.
- Paystack payment initialization and verification module.
- Existing conversation/order flow as a migration starting point.

### Replace or add
- Persistent relational database (PostgreSQL) and migrations.
- ORM/repository layer and tenant-scoped queries.
- Authenticated web application and responsive dashboard.
- Product, inventory, CRM, storefront, order and subscription APIs.
- Background job queue/scheduler with persistent job state.
- Webhook signature verification, event idempotency, retries and error visibility.
- Object storage for product and marketing media.
- Centralized validation, structured logs, rate limits and audit trails.
- Automated tests and deployment health checks.

A modular monolith is preferred for the first commercial release: easier to build and operate than premature microservices, while keeping clear module boundaries.

## Data model — first pass
- User
- Business
- Membership / Role
- BusinessSettings
- Product
- ProductVariant
- InventoryMovement
- Customer
- CustomerConsent
- Conversation
- Message
- Order
- OrderItem
- Payment
- WebhookEvent
- Reminder / ScheduledTask
- Subscription
- Plan
- UsageRecord
- MarketingCampaign
- AuditLog
- MediaAsset

All business-owned records must carry a business/workspace identifier and enforce authorization at service and database-query layers.

## Delivery roadmap
### Phase 0 — audit and foundation
- Confirm current deployment and environment configuration.
- Add automated tests around existing order and payment flows.
- Fix webhook security/idempotency and data durability risks.
- Design PostgreSQL schema, tenant model and migrations.
- Preserve main branch; work on a feature branch.

### Phase 1 — sellable SME operations MVP
- Authentication and business workspaces.
- Product catalogue and stock.
- Orders, payments and customer records.
- Responsive business dashboard.
- Existing WhatsApp ordering integrated with real catalogue and order records.

### Phase 2 — storefront and customer growth
- Public online store, cart and checkout.
- Customer CRM, consent and follow-up tools.
- WhatsApp order updates and human handoff.
- Business reports and CSV export.

### Phase 3 — AI copilot
- Business-data Q&A.
- Draft-and-confirm product changes.
- AI product descriptions, captions and marketing content.
- Safe action permissions, audit history and undo.

### Phase 4 — commercial platform
- Subscription billing and plan limits.
- Platform admin and tenant support.
- Implementation-service workflow.
- International currencies, localization and payment-provider expansion.

### Phase 5 — advanced growth integrations
- Google Business Profile assistance and approved APIs.
- Meta/TikTok/Google campaign and conversion integrations.
- Multi-channel attribution and agency/partner workspaces.

## Acceptance principles
- No tenant can read or modify another tenant's data.
- Financial totals are calculated server-side from stored product prices and order lines.
- Payment status is verified with the provider and processed idempotently.
- Material AI-generated changes require preview and explicit approval.
- Customer messaging respects consent, opt-out and platform rules.
- External-provider fees and advertising spend are disclosed.
- No sales or campaign performance guarantees.
- Every release has tests, deployment checks and a rollback path.

## Current repository audit — baseline
The current public repository is a small JavaScript/Express service with server.js, lib/handlers.js, lib/store.js, lib/paystack.js, lib/whatsapp.js and jobs/reminders.js. It supports a menu-driven WhatsApp order flow, Paystack payment links, payment confirmation and hourly reminders. Persistence is a local JSON file; business configuration is global environment configuration; there is no web dashboard, product catalogue, inventory, authentication, multi-tenant model, subscription billing or AI layer. The existing order flow uses a default amount rather than product-level pricing. The webhook handler processes only the first entry/change/message in a request. These limitations must be addressed before production multi-tenant use.

## Scope guardrails
- Do not remove the existing working order/payment foundation until replacement flows are tested.
- Do not put secrets in source control.
- Do not make paid external integrations mandatory for local/demo mode.
- Do not deploy unverified migrations or destructive data changes.
- Treat this document as the approved product direction; implementation remains staged and must be reviewed in pull requests.
