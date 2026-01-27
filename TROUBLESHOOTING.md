# Troubleshooting Guide

## Common Issues and Solutions

### 1. Backend Server Won't Start

**Error: "Cannot find module"**
```bash
cd backend
npm install
```

**Error: "Port 5000 already in use"**
- Change PORT in `.env` file to a different port (e.g., 5001)
- Or kill the process using port 5000

**Error: "MongoDB connection error"**
- Make sure MongoDB is running: `mongod --version`
- Check your `MONGODB_URI` in `.env` file
- For local MongoDB: `mongodb://localhost:27017/qrtp-shop`
- For MongoDB Atlas: Check your connection string and network access

### 2. Frontend Won't Start

**Error: "Cannot find module"**
```bash
cd frontend
npm install
```

**Error: "Port 3000 already in use"**
- Next.js will automatically use the next available port
- Or specify: `npm run dev -- -p 3001`

**Error: "Module not found"**
- Delete `node_modules` and `.next` folder
- Run `npm install` again

### 3. API Connection Issues

**Error: "Cannot connect to server"**
- Make sure backend is running on port 5000
- Check `NEXT_PUBLIC_API_URL` in frontend `.env.local`
- Verify CORS is enabled in backend (it should be)

**Test backend connection:**
```bash
curl http://localhost:5000/api/health
```

Should return: `{"status":"OK","message":"QR Master Checkout API is running"}`

### 4. Payment Issues

**Error: "Stripe is not configured"**
- Backend: Set `STRIPE_SECRET_KEY` in backend `.env` (starts with `sk_test_`)
- Frontend: Set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in frontend `.env.local` (starts with `pk_test_`)
- Get test keys from: https://dashboard.stripe.com/test/apikeys

**Error: "Payment session creation failed"**
- Check backend logs for detailed error
- Verify product exists in database
- Check Stripe keys are correct

### 5. Database Issues

**Error: "Product not found"**
- Create a product first using the API:
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","description":"Test","price":29.99,"currency":"USD"}'
```

**Error: "Invalid product ID format"**
- Make sure you're using a valid MongoDB ObjectId (24 character hex string)

### 6. QR Code Issues

**QR code not displaying**
- Check browser console for errors
- Verify `qrcode.react` package is installed
- Make sure product has a valid ID

### 7. Route Not Found Errors

**Error: "Route not found"**
- Check route order in `backend/routes/products.js` - `/qr/:qrCode` must come before `/:id`
- Verify you're using the correct HTTP method (GET, POST, etc.)

## Testing the Application

### Step 1: Test Backend
```bash
cd backend
npm start
# Should see: "Server is running on port 5000"
# Should see: "MongoDB connected successfully"
```

### Step 2: Test Backend API
```bash
# Health check
curl http://localhost:5000/api/health

# Get products (should return empty array initially)
curl http://localhost:5000/api/products

# Create a product
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","description":"A test product","price":29.99,"currency":"USD"}'
```

### Step 3: Test Frontend
```bash
cd frontend
npm run dev
# Open http://localhost:3000 in browser
```

### Step 4: Test Payment Flow
1. Create a product (via API or admin panel)
2. Navigate to product page
3. Click "Proceed to Checkout"
4. Select payment method
5. Complete test payment

## Debug Mode

Enable detailed error messages:
- Backend: Set `NODE_ENV=development` in `.env`
- Frontend: Errors will show in browser console

## Still Having Issues?

1. Check all environment variables are set correctly
2. Verify both servers are running
3. Check browser console for frontend errors
4. Check terminal/console for backend errors
5. Verify MongoDB is running and accessible
6. Test API endpoints directly with curl or Postman

