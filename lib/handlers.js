const crypto = require('crypto');
const store = require('./store');
const { sendText } = require('./whatsapp');
const paystack = require('./paystack');

const BUSINESS_NAME = process.env.BUSINESS_NAME || 'Our Shop';
const CURRENCY = process.env.CURRENCY || 'NGN';
const FAQ = process.env.FAQ_TEXT || 'We sell quality products at fair prices.';

const MENU = `Welcome to ${BUSINESS_NAME}! \uD83D\uDC4B
Reply with a number:
1\uFE0F\u20E3 Place an order
2\uFE0F\u20E3 Prices / FAQ
3\uFE0F\u20E3 Check my last order
4\uFE0F\u20E3 Set a payment reminder

Type MENU anytime to see this again.`;

function newId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

async function onMessage(waId, text) {
  const customer = store.getCustomer(waId) || store.saveCustomer(waId, { state: 'idle' });
  const trimmed = (text || '').trim();
  const lower = trimmed.toLowerCase();

  if (['menu', 'hi', 'hello', 'start'].includes(lower)) {
    store.saveCustomer(waId, { state: 'idle' });
    return sendText(waId, MENU);
  }

  switch (customer.state) {
    case 'awaiting_item':
      store.saveCustomer(waId, { state: 'awaiting_quantity', draftOrder: { item: trimmed } });
      return sendText(waId, 'How many would you like? (quantity)');

    case 'awaiting_quantity':
      store.saveCustomer(waId, {
        state: 'awaiting_name',
        draftOrder: { ...customer.draftOrder, quantity: trimmed }
      });
      return sendText(waId, 'What name should we deliver to?');

    case 'awaiting_name':
      store.saveCustomer(waId, {
        state: 'awaiting_address',
        draftOrder: { ...customer.draftOrder, name: trimmed }
      });
      return sendText(waId, 'What is the delivery address?');

    case 'awaiting_address':
      store.saveCustomer(waId, {
        state: 'awaiting_email',
        draftOrder: { ...customer.draftOrder, address: trimmed }
      });
      return sendText(waId, 'What email should we send the payment receipt to?');

    case 'awaiting_email':
      return finalizeOrder(waId, customer, trimmed);

    case 'awaiting_reminder_amount':
      store.saveCustomer(waId, {
        state: 'awaiting_reminder_date',
        draftReminder: { amount: trimmed }
      });
      return sendText(waId, 'On what date should I remind you? (YYYY-MM-DD)');

    case 'awaiting_reminder_date':
      return finalizeReminder(waId, customer, trimmed);

    default:
      return handleMenuChoice(waId, trimmed);
  }
}

async function finalizeOrder(waId, customer, email) {
  const draft = { ...customer.draftOrder, email };
  const orderId = newId('order');
  const amount = Number(process.env.DEFAULT_ORDER_AMOUNT || 5000);
  const payment = await paystack.initializePayment(email, amount, { orderId, waId });

  store.addOrder({
    id: orderId,
    waId,
    ...draft,
    amount,
    currency: CURRENCY,
    status: 'pending_payment',
    paymentReference: payment?.reference || null,
    createdAt: new Date().toISOString()
  });
  store.saveCustomer(waId, { state: 'idle', draftOrder: null });

  if (payment) {
    return sendText(
      waId,
      `Thanks! Your order (${orderId}) is ${amount} ${CURRENCY}.\nPay here to confirm: ${payment.authorization_url}`
    );
  }
  return sendText(
    waId,
    `Thanks! Your order (${orderId}) is recorded for ${amount} ${CURRENCY}. Payment isn't set up yet — the business will contact you directly.`
  );
}

async function finalizeReminder(waId, customer, dueDate) {
  store.addReminder({
    id: newId('rem'),
    waId,
    amount: customer.draftReminder.amount,
    dueDate,
    sent: false,
    createdAt: new Date().toISOString()
  });
  store.saveCustomer(waId, { state: 'idle', draftReminder: null });
  return sendText(waId, `Reminder set for ${dueDate}. I'll message you on the day.`);
}

async function handleMenuChoice(waId, text) {
  if (text === '1') {
    store.saveCustomer(waId, { state: 'awaiting_item' });
    return sendText(waId, 'What would you like to order?');
  }
  if (text === '2') {
    return sendText(waId, `${FAQ}\n\nType MENU to go back.`);
  }
  if (text === '3') {
    const orders = store.getCustomerOrders(waId);
    if (!orders.length) {
      return sendText(waId, "You don't have any orders yet. Type 1 to place one.");
    }
    const last = orders[orders.length - 1];
    return sendText(
      waId,
      `Last order: ${last.item} x${last.quantity}\nStatus: ${last.status}\nAmount: ${last.amount} ${last.currency}`
    );
  }
  if (text === '4') {
    store.saveCustomer(waId, { state: 'awaiting_reminder_amount' });
    return sendText(waId, 'How much should I remind you to pay? (e.g. 5000)');
  }
  return sendText(waId, MENU);
}

// Called from the Paystack webhook when a charge succeeds.
async function confirmOrderPayment(reference) {
  const order = store.findOrderByReference(reference);
  if (!order) return;
  const verification = await paystack.verifyPayment(reference);
  if (verification && verification.status === 'success') {
    store.updateOrder(order.id, { status: 'paid' });
    await sendText(order.waId, `\u2705 Payment received for order ${order.id}. Thank you! We'll process it now.`);
  }
}

module.exports = { onMessage, confirmOrderPayment };
