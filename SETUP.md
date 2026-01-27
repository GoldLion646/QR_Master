# Quick Setup Guide

## Prerequisites
- Node.js (v14 or higher) installed
- MongoDB running locally or MongoDB Atlas account
- Stripe account (for payments) - optional for testing

## Quick Start

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/qrtp-shop
FRONTEND_URL=http://localhost:3000
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

Start the backend:
```bash
npm start
# or for development:
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file in the `frontend` folder:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here
```

Start the frontend:
```bash
npm run dev
```

### 3. Test the Application

1. Open http://localhost:3000 in your browser
2. Create a product via API (see below) or use the admin panel
3. Scan the QR code or click on a product
4. Complete a test payment

## Creating a Test Product

You can create a product using curl or Postman:

```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Product",
    "description": "A test product",
    "price": 29.99,
    "currency": "USD"
  }'
```

## Troubleshooting

### Backend won't start
- Check if MongoDB is running: `mongod --version`
- Verify your `.env` file exists and has correct values
- Check if port 5000 is available

### Frontend won't start
- Make sure backend is running first
- Check your `.env.local` file
- Try deleting `node_modules` and `.next` folder, then `npm install` again

### Payment not working
- Verify Stripe keys are set correctly
- Check Stripe dashboard for test mode keys
- Ensure backend has STRIPE_SECRET_KEY set
- Ensure frontend has NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY set

### MongoDB connection error
- If using local MongoDB: Make sure MongoDB service is running
- If using MongoDB Atlas: Check your connection string and network access settings
- Verify MONGODB_URI in backend `.env` file

## Common Issues

**"Cannot connect to server"**
- Backend is not running or wrong API URL
- Check `NEXT_PUBLIC_API_URL` in frontend `.env.local`

**"Stripe is not configured"**
- Missing Stripe keys in environment variables
- Keys must start with `sk_test_` (backend) and `pk_test_` (frontend)

**"Product not found"**
- No products in database
- Create a product first using the API

