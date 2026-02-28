const express = require('express');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('items.product')
      .sort({ createdAt: -1 });
    
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product')
      .populate('user', 'name email');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json({ order });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { deliveryAddress, couponCode, coinsUsed } = req.body;

    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    let totalAmount = 0;
    for (const item of cart.items) {
      if (item.product.stock < item.quantity) {
        return res.status(400).json({ 
          message: `Insufficient stock for ${item.product.name}` 
        });
      }
      totalAmount += item.product.price * item.quantity;
    }

    let discountAmount = 0;
    let coupon = null;

    if (couponCode) {
      coupon = await Coupon.findOne({ 
        code: couponCode.toUpperCase(), 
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

      if (coupon.discountType === 'percentage') {
        discountAmount = (totalAmount * coupon.discount) / 100;
      } else {
        discountAmount = Math.min(coupon.discount, totalAmount);
      }

      coupon.usedBy.push({ user: req.user.id });
      coupon.currentUses++;
      await coupon.save();

      if (coupon.currentUses === 10) {
        await CoinTransaction.create({
          user: coupon.owner,
          type: 'earned',
          amount: 500,
          reason: 'Coupon milestone reward',
          reference: coupon._id,
          referenceModel: 'Order'
        });

        const couponOwner = await User.findById(coupon.owner);
        couponOwner.coins += 500;
        await couponOwner.save();
      }
    }

    let coinDiscount = 0;
    if (coinsUsed && coinsUsed > 0) {
      const user = await User.findById(req.user.id);
      if (coinsUsed > user.coins) {
        return res.status(400).json({ message: 'Insufficient coins' });
      }
      coinDiscount = Math.min(coinsUsed, totalAmount - discountAmount);
      
      await CoinTransaction.create({
        user: req.user.id,
        type: 'redeemed',
        amount: coinDiscount,
        reason: 'Coins used for discount',
        reference: null,
        referenceModel: 'Order'
      });

      user.coins -= coinDiscount;
      await user.save();
    }

    const finalAmount = totalAmount - discountAmount - coinDiscount;

    const order = new Order({
      user: req.user.id,
      items: cart.items.map(item => ({
        product: item.product._id,
        quantity: item.quantity,
        price: item.product.price
      })),
      totalAmount,
      discountAmount: discountAmount + coinDiscount,
      finalAmount,
      deliveryAddress,
      couponCode: coupon ? coupon.code : null,
      coinsUsed: coinDiscount,
      coinsEarned: Math.floor(finalAmount / 100) * 10
    });

    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity }
      });
    }

    await order.save();

    if (order.coinsEarned > 0) {
      await CoinTransaction.create({
        user: req.user.id,
        type: 'earned',
        amount: order.coinsEarned,
        reason: 'Order completion reward',
        reference: order._id,
        referenceModel: 'Order'
      });

      const user = await User.findById(req.user.id);
      user.coins += order.coinsEarned;
      await user.save();
    }

    cart.items = [];
    await cart.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('items.product');

    res.status(201).json({ 
      message: 'Order placed successfully', 
      order: populatedOrder 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('items.product');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ message: 'Order status updated successfully', order });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;