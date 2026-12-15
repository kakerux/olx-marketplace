# 🛒 OLX Marketplace Clone — Full-Stack Classifieds Platform

A full-stack peer-to-peer classifieds marketplace built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js). Users can browse listings, filter by category or location, post new product ads with multiple images, manage their active listings, and simulate featured-listing or checkout payments via Razorpay.

🔗 **Live Demo:** [olx-marketplace-nine.vercel.app](https://olx-marketplace-nine.vercel.app)

---

## ✨ Key Features

- **User Authentication & Authorization:** Secure registration, login, and protected routes powered by JSON Web Tokens (JWT) and bcrypt password hashing.
- **Product Listings (CRUD):** Create, read, update, and delete second-hand product ads with detailed descriptions, pricing, condition tags, and location data.
- **Cloud Image Uploads:** Multi-image upload and optimized media delivery integrated with **Cloudinary**.
- **Search & Category Filtering:** Real-time keyword search, category browsing, and price/location filtering for fast product discovery.
- **Payment Integration:** Integrated **Razorpay** (test mode) for simulating secure checkout and ad-promotion transactions.
- **Responsive UI:** Clean, mobile-first interface styled with **Tailwind CSS** and modular React components.

---

## 🛠️ Tech Stack

**Frontend**
- React.js (Vite)
- Tailwind CSS
- React Router & Axios

**Backend**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JSON Web Tokens (JWT) & bcrypt

**Services & Deployment**
- **Media Storage:** Cloudinary
- **Payments:** Razorpay API (Test Mode)
- **Hosting:** Vercel (Frontend) & Render (Backend)

---

## 📁 Project Structure

```text
olx-marketplace/
├── client/                 # React frontend (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── components/     # Reusable UI components (Navbar, ProductCard, etc.)
│   │   ├── pages/          # Route pages (Home, PostAd, ProductDetails, Login, Profile)
│   │   ├── context/        # Auth & global state management
│   │   └── App.jsx
│   └── package.json
├── server/                 # Node.js & Express backend
│   ├── config/             # MongoDB & Cloudinary configuration
│   ├── controllers/        # Route handler logic
│   ├── middleware/         # JWT auth & file upload (Multer) middleware
│   ├── models/             # Mongoose schemas (User, Product, Order)
│   ├── routes/             # REST API endpoints
│   └── server.js
└── README.md

1. Clone the Repository
git clone [https://github.com/kakerux/olx-marketplace.git](https://github.com/kakerux/olx-marketplace.git)
cd olx-marketplace

2. Backend Setup
cd server
npm install

3. Create a .env file inside the server/ directory and add the following environment variables:
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret

3. Frontend Setup
cd client
npm install

Create a .env file inside the client/ directory:

VITE_API_BASE_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=your_razorpay_test_key_id
