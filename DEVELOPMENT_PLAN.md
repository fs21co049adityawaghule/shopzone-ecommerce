# E-Commerce Website Development Plan

## Project Overview
- **Project Name**: ShopZone E-Commerce Platform
- **Type**: Full-stack E-commerce Web Application
- **Core Functionality**: Complete online shopping platform with user authentication, product management, cart system, coupon rewards, and admin panel
- **Target Users**: Online shoppers, Adminstrators

---

## 1. Architecture

### Technology Stack
```
Frontend: HTML5, CSS3, JavaScript (ES6+)
Backend: Node.js + Express.js
Database: MongoDB (Atlas)
Authentication: JWT (JSON Web Tokens)
Hosting: Vercel (Frontend + API), MongoDB Atlas (Database)
```

### Project Structure
```
ecommerce-website/
├── public/                    # Frontend Static Files
│   ├── css/style.css         # Main Stylesheet
│   ├── js/                   # JavaScript Files
│   │   ├── main.js          # Main frontend logic
│   │   ├── cart.js          # Cart functionality
│   │   ├── shop.js          # Shop page logic
│   │   ├── product-detail.js
│   │   ├── favourites.js
│   │   ├── reviews.js
│   │   ├── contact.js
│   │   ├── admin.js         # Admin panel
│   │   └── common.js        # Shared functions
│   ├── images/              # Product images
│   ├── index.html           # Home page
│   ├── shop.html            # Products page
│   ├── cart.html            # Cart page
│   ├── favourites.html      # Wishlist page
│   ├── reviews.html         # Reviews page
│   ├── about.html           # About page
│   ├── contact.html         # Contact page
│   ├── product-detail.html  # Product detail page
│   └── admin.html           # Admin panel
├── models/                   # Database Models
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   ├── Review.js
│   ├── Cart.js
│   ├── Favourite.js
│   ├── Coupon.js
│   ├── CoinTransaction.js
│   └── Contact.js
├── routes/                   # API Routes
│   ├── auth.js
│   ├── products.js
│   ├── cart.js
│   ├── orders.js
│   ├── reviews.js
│   ├── favourites.js
│   ├── coupons.js
│   ├── contact.js
│   └── admin.js
├── controllers/             # Route Controllers
├── middleware/              # Auth Middleware
├── seedData.js             # Database Seeding
├── server.js               # Main Server
├── package.json
├── vercel.json             # Vercel Config
└── .env                    # Environment Variables

---

## 2. Database Schema

### User Schema
```javascript
{
  name: String (required),
  contactNumber: String (required),
  username: String (unique, required),
  password: String (required, min 6 chars),
  email: String (unique, required),
  role: String (enum: ['user', 'admin'], default: 'user'),
  coins: Number (default: 0),
  isFirstTime: Boolean (default: true),
  referredBy: String (nullable),
  createdAt: Date
}
```

### Product Schema
```javascript
{
  name: String (required),
  price: Number (required),
  description: String,
  category: String (required),
  subCategory: String,
  images: [String],
  colors: [String],
  stock: Number (default: 0),
  trending: Boolean (default: false),
  newLaunch: Boolean (default: false),
  mostSelling: Boolean (default: false),
  createdAt: Date
}
```

### Order Schema
```javascript
{
  userId: ObjectId (ref: User),
  products: [{
    productId: ObjectId,
    name: String,
    price: Number,
    quantity: Number,
    image: String
  }],
  totalAmount: Number,
  couponUsed: String,
  discountAmount: Number,
  coinsRedeemed: Number,
  deliveryAddress: {
    fullName: String,
    address: String,
    city: String,
    pincode: String,
    phone: String
  },
  status: String (enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  createdAt: Date
}
```

### Review Schema
```javascript
{
  userId: ObjectId (ref: User),
  productId: ObjectId (ref: Product),
  rating: Number (1-5),
  comment: String,
  helpful: Number (default: 0),
  helpfulUsers: [ObjectId],
  createdAt: Date
}
```

### Coupon Schema
```javascript
{
  code: String (unique, required),
  discountType: String (enum: ['percentage', 'fixed']),
  discountValue: Number,
  minOrderAmount: Number,
  maxUses: Number,
  usedCount: Number (default: 0),
  validFrom: Date,
  validUntil: Date,
  createdFor: ObjectId (ref: User, nullable),
  isActive: Boolean (default: true)
}
```

### Cart Schema
```javascript
{
  userId: ObjectId (ref: User),
  products: [{
    productId: ObjectId,
    name: String,
    price: Number,
    quantity: Number,
    image: String
  }],
  updatedAt: Date
}
```

### Favourite Schema
```javascript
{
  userId: ObjectId (ref: User),
  productId: ObjectId (ref: Product),
  createdAt: Date
}
```

### CoinTransaction Schema
```javascript
{
  userId: ObjectId (ref: User),
  amount: Number,
  type: String (enum: ['earned', 'redeemed', 'bonus']),
  description: String,
  orderId: ObjectId (ref: Order, nullable),
  createdAt: Date
}
```

---

## 3. API Routes

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (protected)
- `/profile` - UpdatePUT /api/auth profile (protected)

### Products
- `GET /api/products` - Get all products (with filters)
- `GET /api/products/:id` - Get single product
- `GET /api/products/trending` - Get trending products
- `GET /api/products/new-launches` - Get new products
- `POST /api/products` - Create product (admin)
- `PUT /api/products/:id` - Update product (admin)
- `DELETE /api/products/:id` - Delete product (admin)

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart/add` - Add to cart
- `PUT /api/cart/update` - Update quantity
- `DELETE /api/cart/remove/:productId` - Remove from cart
- `DELETE /api/cart/clear` - Clear cart

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create order
- `GET /api/orders/:id` - Get order details

### Favourites
- `GET /api/favourites` - Get user favourites
- `POST /api/favourites/:productId` - Add to favourites
- `DELETE /api/favourites/:productId` - Remove from favourites

### Reviews
- `GET /api/reviews` - Get all reviews
- `GET /api/reviews/product/:productId` - Get product reviews
- `POST /api/reviews` - Create review (logged in users)
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review
- `POST /api/reviews/:id/helpful` - Vote helpful

### Coupons
- `GET /api/coupons` - Get all coupons (admin)
- `GET /api/coupons/my-coupons` - Get user coupons
- `POST /api/coupons` - Create coupon (admin)
- `POST /api/coupons/validate` - Validate coupon
- `POST /api/coupons/generate-welcome` - Generate welcome coupon

### Coins
- `GET /api/coupons/coins` - Get user coins
- `GET /api/coupons/coins/transactions` - Get coin history
- `POST /api/coupons/coins/redeem` - Redeem coins
- `POST /api/coupons/coins/referral` - Claim referral coins

### Contact
- `POST /api/contact` - Submit contact form
- `GET /api/contact` - Get all messages (admin)
- `DELETE /api/contact/:id` - Delete message (admin)

### Admin
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/users` - Get all users
- `GET /api/admin/orders` - Get all orders
- `PUT /api/admin/orders/:id/status` - Update order status
- `GET /api/admin/reviews` - Get all reviews
- `DELETE /api/admin/users/:id` - Delete user

---

## 4. Features Breakdown

### User Features
1. **Authentication**
   - Register with name, username, email, password, contact
   - Login with username/password
   - JWT token-based session
   - Auto-login on page refresh

2. **Shopping**
   - Browse all products
   - Filter by category
   - Search products
   - View product details
   - Add to cart
   - Add to favourites
   - Quantity management

3. **Checkout**
   - View cart
   - Apply coupon codes
   - Redeem coins
   - Enter delivery address
   - Place order

4. **Rewards**
   - Welcome coupon on first signup
   - Earn coins on purchases (10 per ₹100)
   - 100 coins per referral
   - 500 bonus coins when coupon reaches 10 uses

5. **Reviews**
   - View all reviews
   - Leave reviews (logged in users)
   - Star rating (1-5)
   - Mark reviews as helpful

### Admin Features
1. **Dashboard**
   - Total users
   - Total orders
   - Total revenue
   - Recent orders

2. **Product Management**
   - Add new products
   - Edit products
   - Upload images
   - Delete products

3. **Order Management**
   - View all orders
   - Update order status

4. **User Management**
   - View all users
   - Delete users

5. **Coupon Management**
   - Create coupons
   - Set discount type/value
   - Set usage limits

6. **Review Moderation**
   - View all reviews
   - Delete inappropriate reviews

---

## 5. Milestones

### Phase 1: Project Setup
- [x] Initialize Node.js project
- [x] Set up Express server
- [x] Configure MongoDB connection
- [x] Create database models
- [x] Set up authentication middleware

### Phase 2: Backend API
- [x] Implement authentication routes
- [x] Implement product CRUD
- [x] Implement cart functionality
- [x] Implement order processing
- [x] Implement reviews
- [x] Implement coupons and coins

### Phase 3: Frontend Development
- [x] Create HTML pages
- [x] Style with CSS
- [x] Implement JavaScript logic
- [x] Connect to API

### Phase 4: Admin Panel
- [x] Create admin dashboard
- [x] Product management UI
- [x] Order management UI

### Phase 5: Database Seeding
- [x] Create sample products
- [x] Create sample users
- [x] Create sample reviews

### Phase 6: Deployment
- [ ] Deploy to Vercel
- [ ] Configure MongoDB Atlas
- [ ] Test production build
- [ ] Provide live URL

---

## 6. UI/UX Design

### Color Palette
- Primary: #2563eb (Blue)
- Secondary: #64748b (Slate)
- Accent: #f59e0b (Amber)
- Background: #ffffff
- Text: #1e293b
- Error: #ef4444
- Success: #22c55e

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

### Page Layouts

#### Home Page
1. Navigation bar with logo, links, auth buttons, cart
2. Hero section with CTA
3. New Launches section (horizontal scroll)
4. Trending Products section
5. Services section (5 cards)
6. Most Selling section
7. Customer Reviews section
8. Coupon Center section
9. Coins Rewards section
10. About Preview section
11. Footer

#### Shop Page
1. Search bar
2. Category filters sidebar
3. Product grid (4 columns desktop, 2 mobile)
4. Each product: image, name, price, favorite button, add to cart

#### Product Detail Page
1. Image gallery (left)
2. Product info (right): name, price, colors, description, quantity, add to cart, buy now, favorite

#### Cart Page
1. Cart items list
2. Quantity controls
3. Apply coupon section
4. Redeem coins section
5. Delivery address form
6. Order summary
7. Checkout button

#### Admin Panel
1. Sidebar navigation
2. Dashboard with stats cards
3. Products table with CRUD
4. Orders table with status update
5. Users table
6. Reviews management

---

## 7. Deployment Instructions

### Prerequisites
1. Vercel account
2. MongoDB Atlas account

### Steps
1. Create MongoDB Atlas cluster
2. Get connection string
3. Push to GitHub
4. Import project to Vercel
5. Set environment variables:
   - MONGODB_URI
   - JWT_SECRET
   - ADMIN_EMAIL
   - ADMIN_PASSWORD
6. Deploy
7. Access live URL

---

## 8. Environment Variables

```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/ecommerce
JWT_SECRET=your_secret_key_here
ADMIN_EMAIL=admin@shop.com
ADMIN_PASSWORD=admin123
```

---

## 9. Live Deployment Links

**Frontend + Backend**: [To be deployed on Vercel]
**Database**: MongoDB Atlas

---

## 10. Default Credentials

**Admin:**
- Email: admin@shop.com
- Password: admin123

**Sample Users:**
- johndoe / password123
- janesmith / password123
