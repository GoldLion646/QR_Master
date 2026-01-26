const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// Create payment session
router.post('/create-session', paymentController.createPaymentSession);

// Confirm payment
router.post('/confirm', paymentController.confirmPayment);

// Get order status
router.get('/order/:orderId', paymentController.getOrderStatus);

// Get receipt
router.get('/receipt/:orderId', paymentController.getReceipt);

// Stripe webhook (needs raw body)
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), paymentController.handleStripeWebhook);

// PayPal webhook
router.post('/webhook/paypal', express.json(), paymentController.handlePayPalWebhook);

module.exports = router;

