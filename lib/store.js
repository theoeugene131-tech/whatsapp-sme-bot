const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

function ensureDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ customers: {}, orders: [], reminders: [] }, null, 2)
    );
  }
}

function read() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function write(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function getCustomer(waId) {
  return read().customers[waId];
}

function saveCustomer(waId, patch) {
  const db = read();
  db.customers[waId] = {
    ...(db.customers[waId] || { waId, createdAt: new Date().toISOString() }),
    ...patch
  };
  write(db);
  return db.customers[waId];
}

function addOrder(order) {
  const db = read();
  db.orders.push(order);
  write(db);
  return order;
}

function updateOrder(orderId, patch) {
  const db = read();
  const idx = db.orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;
  db.orders[idx] = { ...db.orders[idx], ...patch };
  write(db);
  return db.orders[idx];
}

function getCustomerOrders(waId) {
  return read().orders.filter((o) => o.waId === waId);
}

function findOrderByReference(reference) {
  return read().orders.find((o) => o.paymentReference === reference);
}

function addReminder(reminder) {
  const db = read();
  db.reminders.push(reminder);
  write(db);
  return reminder;
}

function getDueReminders() {
  const now = new Date();
  return read().reminders.filter((r) => !r.sent && new Date(r.dueDate) <= now);
}

function markReminderSent(id) {
  const db = read();
  const idx = db.reminders.findIndex((r) => r.id === id);
  if (idx !== -1) {
    db.reminders[idx].sent = true;
    write(db);
  }
}

module.exports = {
  getCustomer,
  saveCustomer,
  addOrder,
  updateOrder,
  getCustomerOrders,
  findOrderByReference,
  addReminder,
  getDueReminders,
  markReminderSent
};
