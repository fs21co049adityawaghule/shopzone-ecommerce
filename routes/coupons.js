const express = require('express');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/my-coupons', auth, async (req, res) => {
  try {
    const coupons = await Coupon.find({ 
      owner: req.user.id,
      isActive: true,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    res.json({ coupons });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/validate', auth, async (req, res) => {
  try {
    const { code, totalAmount } = req.body;

    const coupon = await Coupon.findOne({ 
      code: code.toUpperCase(), 
      isActive: true 
    });

    if (!coupon) {
      return res.status(400).json({ message: 'Invalid coupon code' });
    }

    const alreadyUsed = coupon.usedBy.some(
      use => use.user.toString() === req.user.id
    );

    if (alreadyUsed) {
      return res.status(400).json({ message: 'Coupon already used' });
    }

    if (coupon.currentUses >= coupon.maxUses) {
      return res.status(400).json({ message: 'Coupon usage limit reached' });
    }

    if (coupon.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Coupon has expired' });
    }

    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = (totalAmount * coupon.discount) / 100;
    } else {
      discountAmount = Math.min(coupon.discount, totalAmount);
    }

    res.json({ 
      valid: true, 
      coupon,
      discountAmount 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/', adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    let query = {};

    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const coupons = await Coupon.find(query)
      .populate('owner', 'name username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Coupon.countDocuments(query);

    res.json({ 
      coupons, 
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/', adminAuth, async (req, res) => {
  try {
    const { code, owner, discount, discountType, maxUses } = req.body;

    const user = await User.findById(owner);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const coupon = new Coupon({
      code: code.toUpperCase(),
      owner,
      discount,
      discountType,
      maxUses
    });

    await coupon.save();
    await coupon.populate('owner', 'name username');

    res.status(201).json({ 
      message: 'Coupon created successfully', 
      coupon 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/coins', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('coins');
    const transactions = await CoinTransaction.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ 
      coins: user.coins, 
      transactions 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/coins/redeem', auth, async (req, res) => {
  try {
    const { amount, reward } = req.body;

    const user = await User.findById(req.user.id);
    if (user.coins < amount) {
      return res.status(400).json({ message: 'Insufficient coins' });
    }

    await CoinTransaction.create({
      user: req.user.id,
      type: 'redeemed',
      amount,
      reason: `Redeemed: ${reward}`,
      reference: null,
      referenceModel: 'User'
    });

    user.coins -= amount;
    await user.save();

    res.json({ 
      message: 'Coins redeemed successfully',
      remainingCoins: user.coins 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;