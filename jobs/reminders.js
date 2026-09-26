const cron = require('node-cron');
const store = require('../lib/store');
const { sendText } = require('../lib/whatsapp');

function startReminderJob() {
  // Runs at the top of every hour.
  cron.schedule('0 * * * *', async () => {
    const due = store.getDueReminders();
    for (const reminder of due) {
      await sendText(reminder.waId, `\u23F0 Reminder: a payment of ${reminder.amount} is due today.`);
      store.markReminderSent(reminder.id);
    }
  });
  console.log('Reminder job scheduled (hourly).');
}

module.exports = { startReminderJob };
