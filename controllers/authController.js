const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Coupon = require('../models/Coupon');
const CoinTransaction = require('../models/CoinTransaction');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const register = async (req, res) => {
  try {
    const { name, contactNumber, username, password, email, referredBy } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let referrerUser = null;
    if (referredBy) {
      referrerUser = await User.findOne({ username: referredBy });
      if (referrerUser) {
        await CoinTransaction.create({
          user: referrerUser._id,
          type: 'earned',
          amount: 100,
          reason: 'Referral bonus',
          reference: null,
          referenceModel: 'User'
        });
        referrerUser.coins += 100;
        await referrerUser.save();
      }
    }

    const user = new User({
      name,
      contactNumber,
      username,
      password: hashedPassword,
      email,
      referredBy: referrerUser ? referrerUser.username : null
    });

    await user.save();

    if (user.isFirstTime) {
      const couponCode = `WELCOME${user.username.toUpperCase()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      await Coupon.create({
        code: couponCode,
        owner: user._id,
        discount: 10,
        discountType: 'percentage'
      });

      user.isFirstTime = false;
      await user.save();
    }

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        coins: user.coins
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({
      $or: [{ username }, { email: username }]
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        coins: user.coins
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  register,
  login,
  getProfile
};