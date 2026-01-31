const Order = require('../models/Order');
const Product = require('../models/Product');
const { sendReceiptEmail } = require('../utils/emailService');
const { generateReceiptHTML } = require('../utils/receiptGenerator');

// Initialize Stripe only if key is provided
let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
} else {
  console.warn('Warning: STRIPE_SECRET_KEY not set. Stripe payments will not work.');
}

// Initialize PayPal SDK
let paypal = null;
if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
  try {
    const paypalSdk = require('@paypal/checkout-server-sdk');
    const environment = process.env.PAYPAL_ENVIRONMENT === 'production' 
      ? new paypalSdk.core.LiveEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
      : new paypalSdk.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET);
    paypal = new paypalSdk.core.PayPalHttpClient(environment);
  } catch (err) {
    console.warn('Warning: PayPal SDK initialization failed:', err.message);
  }
} else {
  console.warn('Warning: PayPal credentials not set. PayPal payments will not work.');
}

// Initialize Square SDK
let squareClient = null;
if (process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_APPLICATION_ID) {
  try {
    const { Client, Environment } = require('square');
    squareClient = new Client({
      accessToken: process.env.SQUARE_ACCESS_TOKEN,
      environment: process.env.SQUARE_ENVIRONMENT === 'production' ? Environment.Production : Environment.Sandbox,
    });
  } catch (err) {
    console.warn('Warning: Square SDK initialization failed:', err.message);
  }
} else {
  console.warn('Warning: Square credentials not set. Square payments will not work.');
}

