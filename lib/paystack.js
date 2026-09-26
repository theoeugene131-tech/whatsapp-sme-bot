const axios = require('axios');

const SECRET = process.env.PAYSTACK_SECRET;

function isConfigured() {
  return Boolean(SECRET);
}

// Returns { authorization_url, access_code, reference } or null if Paystack
// isn't configured yet (the bot will still record the order and say so).
async function initializePayment(email, amountNaira, metadata = {}) {
  if (!isConfigured()) return null;
  try {
    const res = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount: Math.round(amountNaira * 100),
        metadata
      },
      { headers: { Authorization: `Bearer ${SECRET}` } }
    );
    return res.data.data;
  } catch (err) {
    console.error('Paystack init error:', err.response?.data || err.message);
    return null;
  }
}

async function verifyPayment(reference) {
  if (!isConfigured()) return null;
  try {
    const res = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      { headers: { Authorization: `Bearer ${SECRET}` } }
    );
    return res.data.data;
  } catch (err) {
    console.error('Paystack verify error:', err.response?.data || err.message);
    return null;
  }
}

module.exports = { isConfigured, initializePayment, verifyPayment };
