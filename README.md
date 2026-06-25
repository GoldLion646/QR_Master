# QR Master Checkout

A web application where each product has a QR code. Users scan the QR code, choose a payment provider, complete payment, and receive confirmation with optional digital receipt.

## Tech Stack

- **Frontend**: React with Next.js (server-side rendering & routing)
- **Backend**: Node.js + Express (API endpoints, payment session handling)
- **Database**: MongoDB (store products, orders, transactions)
- **Payments**: Stripe, PayPal, Square SDKs
- **QR Code**: qrcode NPM package (server-side) & qrcode.react (client-side)
- **Hosting**: Vercel (frontend) + Render/Heroku (backend/API)

## Project Structure

```
qrtp-shop/
├── backend/
│   ├── package.json
│   ├── server.js
│   ├── routes/
│   │   ├── products.js
│   │   └── payments.js
│   ├── controllers/
│   │   ├── productController.js
│   │   └── paymentController.js
│   └── models/
│       ├── Product.js
│       └── Order.js
├── frontend/
│   ├── package.json
│   ├── pages/
│   │   ├── index.js
│   │   ├── product/[id].js
│   │   └── pay/[id].js
│   ├── components/
│   │   ├── QRCodeDisplay.js
│   │   └── PaymentButtons.js
│   └── styles/
│       └── globals.css
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- Stripe account (for payment processing)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory with the following variables:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/qrtp-shop
STRIPE_SECRET_KEY=sk_test_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx
FRONTEND_URL=http://localhost:3000
```

4. Start the backend server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The backend API will be running on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the frontend directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Stripe (required for Stripe, Apple Pay, Google Pay)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxx

# PayPal (optional)
NEXT_PUBLIC_PAYPAL_CLIENT_ID=your_paypal_client_id

# Square (optional)
NEXT_PUBLIC_SQUARE_APPLICATION_ID=your_square_app_id
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_square_location_id
```

See [PAYMENT_SETUP.md](./PAYMENT_SETUP.md) for detailed payment provider configuration.

4. Start the development server:
```bash
npm run dev
```

The frontend will be running on `http://localhost:3000`

## API Endpoints

### Products

- `GET /api/products` - Get all active products
- `GET /api/products/:id` - Get product by ID
- `GET /api/products/qr/:qrCode` - Get product by QR code
- `POST /api/products` - Create a new product
- `PUT /api/products/:id` - Update a product
- `DELETE /api/products/:id` - Delete a product (soft delete)
- `POST /api/products/:id/qrcode` - Generate QR code for a product

### Payments

- `POST /api/payments/create-session` - Create a payment session
- `POST /api/payments/confirm` - Confirm payment
- `GET /api/payments/order/:orderId` - Get order status
- `POST /api/payments/webhook/stripe` - Stripe webhook handler

## Features

- ✅ Product management with QR code generation
- ✅ Multiple payment provider support (Stripe, PayPal, Square, Apple Pay, Google Pay)
- ✅ Order tracking and status management
- ✅ Payment confirmation and receipts
- ✅ Responsive design

## Payment Providers

The application supports multiple payment providers:

- ✅ **Stripe** - Credit/debit cards, fully integrated
- ✅ **PayPal** - PayPal Checkout integration
- ✅ **Square** - Square Web Payments SDK
- ✅ **Apple Pay** - Via Stripe (requires Stripe setup)
- ✅ **Google Pay** - Via Stripe (requires Stripe setup)

See [PAYMENT_SETUP.md](./PAYMENT_SETUP.md) for detailed setup instructions for each payment provider.

## Next Steps

1. ✅ **Payment providers**: All major payment providers implemented
2. **Build admin panel**: Create an interface for adding and managing products
3. **Add digital receipts**: Implement email notification system for order confirmations
4. **Deploy**: Deploy backend to Render/Heroku and frontend to Vercel
5. **Add authentication**: Implement user authentication for admin panel
6. **Add analytics**: Track QR code scans and payment conversions

## Environment Variables

See `.env.example` files in both `backend/` and `frontend/` directories for required environment variables.

## License

ISC

This is the readme file

