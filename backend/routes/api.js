const express = require('express');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const BlacklistedToken = require('../models/BlacklistedToken');
const { notifyLocationLifecycle, notifyUserNotification } = require('../services/realtime-lifecycle');
const { sendPasswordResetEmail } = require('../services/email');
const { destroyImage } = require('../services/cloudinary');
const jwt = require('jsonwebtoken');
const { auth, adminOnly, parseBearerToken } = require('../middleware/auth');

const publicRoles = new Set(['customer', 'worker']);
const bookingStatuses = new Set(['pending', 'confirmed', 'completed', 'declined', 'cancelled']);

const parseEstimatedHours = (value) => {
  if (value === undefined || value === null || value === '') return 2;
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 12) return null;
  return numeric;
};

const findOverlappingBooking = async ({ workerId, startDate, hours, excludeBookingId = null }) => {
  const startMs = startDate.getTime();
  const endMs = startMs + hours * 3600000;
  const windowStart = new Date(startMs - 12 * 3600000);
  const windowEnd = new Date(endMs);
  const query = {
    worker: workerId,
    status: { $in: ['pending', 'confirmed'] },
    date: { $gte: windowStart, $lt: windowEnd }
  };
  if (excludeBookingId) query._id = { $ne: excludeBookingId };

  const candidates = await Booking.find(query).select('_id date estimatedHours').lean();
  return candidates.find((existing) => {
    const existingStart = new Date(existing.date).getTime();
    const existingHours = Number.isFinite(Number(existing.estimatedHours)) && Number(existing.estimatedHours) >= 1
      ? Number(existing.estimatedHours)
      : 2;
    const existingEnd = existingStart + existingHours * 3600000;
    return existingStart < endMs && startMs < existingEnd;
  }) || null;
};
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const accessTokenLifetime = '2h';

const PUBLIC_WORKER_PROJECTION = 'name category bio skills pricePerHour rating reviewCount isAvailable distance photoUrl createdAt';

const serializeSessionUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  category: user.category || null,
  phone: user.phone || '',
  address: user.address || '',
  bio: user.bio || '',
  skills: Array.isArray(user.skills) ? user.skills : [],
  pricePerHour: user.pricePerHour ?? null,
  isAvailable: typeof user.isAvailable === 'boolean' ? user.isAvailable : true,
  photoUrl: user.photoUrl || '',
  profileImagePublicId: user.profileImagePublicId || '',
  rating: user.rating ?? 0,
  reviewCount: user.reviewCount ?? 0
});

const canAccessUser = (requester, userId) => (
  requester.role === 'admin' || requester.id === userId
);

const isBookingParticipant = (booking, userId) => (
  booking.customer.toString() === userId || booking.worker.toString() === userId
);

const createAndPushNotification = async (data) => {
  const notification = new Notification(data);
  const saved = await notification.save();
  try {
    await notifyUserNotification(data.recipientId, saved);
  } catch (notifyError) {
    console.error('Unable to push realtime notification:', notifyError.message);
  }
  return saved;
};

