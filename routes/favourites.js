const express = require('express');
const Favourite = require('../models/Favourite');
const Product = require('../models/Product');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    let favourite = await Favourite.findOne({ user: req.user.id }).populate('products');
    
    if (!favourite) {
      favourite = new Favourite({ user: req.user.id, products: [] });
      await favourite.save();
    }

    res.json({ favourite });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/add/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let favourite = await Favourite.findOne({ user: req.user.id });
    
    if (!favourite) {
      favourite = new Favourite({ user: req.user.id, products: [] });
    }

    if (favourite.products.includes(productId)) {
      return res.status(400).json({ message: 'Product already in favourites' });
    }

    favourite.products.push(productId);
    await favourite.save();
    await favourite.populate('products');

    res.json({ message: 'Product added to favourites successfully', favourite });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/remove/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;

    const favourite = await Favourite.findOne({ user: req.user.id });
    if (!favourite) {
      return res.status(404).json({ message: 'Favourites not found' });
    }

    favourite.products = favourite.products.filter(
      product => product.toString() !== productId
    );

    await favourite.save();
    await favourite.populate('products');

    res.json({ message: 'Product removed from favourites successfully', favourite });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/check/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;

    const favourite = await Favourite.findOne({ user: req.user.id });
    
    const isFavourited = favourite ? favourite.products.includes(productId) : false;

    res.json({ isFavourited });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;