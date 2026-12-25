const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-jwt-secret';

const app = require('../app');
const BlacklistedToken = require('../models/BlacklistedToken');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');

const makeToken = (user) => jwt.sign(
  { id: String(user._id), role: user.role, sessionVersion: user.sessionVersion ?? 0 },
  process.env.JWT_SECRET
);

const withServer = async (run) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = previousSecret || 'test-jwt-secret';
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  try {
    const { port } = server.address();
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
};

test('booking lifecycle: duration, overlap guard, cancel, and reschedule', async () => {
  const customerId = new mongoose.Types.ObjectId();
  const workerId = new mongoose.Types.ObjectId();
  const bookingId = new mongoose.Types.ObjectId();
  const customer = { _id: customerId, role: 'customer', name: 'Rahim', sessionVersion: 0 };
  const worker = { _id: workerId, role: 'worker', name: 'Hasina', isAvailable: true, pricePerHour: 500, sessionVersion: 0 };

  const originals = {
    blacklistFindOne: BlacklistedToken.findOne,
    userFindById: User.findById,
    userFindOne: User.findOne,
    bookingFind: Booking.find,
    bookingFindById: Booking.findById,
    bookingSave: Booking.prototype.save,
    notifSave: Notification.prototype.save,
  };

  let savedBookingDoc = null;
  let overlapRows = [];
  const futureDate = new Date(Date.now() + 48 * 3600000);
  const laterDate = new Date(Date.now() + 96 * 3600000);

  const mockUserQuery = (doc) => ({
    select() { return this; },
    lean: async () => doc,
    then(resolve, reject) { return Promise.resolve(doc).then(resolve, reject); }
  });

  BlacklistedToken.findOne = () => ({
    select() { return this; },
    lean: async () => null,
    then(resolve, reject) { return Promise.resolve(null).then(resolve, reject); }
  });
  User.findById = (id) => mockUserQuery(String(id) === String(customerId) ? customer : worker);
  User.findOne = async () => worker;
  Booking.find = () => ({
    select() { return this; },
    lean: async () => overlapRows
  });
  Booking.findById = async () => savedBookingDoc;
  Booking.prototype.save = async function save() {
    this.populate = async function populate() { return this; };
    return this;
  };
  Notification.prototype.save = async function save() {
    const validationErr = this.validateSync();
    if (validationErr) throw validationErr;
    this._id = this._id || new mongoose.Types.ObjectId();
    return this;
  };

  try {
    await withServer(async (baseUrl) => {
      const headers = {
        'content-type': 'application/json',
        authorization: `Bearer ${makeToken(customer)}`
      };

      // Reject invalid estimatedHours
      const badHours = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          worker: String(workerId),
          date: futureDate.toISOString(),
          address: 'Dhaka',
          description: 'Fix wiring',
          paymentMethod: 'Cash',
          estimatedHours: 20
        })
      });
      assert.equal(badHours.status, 400);

      // Reject overlapping booking
      overlapRows = [{ _id: bookingId, date: futureDate, estimatedHours: 3 }];
      const overlapRes = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          worker: String(workerId),
          date: new Date(futureDate.getTime() + 3600000).toISOString(),
          address: 'Dhaka',
          description: 'Fix fan',
          paymentMethod: 'Cash',
          estimatedHours: 2
        })
      });
      assert.equal(overlapRes.status, 409);

      // Create booking with custom estimatedHours = 4 -> price = 2000
      overlapRows = [];
      const createRes = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          worker: String(workerId),
          date: futureDate.toISOString(),
          address: 'Dhaka',
          description: 'Fix panel',
          paymentMethod: 'Cash',
          estimatedHours: 4
        })
      });
      assert.equal(createRes.status, 201);
      const created = await createRes.json();
      assert.equal(created.estimatedHours, 4);
      assert.equal(created.estimatedPrice, 2000);

      // Reschedule pending booking with updated hours = 3 -> price = 1500
      savedBookingDoc = {
        _id: bookingId,
        customer: customerId,
        worker: workerId,
        status: 'pending',
        date: futureDate,
        estimatedHours: 4,
        estimatedPrice: 2000,
        save: async function save() { return this; },
        populate: async function populate() { return this; }
      };
      const rescheduleRes = await fetch(`${baseUrl}/api/bookings/${bookingId}/reschedule`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ date: laterDate.toISOString(), estimatedHours: 3 })
      });
      assert.equal(rescheduleRes.status, 200);
      const rescheduled = await rescheduleRes.json();
      assert.equal(rescheduled.estimatedHours, 3);
      assert.equal(rescheduled.estimatedPrice, 1500);

      // Cancel booking with reason
      const cancelRes = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ reason: 'Schedule conflict' })
      });
      assert.equal(cancelRes.status, 200);
      const cancelled = await cancelRes.json();
      assert.equal(cancelled.status, 'cancelled');
      assert.equal(cancelled.cancelReason, 'Schedule conflict');

      // Cannot cancel already-cancelled booking
      const repeatCancel = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({})
      });
      assert.equal(repeatCancel.status, 400);
    });
  } finally {
    BlacklistedToken.findOne = originals.blacklistFindOne;
    User.findById = originals.userFindById;
    User.findOne = originals.userFindOne;
    Booking.find = originals.bookingFind;
    Booking.findById = originals.bookingFindById;
    Booking.prototype.save = originals.bookingSave;
    Notification.prototype.save = originals.notifSave;
  }
});