// Create payment session
exports.createPaymentSession = async (req, res) => {
  try {
    const { productId, paymentProvider, customerEmail } = req.body;
    
    // Get product
    const product = await Product.findById(productId);
    if (!product || !product.active) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Generate order ID
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Create order
    const order = new Order({
      orderId,
      productId: product._id,
      productName: product.name,
      amount: product.price,
      currency: product.currency,
      paymentProvider: paymentProvider || 'stripe',
      paymentStatus: 'pending',
      customerEmail: customerEmail || ''
    });
    
    await order.save();
    
    // Handle different payment providers
    let paymentData = {};
    
    if (paymentProvider === 'stripe') {
      if (!stripe) {
        return res.status(500).json({ error: 'Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.' });
      }
      
      // Create Stripe payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(product.price * 100), // Convert to cents
        currency: product.currency.toLowerCase(),
        metadata: {
          orderId: orderId,
          productId: product._id.toString()
        }
      });
      
      order.paymentIntentId = paymentIntent.id;
      await order.save();
      
      paymentData = {
        clientSecret: paymentIntent.client_secret,
        publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
      };
    } else if (paymentProvider === 'paypal') {
      if (!paypal) {
        return res.status(500).json({ error: 'PayPal is not configured. Please set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in environment variables.' });
      }
      
      try {
        const paypalSdk = require('@paypal/checkout-server-sdk');
        const request = new paypalSdk.orders.OrdersCreateRequest();
        request.prefer("return=representation");
        request.requestBody({
          intent: 'CAPTURE',
          purchase_units: [{
            reference_id: orderId,
            amount: {
              currency_code: product.currency.toUpperCase(),
              value: product.price.toFixed(2)
            },
            description: product.name
          }],
          application_context: {
            brand_name: 'QR Master Checkout',
            landing_page: 'NO_PREFERENCE',
            user_action: 'PAY_NOW',
            return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-success?orderId=${orderId}`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/pay/${product._id}`
          }
        });
        
        const paypalOrder = await paypal.execute(request);
        const approvalUrl = paypalOrder.result.links.find(link => link.rel === 'approve').href;
        
        order.paymentIntentId = paypalOrder.result.id;
        await order.save();
        
        paymentData = {
          orderId: paypalOrder.result.id,
          approvalUrl: approvalUrl,
          clientId: process.env.PAYPAL_CLIENT_ID
        };
      } catch (error) {
        console.error('PayPal order creation error:', error);
        return res.status(500).json({ error: 'Failed to create PayPal order: ' + error.message });
      }
    } else if (paymentProvider === 'square') {
      if (!squareClient) {
        return res.status(500).json({ error: 'Square is not configured. Please set SQUARE_ACCESS_TOKEN and SQUARE_APPLICATION_ID in environment variables.' });
      }
      
      try {
        const { PaymentsApi, Money } = require('square');
        const paymentsApi = new PaymentsApi(squareClient);
        
        const amountMoney = {
          amount: BigInt(Math.round(product.price * 100)),
          currency: product.currency.toUpperCase()
        };
        
        const requestBody = {
          sourceId: 'cnon:card-nonce-ok', // This will be replaced by actual nonce from frontend
          idempotencyKey: orderId,
          amountMoney: amountMoney,
          note: `Order ${orderId} - ${product.name}`
        };
        
        // Store order for later payment processing
        order.paymentIntentId = `square-${orderId}`;
        await order.save();
        
        paymentData = {
          applicationId: process.env.SQUARE_APPLICATION_ID,
          locationId: process.env.SQUARE_LOCATION_ID || '',
          amount: product.price,
          currency: product.currency,
          orderId: orderId,
          note: 'Square payment will be processed on frontend'
        };
      } catch (error) {
        console.error('Square payment setup error:', error);
        return res.status(500).json({ error: 'Failed to setup Square payment: ' + error.message });
      }
    } else if (paymentProvider === 'applepay' || paymentProvider === 'googlepay') {
      // Apple Pay and Google Pay use Stripe as the payment processor
      if (!stripe) {
        return res.status(500).json({ error: 'Stripe is required for Apple Pay and Google Pay. Please set STRIPE_SECRET_KEY.' });
      }
      
      try {
        // Create payment intent with payment method types
        const paymentMethodTypes = paymentProvider === 'applepay' 
          ? ['card', 'apple_pay'] 
          : ['card', 'google_pay'];
        
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(product.price * 100),
          currency: product.currency.toLowerCase(),
          payment_method_types: paymentMethodTypes,
          metadata: {
            orderId: orderId,
            productId: product._id.toString(),
            paymentProvider: paymentProvider
          }
        });
        
        order.paymentIntentId = paymentIntent.id;
        await order.save();
        
        paymentData = {
          clientSecret: paymentIntent.client_secret,
          publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
          paymentMethod: paymentProvider
        };
      } catch (error) {
        console.error(`${paymentProvider} setup error:`, error);
        return res.status(500).json({ error: `Failed to setup ${paymentProvider}: ` + error.message });
      }
    }
    
    res.json({
      orderId: order.orderId,
      amount: order.amount,
      currency: order.currency,
      paymentProvider: order.paymentProvider,
      paymentData
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Helper function to send receipt email
const sendReceiptIfNeeded = async (order) => {
  if (order.paymentStatus === 'completed' && order.customerEmail && !order.receiptSent) {
    try {
      const product = await Product.findById(order.productId);
      if (product) {
        const receiptHtml = generateReceiptHTML(order, product);
        const emailResult = await sendReceiptEmail(order, product, receiptHtml);
        
        if (emailResult.success) {
          order.receiptSent = true;
          await order.save();
          console.log(`Receipt email sent for order ${order.orderId}`);
        } else {
          console.error(`Failed to send receipt email for order ${order.orderId}:`, emailResult.error);
        }
      }
    } catch (error) {
      console.error('Error sending receipt email:', error);
    }
  }
};

// Confirm payment
exports.confirmPayment = async (req, res) => {
  try {
    const { orderId, paymentIntentId, paymentId, sourceId } = req.body;
    
    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (order.paymentProvider === 'stripe' || order.paymentProvider === 'applepay' || order.paymentProvider === 'googlepay') {
      if (!stripe) {
        return res.status(500).json({ error: 'Stripe is not configured.' });
      }
      
      if (!paymentIntentId) {
        return res.status(400).json({ error: 'Payment intent ID is required' });
      }
      
      // Verify payment with Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status === 'succeeded') {
        order.paymentStatus = 'completed';
        await order.save();
        
        // Send receipt email
        await sendReceiptIfNeeded(order);
        
        res.json({
          success: true,
          order: order,
          message: 'Payment confirmed successfully'
        });
      } else {
        order.paymentStatus = paymentIntent.status === 'processing' ? 'processing' : 'failed';
        await order.save();
        
        res.status(400).json({
          success: false,
          error: `Payment status: ${paymentIntent.status}`
        });
      }
    } else if (order.paymentProvider === 'paypal') {
      if (!paypal) {
        return res.status(500).json({ error: 'PayPal is not configured.' });
      }
      
      const { paymentId } = req.body;
      if (!paymentId) {
        return res.status(400).json({ error: 'PayPal payment ID is required' });
      }
      
      try {
        const paypalSdk = require('@paypal/checkout-server-sdk');
        // Use the PayPal order ID stored in paymentIntentId
        const paypalOrderId = order.paymentIntentId || paymentId;
        const request = new paypalSdk.orders.OrdersCaptureRequest(paypalOrderId);
        request.requestBody({});
        
        const capture = await paypal.execute(request);
        
        if (capture.result.status === 'COMPLETED') {
          order.paymentStatus = 'completed';
          order.paymentIntentId = paymentId;
          await order.save();
          
          // Send receipt email
          await sendReceiptIfNeeded(order);
          
          res.json({
            success: true,
            order: order,
            message: 'PayPal payment confirmed successfully'
          });
        } else {
          order.paymentStatus = 'failed';
          await order.save();
          
          res.status(400).json({
            success: false,
            error: `PayPal payment status: ${capture.result.status}`
          });
        }
      } catch (error) {
        console.error('PayPal capture error:', error);
        return res.status(500).json({ error: 'Failed to capture PayPal payment: ' + error.message });
      }
    } else if (order.paymentProvider === 'square') {
      if (!squareClient) {
        return res.status(500).json({ error: 'Square is not configured.' });
      }
      
      const { sourceId } = req.body;
      if (!sourceId) {
        return res.status(400).json({ error: 'Square source ID (nonce) is required' });
      }
      
      try {
        const { PaymentsApi, Money } = require('square');
        const paymentsApi = new PaymentsApi(squareClient);
        
        const amountMoney = {
          amount: BigInt(Math.round(order.amount * 100)),
          currency: order.currency.toUpperCase()
        };
        
        const requestBody = {
          sourceId: sourceId,
          idempotencyKey: order.orderId,
          amountMoney: amountMoney,
          note: `Order ${order.orderId} - ${order.productName}`
        };
        
        const { result } = await paymentsApi.createPayment(requestBody);
        
        if (result.payment && result.payment.status === 'COMPLETED') {
          order.paymentStatus = 'completed';
          order.paymentIntentId = result.payment.id;
          await order.save();
          
          // Send receipt email
          await sendReceiptIfNeeded(order);
          
          res.json({
            success: true,
            order: order,
            message: 'Square payment confirmed successfully'
          });
        } else {
          order.paymentStatus = 'failed';
          await order.save();
          
          res.status(400).json({
            success: false,
            error: `Square payment status: ${result.payment?.status || 'unknown'}`
          });
        }
      } catch (error) {
        console.error('Square payment error:', error);
        return res.status(500).json({ error: 'Failed to process Square payment: ' + error.message });
      }
    } else {
      // Fallback for unknown providers
      order.paymentStatus = 'completed';
      await order.save();
      
      // Send receipt email
      await sendReceiptIfNeeded(order);
      
      res.json({
        success: true,
        order: order,
        message: 'Payment confirmed successfully'
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get order status
exports.getOrderStatus = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId })
      .populate('productId');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get receipt for an order
exports.getReceipt = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId })
      .populate('productId');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const product = order.productId || {
      name: order.productName,
      description: ''
    };
    
    const receiptHtml = generateReceiptHTML(order, product);
    
    res.setHeader('Content-Type', 'text/html');
    res.send(receiptHtml);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Webhook handler for Stripe
exports.handleStripeWebhook = async (req, res) => {
  console.log('Received Stripe webhook');
  if (!stripe) {
    return res.status(500).json({ error: 'Stripe is not configured.' });
  }
  
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
  }
  
  // Handle the event
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const order = await Order.findOne({ paymentIntentId: paymentIntent.id });
    
    if (order) {
      order.paymentStatus = 'completed';
      await order.save();
      console.log(`Order ${order.orderId} marked as completed via webhook`);
      // Send receipt email
      await sendReceiptIfNeeded(order);
    }
  }
  
  res.json({ received: true });
};

// Webhook handler for PayPal
exports.handlePayPalWebhook = async (req, res) => {
  if (!paypal) {
    return res.status(500).json({ error: 'PayPal is not configured.' });
  }
  
  try {
    const event = req.body;
    
    // Handle different PayPal webhook events
    if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      const paymentId = event.resource?.supplementary_data?.related_ids?.order_id;
      if (paymentId) {
        const order = await Order.findOne({ paymentIntentId: paymentId });
        if (order) {
          order.paymentStatus = 'completed';
          await order.save();
          console.log(`Order ${order.orderId} marked as completed via PayPal webhook`);
          // Send receipt email
          await sendReceiptIfNeeded(order);
        }
      }
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('PayPal webhook error:', error);
    res.status(400).json({ error: error.message });
  }
};

