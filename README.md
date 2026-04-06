# 🛒 Bazaar — Full-Stack E-Commerce Platform

India's Amazon-style marketplace built with **Next.js 14 + Node.js + MongoDB**.

---

## 🗂️ Project Structure

```
bazaar/platform/apps/
├── backend/          → Node.js + Express + TypeScript API
│   └── src/
│       ├── models/       → All Mongoose models (15+)
│       ├── controllers/  → Business logic (5 controllers)
│       ├── routes/       → All API routes (17 route files)
│       ├── middleware/   → Auth, rate limiting, error handling
│       ├── utils/        → Helpers + massive seed file
│       └── socket/       → Socket.IO real-time events
└── frontend/         → Next.js 14 App Router
    └── src/
        ├── app/          → All pages (20+ pages)
        ├── components/   → Navbar, CartDrawer, ProductCard, Footer
        ├── store/        → Zustand stores (auth, cart, wishlist)
        └── lib/          → Axios API client
```

---

## ⚡ Quick Start

### 1. Backend

```bash
cd bazaar/platform/apps/backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env — set MONGODB_URI to your MongoDB connection string

# Seed database with Amazon-style data
npx ts-node src/utils/seed.ts

# Start development server
npm run dev
# → Running at http://localhost:5000
```

### 2. Frontend

```bash
cd bazaar/platform/apps/frontend

# Install dependencies
npm install

# Start development server
npm run dev
# → Running at http://localhost:3000
```

---

## 🔑 Demo Credentials

| Role        | Email                  | Password     |
| ----------- | ---------------------- | ------------ |
| Super Admin | superadmin@bazaar.in   | Super@123    |
| Admin       | admin@bazaar.in        | Admin@123    |
| Seller 1    | techvista@bazaar.in    | Tech@123     |
| Seller 2    | fashionhub@bazaar.in   | Fashion@123  |
| Customer 1  | rahul.sharma@gmail.com | Customer@123 |
| Customer 2  | priya.patel@yahoo.com  | Customer@123 |

> **Quick login**: On the login page, click the **Admin**, **Seller**, or **Customer** buttons to auto-fill credentials.

---

## 📦 Models (15 total)

| Model              | Description                                     |
| ------------------ | ----------------------------------------------- |
| **User**           | Customers, Sellers, Admins with addresses       |
| **Product**        | Full catalog with variants, images, brand, SKU  |
| **Category**       | Hierarchical with subcategories + banner images |
| **Store**          | Seller stores with bank details + commission    |
| **Order**          | Complete order lifecycle with tracking          |
| **Cart**           | Per-user cart with variants                     |
| **Wallet**         | Balance, transactions, loyalty points           |
| **Review**         | Star ratings, verified purchase, helpful votes  |
| **Wishlist**       | User wishlist                                   |
| **Coupon**         | % / fixed / free-shipping discounts             |
| **Booking**        | Service bookings with scheduling                |
| **Notification**   | In-app notifications                            |
| **Banner**         | Homepage banners with positions                 |
| **Conversation**   | Chat between buyer/seller                       |
| **Message**        | Individual chat messages                        |
| **PlatformConfig** | Global platform settings                        |
| **ActivityLog**    | Admin audit log                                 |

---

## 🛣️ API Routes (17 route files)

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
PUT    /api/auth/profile
PUT    /api/auth/change-password

GET    /api/products?search=&category=&sort=&minPrice=&maxPrice=
GET    /api/products/featured
GET    /api/products/best-sellers
GET    /api/products/:slug
POST   /api/products         (Seller)
PUT    /api/products/:id     (Seller)
DELETE /api/products/:id     (Seller)

GET    /api/categories
GET    /api/categories/:slug
GET    /api/categories/:slug/products

GET    /api/cart
POST   /api/cart/items
PUT    /api/cart/items/:itemId
DELETE /api/cart/items/:itemId

POST   /api/orders
GET    /api/orders/my
GET    /api/orders/seller    (Seller)
GET    /api/orders/admin/all (Admin)
GET    /api/orders/:id
POST   /api/orders/:id/cancel

GET    /api/wallet
GET    /api/wallet/transactions
POST   /api/wallet/add
POST   /api/wallet/withdraw

GET    /api/admin/dashboard  (Admin)
GET    /api/admin/users      (Admin)
PUT    /api/admin/users/:id  (Admin)
GET    /api/admin/coupons    (Admin)
POST   /api/admin/coupons    (Admin)

GET    /api/analytics/seller (Seller)
GET    /api/reviews/product/:productId
POST   /api/reviews
GET    /api/notifications
GET    /api/wishlist
POST   /api/wishlist
...and more
```

---

## 🎨 Frontend Pages

| Page             | Route                  | Auth   |
| ---------------- | ---------------------- | ------ |
| Home             | `/`                    | No     |
| Products         | `/products`            | No     |
| Product Detail   | `/product/[slug]`      | No     |
| Category         | `/category/[slug]`     | No     |
| Cart             | `/cart`                | Yes    |
| Checkout         | `/checkout`            | Yes    |
| Orders           | `/orders`              | Yes    |
| Order Detail     | `/orders/[id]`         | Yes    |
| Wallet           | `/wallet`              | Yes    |
| Profile          | `/profile`             | Yes    |
| Wishlist         | `/wishlist`            | Yes    |
| Login            | `/auth/login`          | No     |
| Register         | `/auth/register`       | No     |
| Seller Dashboard | `/seller/dashboard`    | Seller |
| Seller Products  | `/seller/products`     | Seller |
| Add Product      | `/seller/products/new` | Seller |
| Admin Dashboard  | `/admin/dashboard`     | Admin  |
| Admin Users      | `/admin/users`         | Admin  |
| Admin Orders     | `/admin/orders`        | Admin  |

---

## 🐛 Hydration Error — Root Cause & Fix Applied

The hydration error `Expected server HTML to contain a matching <div>` was caused by:

1. **No `'use client'`** on components that use browser APIs
2. **`localStorage` access during SSR** — server has no `localStorage`
3. **Client stores (Zustand) rendering different HTML** than the server

### How it's fixed in this project:

```tsx
// ✅ layout.tsx — suppressHydrationWarning on html and body
<html lang="en" suppressHydrationWarning>
  <body suppressHydrationWarning>
    <Providers>{children}</Providers>
  </body>
</html>;

("use client");
useEffect(() => {
  initialize();
}, []); // NOT on render

const [mounted, setMounted] = useState(false);
useEffect(() => setMounted(true), []);
if (!mounted) return null;
```

---

## 🌱 Seed Data

After running the seed script you'll have:

- **10 categories** (Electronics, Fashion, Home, Books, Sports, Beauty, Toys, Automotive, Grocery, Pets)
- **6 approved seller stores** with bank details
- **25 products** (iPhones, Samsung, MacBook, Nike shoes, kurtas, books, mattresses, etc.)
- **7 customers** with Indian addresses
- **2 admin users** (Super Admin + Admin)
- **100 orders** with realistic statuses and items
- **6 coupons** (WELCOME10, SAVE500, FREESHIP, etc.)
- **4 banners** for homepage
- **Reviews** for every product
- **Wallets** for all users with transaction history

---

## 🔧 Environment Variables

**Backend** (`apps/backend/.env`):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/bazaar
JWT_SECRET=your_secret_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
FRONTEND_URL=http://localhost:3000
```

**Frontend** (`apps/frontend/.env.local`):

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## 🚀 Production Deployment

```bash
# Backend
npm run build
npm start

# Frontend
npm run build
npm start
```

Use MongoDB Atlas for database, and deploy to Railway/Render (backend) + Vercel (frontend).