const recalculateWorkerRating = async (workerId) => {
  const [summary] = await Review.aggregate([
    { $match: { worker: new mongoose.Types.ObjectId(String(workerId)) } },
    { $group: { _id: '$worker', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  const rating = summary ? Math.round(summary.avgRating * 10) / 10 : 0;
  const reviewCount = summary ? summary.count : 0;
  await User.findByIdAndUpdate(workerId, { $set: { rating, reviewCount } });
  return { rating, reviewCount };
};

// Get all categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find().lean();
    res.set('Cache-Control', 'public, max-age=300');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get workers (with server-side search, filtering, and bounded pagination)
router.get('/workers', async (req, res) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      minRating,
      available,
      page = 1,
      limit = 12
    } = req.query;
    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNumber = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
    const query = { role: 'worker' };

    if (category) query.category = category;
    if (typeof search === 'string' && search.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.name = { $regex: escapedSearch, $options: 'i' };
    }
    if (available === 'true') query.isAvailable = true;

    const hasMinPrice = minPrice !== undefined && String(minPrice).trim() !== '';
    const hasMaxPrice = maxPrice !== undefined && String(maxPrice).trim() !== '';
    const parsedMinPrice = Number(minPrice);
    const parsedMaxPrice = Number(maxPrice);
    if (hasMinPrice && Number.isFinite(parsedMinPrice) && parsedMinPrice >= 0) {
      query.pricePerHour = { ...query.pricePerHour, $gte: parsedMinPrice };
    }
    if (hasMaxPrice && Number.isFinite(parsedMaxPrice) && parsedMaxPrice >= 0) {
      query.pricePerHour = { ...query.pricePerHour, $lte: parsedMaxPrice };
    }

    const hasMinRating = minRating !== undefined && String(minRating).trim() !== '';
    const parsedMinRating = Number(minRating);
    if (hasMinRating && Number.isFinite(parsedMinRating) && parsedMinRating >= 0 && parsedMinRating <= 5) {
      query.rating = { $gte: parsedMinRating };
    }

    if (query.pricePerHour?.$gte > query.pricePerHour?.$lte) {
      return res.status(400).json({ message: 'Minimum price cannot exceed maximum price' });
    }

    const skip = (pageNumber - 1) * limitNumber;
    const [total, workers] = await Promise.all([
      User.countDocuments(query),
      User.find(query)
        .select(PUBLIC_WORKER_PROJECTION)
        .populate('category')
        .sort({ rating: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean()
    ]);

    res.json({
      workers,
      pagination: {
        total,
        page: pageNumber,
        totalPages: Math.ceil(total / limitNumber),
        limit: limitNumber
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a single worker by ID
router.get('/workers/:id', async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid worker ID' });
    }
    const worker = await User.findOne({ _id: req.params.id, role: 'worker' })
      .select(PUBLIC_WORKER_PROJECTION)
      .populate('category')
      .lean();
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json(worker);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single user (self or admin only)
router.get('/users/:id', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.id)) {
      return res.status(403).json({ message: 'Unauthorized to view this user' });
    }
    const user = await User.findById(req.params.id).populate('category');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update worker availability
router.patch('/users/:id/availability', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.id)) {
      return res.status(403).json({ message: 'Unauthorized to update availability' });
    }
    if (typeof req.body.isAvailable !== 'boolean') {
      return res.status(400).json({ message: 'isAvailable must be a boolean' });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'worker' },
      { isAvailable: req.body.isAvailable },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ message: 'Worker not found' });
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update worker profile
router.put('/workers/:id', auth, async (req, res) => {
  try {
    // Only the worker themselves or an admin can update their profile
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to update this profile' });
    }

    // Admin updating: preserve role and category if not provided
    if (req.user.role === 'admin' && req.user.id !== req.params.id) {
      const existing = await User.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Worker not found' });
      // Don't allow admin to change role through this endpoint
      delete req.body.role;
    }

    const { bio, skills, pricePerHour, name, phone, category } = req.body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const updateFields = { name: normalizedName };

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    }
    if (pricePerHour !== undefined) {
      const parsedPrice = Number(pricePerHour);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 100000) {
        return res.status(400).json({ message: 'Hourly price must be between 0 and 100000' });
      }
      updateFields.pricePerHour = parsedPrice;
    }
    if (skills !== undefined) {
      const normalizedSkills = Array.isArray(skills)
        ? skills.map(skill => typeof skill === 'string' ? skill.trim() : '').filter(Boolean)
        : [];
      if (normalizedSkills.length > 20) {
        return res.status(400).json({ message: 'A service listing can include at most 20 skills' });
      }
      updateFields.skills = normalizedSkills;
    }
    if (bio !== undefined) {
      updateFields.bio = typeof bio === 'string' ? bio.trim() : '';
    }
    if (phone !== undefined) {
      updateFields.phone = typeof phone === 'string' ? phone.trim() : '';
    }
    if (category !== undefined && category !== '') {
      if (category === null) {
        updateFields.category = null;
      } else if (!mongoose.isObjectIdOrHexString(category)) {
        return res.status(400).json({ message: 'Invalid service category' });
      } else {
        const existingCategory = await Category.findById(category).select('_id').lean();
        if (!existingCategory) {
          return res.status(400).json({ message: 'Selected service category does not exist' });
        }
        updateFields.category = existingCategory._id;
      }
    }

    const updatedWorker = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'worker' },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).populate('category');

    if (!updatedWorker) return res.status(404).json({ message: 'Worker not found' });
    res.json(updatedWorker);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update customer profile
router.put('/customers/:id', auth, async (req, res) => {
  try {
    // Only the customer themselves or an admin can update their profile
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to update this profile' });
    }

    const { name, phone, address } = req.body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    }

    const updatedCustomer = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'customer' },
      {
        $set: {
          name: normalizedName,
          phone: typeof phone === 'string' ? phone.trim() : '',
          address: typeof address === 'string' ? address.trim() : ''
        }
      },
      { new: true, runValidators: true }
    );

    if (!updatedCustomer) return res.status(404).json({ message: 'Customer not found' });
    res.json(updatedCustomer);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Create a booking
router.post('/bookings', auth, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can create bookings' });
    }

    const { worker, date, address, description, paymentMethod, estimatedHours: rawHours } = req.body;
    if (!worker || !date || !address?.trim() || !description?.trim() || !paymentMethod) {
      return res.status(400).json({ message: 'Worker, date, address, description, and payment method are required' });
    }
    if (paymentMethod !== 'Cash') {
      return res.status(503).json({
        success: false,
        code: 'ONLINE_PAYMENTS_DISABLED',
        message: 'Online payments are temporarily unavailable. Please select Cash.'
      });
    }
    if (address.trim().length > 300 || description.trim().length > 1000) {
      return res.status(400).json({ message: 'Address or description is too long' });
    }

    const estimatedHours = parseEstimatedHours(rawHours);
    if (estimatedHours === null) {
      return res.status(400).json({ message: 'Estimated hours must be a whole number between 1 and 12' });
    }

    const bookingDate = new Date(date);
    if (Number.isNaN(bookingDate.getTime()) || bookingDate <= new Date()) {
      return res.status(400).json({ message: 'Booking date must be a valid future date' });
    }

    const selectedWorker = await User.findOne({ _id: worker, role: 'worker' });
    if (!selectedWorker) return res.status(404).json({ message: 'Worker not found' });
    if (!selectedWorker.isAvailable) {
      return res.status(409).json({ message: 'This worker is currently unavailable' });
    }
    if (!Number.isFinite(selectedWorker.pricePerHour) || selectedWorker.pricePerHour < 0) {
      return res.status(400).json({ message: 'This worker does not have a valid hourly rate' });
    }

    const overlapping = await findOverlappingBooking({
      workerId: selectedWorker._id,
      startDate: bookingDate,
      hours: estimatedHours
    });
    if (overlapping) {
      return res.status(409).json({ message: 'This time slot overlaps with an existing booking for this professional.' });
    }

    const newBooking = new Booking({
      customer: req.user.id,
      worker,
      date: bookingDate,
      address: address.trim(),
      description: description.trim(),
      estimatedHours,
      estimatedPrice: selectedWorker.pricePerHour * estimatedHours,
      paymentMethod: 'Cash'
    });
    const savedBooking = await newBooking.save();

    // Create Notification for the worker
    const customer = await User.findById(savedBooking.customer);
    await createAndPushNotification({
      recipientId: savedBooking.worker,
      senderId: savedBooking.customer,
      type: 'new_booking',
      title: 'New Booking Request',
      message: `You have received a new booking request from ${customer?.name || 'a customer'}.`,
      link: '/worker-dashboard'
    });

    res.status(201).json(savedBooking);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get bookings for a user (customer or worker)
router.get('/bookings/user/:userId', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.userId)) {
      return res.status(403).json({ message: 'Unauthorized to view these bookings' });
    }
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const query = user.role === 'customer' ? { customer: user._id } : { worker: user._id };
    const bookings = await Booking.find(query)
      .populate('customer', 'name photoUrl phone')
      .populate({ path: 'worker', select: 'name photoUrl category pricePerHour rating reviewCount', populate: { path: 'category' } })
      .sort({ date: -1 })
      .lean();

    const bookingIds = bookings.map((booking) => booking._id);
    const reviews = bookingIds.length > 0
      ? await Review.find({ booking: { $in: bookingIds } }).select('booking rating comment createdAt').lean()
      : [];
    const reviewByBooking = new Map(reviews.map((review) => [String(review.booking), review]));

    res.json(bookings.map((booking) => ({
      ...booking,
      review: reviewByBooking.get(String(booking._id)) || null
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update booking status (worker / admin)
router.patch('/bookings/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!bookingStatuses.has(status) || status === 'pending' || status === 'cancelled') {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const existingBooking = await Booking.findById(req.params.id);
    if (!existingBooking) return res.status(404).json({ message: 'Booking not found' });
    if (req.user.role !== 'admin' && existingBooking.worker.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the assigned worker can update this booking' });
    }

    const allowedTransitions = {
      pending: new Set(['confirmed', 'declined']),
      confirmed: new Set(['completed']),
      completed: new Set(),
      declined: new Set(),
      cancelled: new Set()
    };
    if (!allowedTransitions[existingBooking.status]?.has(status)) {
      return res.status(400).json({ message: `Cannot change booking from ${existingBooking.status} to ${status}` });
    }

    existingBooking.status = status;
    const booking = await existingBooking.save();
    await booking.populate('worker');

    if (status === 'completed') {
      try {
        await notifyLocationLifecycle(booking._id, 'booking_completed');
      } catch (lifecycleError) {
        console.error('Unable to clear realtime location state:', lifecycleError.message);
      }
    }

    if (booking) {
      let title = '';
      let message = '';
      let recipientId = booking.customer;

      if (status === 'confirmed') {
        title = 'Booking Confirmed';
        message = `Your booking for ${booking.worker?.name || 'the service'} has been confirmed.`;
      } else if (status === 'completed') {
        title = 'Service Completed';
        message = `The service has been marked as complete. Thank you for choosing ServiGo!`;
      } else if (status === 'declined') {
        title = 'Booking Declined';
        message = `Your booking request was declined.`;
      }

      if (title && message) {
        await createAndPushNotification({
          recipientId,
          senderId: booking.worker._id,
          type: `booking_${status}`,
          title,
          message,
          link: '/customer-dashboard'
        });
      }
    }

    res.json(booking);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Cancel a booking (customer owner / admin)
router.patch('/bookings/:id/cancel', auth, async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    const existingBooking = await Booking.findById(req.params.id);
    if (!existingBooking) return res.status(404).json({ message: 'Booking not found' });
    if (req.user.role !== 'admin' && existingBooking.customer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the customer who created this booking can cancel it' });
    }
    if (!['pending', 'confirmed'].includes(existingBooking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${existingBooking.status} booking` });
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length > 300) {
      return res.status(400).json({ message: 'Cancellation reason must be 300 characters or fewer' });
    }

    const wasConfirmed = existingBooking.status === 'confirmed';
    existingBooking.status = 'cancelled';
    existingBooking.cancelReason = reason;
    const saved = await existingBooking.save();

    if (wasConfirmed) {
      try {
        await notifyLocationLifecycle(saved._id, 'booking_cancelled');
      } catch (lifecycleError) {
        console.error('Unable to clear realtime location state:', lifecycleError.message);
      }
    }

    const customer = await User.findById(saved.customer).select('name').lean();
    await createAndPushNotification({
      recipientId: saved.worker,
      senderId: saved.customer,
      type: 'booking_cancelled',
      title: 'Booking Cancelled',
      message: `${customer?.name || 'A customer'} cancelled a booking${reason ? `: ${reason}` : '.'}`,
      link: '/worker-dashboard'
    });

    await saved.populate('customer', 'name photoUrl phone');
    await saved.populate({ path: 'worker', select: 'name photoUrl category pricePerHour rating reviewCount', populate: { path: 'category' } });
    res.json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Reschedule a booking (customer owner / admin)
router.patch('/bookings/:id/reschedule', auth, async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    const existingBooking = await Booking.findById(req.params.id);
    if (!existingBooking) return res.status(404).json({ message: 'Booking not found' });
    if (req.user.role !== 'admin' && existingBooking.customer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the customer who created this booking can reschedule it' });
    }
    if (!['pending', 'confirmed'].includes(existingBooking.status)) {
      return res.status(400).json({ message: `Cannot reschedule a ${existingBooking.status} booking` });
    }

    const nextDate = new Date(req.body?.date);
    if (Number.isNaN(nextDate.getTime()) || nextDate <= new Date()) {
      return res.status(400).json({ message: 'New booking date must be a valid future date' });
    }

    const nextHours = req.body?.estimatedHours !== undefined
      ? parseEstimatedHours(req.body.estimatedHours)
      : (existingBooking.estimatedHours || 2);
    if (nextHours === null) {
      return res.status(400).json({ message: 'Estimated hours must be a whole number between 1 and 12' });
    }

    const overlapping = await findOverlappingBooking({
      workerId: existingBooking.worker,
      startDate: nextDate,
      hours: nextHours,
      excludeBookingId: existingBooking._id
    });
    if (overlapping) {
      return res.status(409).json({ message: 'This time slot overlaps with an existing booking for this professional.' });
    }

    const worker = await User.findById(existingBooking.worker).select('pricePerHour').lean();
    existingBooking.date = nextDate;
    existingBooking.estimatedHours = nextHours;
    if (worker && Number.isFinite(worker.pricePerHour) && worker.pricePerHour >= 0) {
      existingBooking.estimatedPrice = worker.pricePerHour * nextHours;
    }
    existingBooking.rescheduledAt = new Date();
    const saved = await existingBooking.save();

    const customer = await User.findById(saved.customer).select('name').lean();
    await createAndPushNotification({
      recipientId: saved.worker,
      senderId: saved.customer,
      type: 'booking_rescheduled',
      title: 'Booking Rescheduled',
      message: `${customer?.name || 'A customer'} rescheduled their booking to ${nextDate.toLocaleString()}.`,
      link: '/worker-dashboard'
    });

    await saved.populate('customer', 'name photoUrl phone');
    await saved.populate({ path: 'worker', select: 'name photoUrl category pricePerHour rating reviewCount', populate: { path: 'category' } });
    res.json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get messages for a booking
router.get('/messages/:bookingId', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (req.user.role !== 'admin' && !isBookingParticipant(booking, req.user.id)) {
      return res.status(403).json({ message: 'Unauthorized to view these messages' });
    }
    const messages = await Message.find({ bookingId: req.params.bookingId }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Save a new message
router.post('/messages', auth, async (req, res) => {
  try {
    if (!['customer', 'worker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only customers and workers can send messages' });
    }

    const { bookingId, content } = req.body;
    if (!bookingId || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ message: 'Booking and message content are required' });
    }
    if (content.trim().length > 2000) {
      return res.status(400).json({ message: 'Messages cannot exceed 2000 characters' });
    }
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (!isBookingParticipant(booking, req.user.id)) {
      return res.status(403).json({ message: 'Unauthorized to message this booking' });
    }

    const newMessage = new Message({
      bookingId,
      senderId: req.user.id,
      senderModel: req.user.role === 'customer' ? 'Customer' : 'Worker',
      content: content.trim()
    });
    const savedMessage = await newMessage.save();

    // Create Notification for the recipient
    if (booking) {
      const recipientId = savedMessage.senderId.toString() === booking.customer.toString()
        ? booking.worker
        : booking.customer;

      await createAndPushNotification({
        recipientId,
        senderId: savedMessage.senderId,
        type: 'new_message',
        title: 'New Message',
        message: `You have a new message regarding booking #${booking._id.toString().slice(-6)}`,
        link: booking.customer.toString() === recipientId.toString() ? '/customer-dashboard' : '/worker-dashboard'
      });

    }

    res.status(201).json(savedMessage);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Logout User
router.post('/auth/logout', auth, async (req, res) => {
  try {
    const token = parseBearerToken(req.header('Authorization'));
    if (token) {
      await BlacklistedToken.create({ token });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error logging out', error: error.message });
  }
});

// Get Analytics for Dashboard Charts
router.get('/analytics/:userId', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.userId)) {
      return res.status(403).json({ message: 'Unauthorized to view these analytics' });
    }
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // In a real production app, we would use MongoDB aggregation.
    // For this implementation, we will fetch the bookings and calculate.
    const query = user.role === 'admin'
      ? {}
      : user.role === 'customer'
        ? { customer: user._id }
        : { worker: user._id };
    const bookings = await Booking.find(query)
      .populate({ path: 'worker', select: 'category', populate: { path: 'category', select: 'name' } })
      .lean();

    // Calculate last 7 calendar days trend (excluding future-dated bookings)
    const trends = [0, 0, 0, 0, 0, 0, 0];
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Category distribution
    const categoryCount = {};
    let totalBookings = 0;

    bookings.forEach(booking => {
      const bookingDate = new Date(booking.createdAt || booking.date);
      if (!Number.isNaN(bookingDate.getTime())) {
        bookingDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((todayStart - bookingDate) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 7) {
          const index = 6 - diffDays;
          trends[index]++;
        }
      }

      if (booking.worker && booking.worker.category) {
        const catName = booking.worker.category.name;
        categoryCount[catName] = (categoryCount[catName] || 0) + 1;
        totalBookings++;
      }
    });

    const categoryDistribution = Object.keys(categoryCount).map(cat => ({
      name: cat,
      percentage: Math.round((categoryCount[cat] / totalBookings) * 100) || 0
    }));

    res.json({ trends, categoryDistribution });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REAL AUTH ROUTES
router.get('/auth/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('category').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user: serializeSessionUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'customer', category, phone } = req.body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
    }
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and include a letter and number' });
    }
    if (!publicRoles.has(role)) {
      return res.status(400).json({ message: 'Role must be customer or worker' });
    }

    let resolvedCategory = null;
    if (role === 'worker' && category) {
      if (!mongoose.isObjectIdOrHexString(category)) {
        return res.status(400).json({ message: 'Please select a valid service category' });
      }
      const existingCategory = await Category.findById(category).select('_id').lean();
      if (!existingCategory) {
        return res.status(400).json({ message: 'Selected service category does not exist' });
      }
      resolvedCategory = existingCategory._id;
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const newUser = new User({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role,
      phone: typeof phone === 'string' ? phone.trim() : undefined,
      category: resolvedCategory
    });

    await newUser.save();
    if (resolvedCategory) await newUser.populate('category');

    const token = jwt.sign(
      { id: newUser._id, role: newUser.role, sessionVersion: newUser.sessionVersion || 0 },
      process.env.JWT_SECRET,
      { expiresIn: accessTokenLifetime }
    );

    res.status(201).json({
      token,
      user: serializeSessionUser(newUser)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !emailRegex.test(email.trim())) {
      return res.status(400).json({ message: 'A valid email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+password +sessionVersion')
      .populate('category');
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    // Use model method to compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = jwt.sign(
      { id: user._id, role: user.role, sessionVersion: user.sessionVersion || 0 },
      process.env.JWT_SECRET,
      { expiresIn: accessTokenLifetime }
    );

    res.json({
      token,
      user: serializeSessionUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/auth/forgot-password', async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const user = await User.findOne({ email });
    let resetToken;
    if (user) {
      resetToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
      await user.save({ validateModifiedOnly: true });
      try {
        await sendPasswordResetEmail({ to: email, name: user.name, resetToken });
      } catch (emailError) {
        console.error('Unable to send password reset email:', emailError.message);
      }
    }

    const response = { message: 'If an account exists for that email, password reset instructions have been created.' };
    if (resetToken && process.env.NODE_ENV !== 'production') response.resetToken = resetToken;
    res.json(response);
  } catch (error) {
    res.status(500).json({ message: 'Unable to start password reset' });
  }
});

router.post('/auth/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || token.length < 32) {
      return res.status(400).json({ message: 'A valid reset token is required' });
    }
    if (typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and include a letter and number' });
    }

    const resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpires: { $gt: Date.now() }
    }).select('+resetPasswordToken +resetPasswordExpires +sessionVersion');
    if (!user) return res.status(400).json({ message: 'Reset token is invalid or expired' });

    user.password = password;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to reset password' });
  }
});

// NOTE: /mock-user/:role endpoint has been permanently removed for security.

// Admin Routes
router.get('/admin/stats', auth, adminOnly, async (req, res) => {
  try {
    const [totalUsers, totalWorkers, totalCustomers, totalBookings, totalRevenue] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'worker' }),
      User.countDocuments({ role: 'customer' }),
      Booking.countDocuments(),
      Booking.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$estimatedPrice' } } }
      ])
    ]);

    res.json({
      totalUsers,
      totalWorkers,
      totalCustomers,
      totalBookings,
      totalRevenue: totalRevenue[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/users', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find().populate('category').skip(skip).limit(limitNum).sort({ createdAt: -1 }),
      User.countDocuments()
    ]);

    res.json({
      users,
      pagination: {
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/admin/bookings', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [bookings, total] = await Promise.all([
      Booking.find()
        .populate('customer')
        .populate('worker')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Booking.countDocuments()
    ]);

    res.json({
      bookings,
      pagination: {
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/admin/users/:id', auth, adminOnly, async (req, res) => {
  try {
    const userId = req.params.id;
    if (!mongoose.isObjectIdOrHexString(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    if (req.user.id === userId) {
      return res.status(400).json({ message: 'Admins cannot delete their own account' });
    }

    const targetUser = await User.findById(userId).select('role profileImagePublicId').lean();
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (targetUser.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot be deleted here' });
    }

    const relatedBookings = await Booking.find({
      $or: [{ customer: userId }, { worker: userId }]
    }).select('_id status').lean();
    const bookingIds = relatedBookings.map((booking) => booking._id);
    const activeBookingIds = relatedBookings
      .filter((booking) => booking.status === 'confirmed')
      .map((booking) => booking._id);

    const reviewsByDeletedCustomer = targetUser.role === 'customer'
      ? await Review.find({ customer: userId }).select('worker').lean()
      : [];
    const affectedWorkerIds = [...new Set(reviewsByDeletedCustomer.map((review) => String(review.worker)))];

    await Promise.all([
      Booking.deleteMany({ _id: { $in: bookingIds } }),
      Message.deleteMany({
        $or: [
          { senderId: userId },
          ...(bookingIds.length > 0 ? [{ bookingId: { $in: bookingIds } }] : [])
        ]
      }),
      Review.deleteMany({ $or: [{ customer: userId }, { worker: userId }] }),
      Notification.deleteMany({ $or: [{ recipientId: userId }, { senderId: userId }] }),
      User.findByIdAndDelete(userId)
    ]);

    if (affectedWorkerIds.length > 0) {
      await Promise.all(affectedWorkerIds.map((workerId) => recalculateWorkerRating(workerId)));
    }

    await Promise.all([
      ...activeBookingIds.map((bookingId) => (
        notifyLocationLifecycle(bookingId, 'booking_deleted').catch((lifecycleError) => {
          console.error('Unable to clear realtime location state:', lifecycleError.message);
        })
      )),
      targetUser.profileImagePublicId
        ? destroyImage(targetUser.profileImagePublicId).catch((cleanupError) => {
          console.error('Failed to delete removed user profile image:', cleanupError.message);
        })
        : Promise.resolve()
    ]);

    res.json({ message: 'User and all associated data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get notifications for a user
router.get('/notifications/:userId', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.userId)) {
      return res.status(403).json({ message: 'Unauthorized to view these notifications' });
    }
    const notifications = await Notification.find({ recipientId: req.params.userId })
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark single notification as read
router.patch('/notifications/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user.id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json(notification);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Mark all as read
router.patch('/notifications/user/:userId/read-all', auth, async (req, res) => {
  try {
    if (!canAccessUser(req.user, req.params.userId)) {
      return res.status(403).json({ message: 'Unauthorized to update these notifications' });
    }
    await Notification.updateMany(
      { recipientId: req.params.userId, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Submit a review for a completed booking
router.post('/reviews', auth, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only customers can submit reviews' });
    }

    const { bookingId, rating, comment = '' } = req.body;
    if (!bookingId || !mongoose.isObjectIdOrHexString(bookingId)) {
      return res.status(400).json({ message: 'A valid booking ID is required' });
    }
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number between 1 and 5' });
    }
    const trimmedComment = typeof comment === 'string' ? comment.trim() : '';
    if (trimmedComment.length > 1000) {
      return res.status(400).json({ message: 'Comment cannot exceed 1000 characters' });
    }

    const booking = await Booking.findById(bookingId).lean();
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.customer) !== req.user.id) {
      return res.status(403).json({ message: 'You can only review your own bookings' });
    }
    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Only completed bookings can be reviewed' });
    }

    const existing = await Review.findOne({ booking: bookingId }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ message: 'You have already reviewed this booking' });
    }

    const review = new Review({
      booking: booking._id,
      customer: booking.customer,
      worker: booking.worker,
      rating: numericRating,
      comment: trimmedComment
    });
    const savedReview = await review.save();
    const summary = await recalculateWorkerRating(booking.worker);

    await createAndPushNotification({
      recipientId: booking.worker,
      senderId: booking.customer,
      type: 'new_review',
      title: 'New Customer Review',
      message: `You received a ${numericRating}-star review for booking #${String(booking._id).slice(-6)}.`,
      link: '/worker-dashboard'
    });

    res.status(201).json({ review: savedReview, workerRating: summary });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already reviewed this booking' });
    }
    res.status(400).json({ message: error.message });
  }
});

// Public reviews for a worker
router.get('/workers/:id/reviews', async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ message: 'Invalid worker ID' });
    }
    const pageNumber = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limitNumber = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    const [total, reviews] = await Promise.all([
      Review.countDocuments({ worker: req.params.id }),
      Review.find({ worker: req.params.id })
        .populate('customer', 'name photoUrl')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean()
    ]);

    res.json({
      reviews,
      pagination: {
        total,
        page: pageNumber,
        totalPages: Math.ceil(total / limitNumber),
        limit: limitNumber
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
