# Payment Provider Setup Guide

This guide explains how to configure each payment provider for the QR Master Checkout application.

## 1. Stripe Setup

### Backend Configuration
Add to `backend/.env`:
```env
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### Frontend Configuration
Add to `frontend/.env.local`:
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
```

### Getting Stripe Keys
1. Go to https://dashboard.stripe.com/
2. Navigate to Developers > API keys
3. Copy your test keys (use live keys for production)
4. For webhooks, go to Developers > Webhooks and create an endpoint

**Note:** Apple Pay and Google Pay use Stripe as the payment processor, so Stripe must be configured for these to work.

---

## 2. PayPal Setup

### Backend Configuration
Add to `backend/.env`:
```env
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
PAYPAL_ENVIRONMENT=sandbox
# For production, set: PAYPAL_ENVIRONMENT=production
```

### Frontend Configuration
Add to `frontend/.env.local`:
```env
NEXT_PUBLIC_PAYPAL_CLIENT_ID=your_paypal_client_id
```

### Getting PayPal Credentials
1. Go to https://developer.paypal.com/
2. Log in or create an account
3. Navigate to Dashboard > My Apps & Credentials
4. Create a new app or use the default sandbox app
5. Copy the Client ID and Secret
6. For production, switch to Live mode and get production credentials

---

## 3. Square Setup

### Backend Configuration
Add to `backend/.env`:
```env
SQUARE_APPLICATION_ID=your_square_application_id
SQUARE_ACCESS_TOKEN=your_square_access_token
SQUARE_LOCATION_ID=your_square_location_id
SQUARE_ENVIRONMENT=sandbox
# For production, set: SQUARE_ENVIRONMENT=production
```

### Frontend Configuration
Add to `frontend/.env.local`:
```env
NEXT_PUBLIC_SQUARE_APPLICATION_ID=your_square_application_id
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_square_location_id
```

### Getting Square Credentials
1. Go to https://developer.squareup.com/
2. Log in or create an account
3. Navigate to Dashboard
4. Create a new application
5. Copy the Application ID and Access Token
6. Get your Location ID from the Square Dashboard > Locations
7. For production, use production credentials from your Square account

---

## 4. Apple Pay Setup

Apple Pay uses Stripe as the payment processor. You need:

1. **Stripe Configuration** (see Stripe Setup above)
2. **Apple Developer Account** (for production)
   - Register your domain with Apple
   - Configure Apple Pay in your Apple Developer account
   - Add domain verification file to your website

### Frontend Configuration
No additional configuration needed if Stripe is set up. Apple Pay will automatically appear in the Stripe Payment Element if:
- User is on a supported device (iOS, macOS, Safari)
- User has Apple Pay configured
- Domain is verified (for production)

---

## 5. Google Pay Setup

Google Pay uses Stripe as the payment processor. You need:

1. **Stripe Configuration** (see Stripe Setup above)
2. **Google Pay Merchant Account** (for production)
   - Register at https://pay.google.com/business/console
   - Complete merchant verification
   - Configure your payment methods

### Frontend Configuration
No additional configuration needed if Stripe is set up. Google Pay will automatically appear in the Stripe Payment Element if:
- User is on a supported device/browser
- User has Google Pay configured
- Merchant account is verified (for production)

---

## Testing Payment Providers

### Test Cards

**Stripe:**
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Use any future expiry date and any CVC

**PayPal:**
- Use the PayPal sandbox test accounts created in your developer dashboard
- Or use real PayPal account in sandbox mode

**Square:**
- Use Square's test card numbers from their documentation
- Test cards: `4111111111111111` (Visa), `5555555555554444` (Mastercard)

**Apple Pay / Google Pay:**
- Use test cards in your Stripe test mode
- Or use real payment methods on test devices

---

## Environment Variables Summary

### Backend `.env`
```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# PayPal
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_ENVIRONMENT=sandbox

# Square
SQUARE_APPLICATION_ID=...
SQUARE_ACCESS_TOKEN=...
SQUARE_LOCATION_ID=...
SQUARE_ENVIRONMENT=sandbox
```

### Frontend `.env.local`
```env
# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# PayPal
NEXT_PUBLIC_PAYPAL_CLIENT_ID=...

# Square
NEXT_PUBLIC_SQUARE_APPLICATION_ID=...
NEXT_PUBLIC_SQUARE_LOCATION_ID=...
```

---

## Production Checklist

Before going live:

- [ ] Switch all providers to production mode
- [ ] Update environment variables with production keys
- [ ] Verify webhook endpoints are configured
- [ ] Test all payment methods in production mode
- [ ] Set up proper error monitoring
- [ ] Configure SSL certificates
- [ ] Complete merchant verification for all providers
- [ ] Review and accept terms of service for each provider
- [ ] Set up proper logging and analytics

---

## Troubleshooting

### PayPal not showing
- Check that `NEXT_PUBLIC_PAYPAL_CLIENT_ID` is set in frontend
- Verify PayPal credentials are correct
- Check browser console for errors

### Square payment failing
- Verify Square credentials are correct
- Check that location ID is valid
- Ensure Square Web Payments SDK is loaded

### Apple Pay / Google Pay not appearing
- Verify Stripe is configured
- Check device/browser compatibility
- For production, ensure domain is verified
- Check that payment methods are enabled in Stripe dashboard

### Payment confirmation not working
- Check backend logs for errors
- Verify webhook endpoints are configured
- Ensure order IDs match between frontend and backend

