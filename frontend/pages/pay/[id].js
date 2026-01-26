import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import PaymentButtons from '../../components/PaymentButtons';
import PayPalButton from '../../components/PayPalButton';
import SquarePayment from '../../components/SquarePayment';
import ApplePayButton from '../../components/ApplePayButton';
import GooglePayButton from '../../components/GooglePayButton';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripeKey && stripeKey.startsWith('pk_') ? loadStripe(stripeKey) : null;

function CheckoutForm({ product, orderId, clientSecret }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setError(submitError.message);
        setLoading(false);
        return;
      }

      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success?orderId=${orderId}`,
        },
      });

      if (confirmError) {
        setError(confirmError.message);
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-700">
      <PaymentElement />
      {error && (
        <div className="mt-6 p-4 bg-red-900/30 border border-red-700 rounded-lg">
          <p className="text-red-400 text-sm font-medium">{error}</p>
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full mt-6 py-3 px-6 bg-accent text-white font-semibold rounded-lg hover:bg-accent-dark disabled:bg-neutral-600 disabled:cursor-not-allowed transition-colors duration-200"
      >
        {loading ? 'Processing...' : `Pay ${product.currency} $${product.price.toFixed(2)}`}
      </button>
    </form>
  );
}

export default function PaymentPage() {
  const router = useRouter();
  const { id } = router.query;
  const [product, setProduct] = useState(null);
  const [paymentProvider, setPaymentProvider] = useState('stripe');
  const [paymentSession, setPaymentSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [customerEmail, setCustomerEmail] = useState('');

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await axios.get(`${API_URL}/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      setError('Product not found');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentProviderSelect = async (provider) => {
    setPaymentProvider(provider);
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(`${API_URL}/payments/create-session`, {
        productId: id,
        paymentProvider: provider,
        customerEmail: customerEmail || undefined,
      });
      setPaymentSession(response.data);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to create payment session');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !paymentSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-neutral-800 rounded-xl p-12 shadow-lg border border-primary text-center">
            <p className="text-neutral-300 mb-6">{error || 'Product not found'}</p>
            <button onClick={() => router.push('/')} className="inline-block px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors">
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h1 className="text-4xl font-bold text-center mb-12 text-white">Complete Your Purchase</h1>

        <div className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-700 mb-12">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-white">{product.name}</h2>
            {product.image && <img src={product.image} alt={product.name} className="w-20 h-20 object-contain rounded-lg" />}
          </div>
          <p className="text-3xl font-bold text-accent mb-6">{product.currency} ${product.price.toFixed(2)}</p>
          
          <div>
            <label htmlFor="customerEmail" className="block text-sm font-medium text-neutral-300 mb-2">
              Email Address (for receipt)
            </label>
            <input
              type="email"
              id="customerEmail"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <p className="mt-2 text-xs text-neutral-400">We'll send your receipt to this email address</p>
          </div>
        </div>

        {!paymentSession ? (
          <div>
            <h2 className="text-2xl font-semibold text-center mb-8 text-white">Select Payment Method</h2>
            <PaymentButtons onSelect={handlePaymentProviderSelect} />
          </div>
        ) : (
          <div>
            {paymentProvider === 'stripe' && paymentSession.paymentData?.clientSecret ? (
              stripePromise ? (
                <Elements stripe={stripePromise} options={{ clientSecret: paymentSession.paymentData.clientSecret }}>
                  <CheckoutForm product={product} orderId={paymentSession.orderId} clientSecret={paymentSession.paymentData.clientSecret} />
                </Elements>
              ) : (
                <div className="bg-red-900/30 border border-red-700 rounded-lg p-6">
                  <p className="text-red-400">Stripe is not configured. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</p>
                </div>
              )
            ) : paymentProvider === 'paypal' && paymentSession.paymentData?.orderId ? (
              <div className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-700">
                <PayPalButton orderId={paymentSession.orderId} amount={paymentSession.amount} currency={paymentSession.currency} paypalOrderId={paymentSession.paymentData.orderId} onSuccess={(data) => console.log('PayPal success:', data)} onError={(err) => setError(err)} />
              </div>
            ) : paymentProvider === 'square' && paymentSession.paymentData ? (
              <SquarePayment orderId={paymentSession.orderId} amount={paymentSession.amount} currency={paymentSession.currency} onSuccess={(data) => console.log('Square success:', data)} onError={(err) => setError(err)} />
            ) : (paymentProvider === 'applepay' || paymentProvider === 'googlepay') && paymentSession.paymentData?.clientSecret ? (
              stripePromise ? (
                <Elements stripe={stripePromise} options={{ clientSecret: paymentSession.paymentData.clientSecret }}>
                  {paymentProvider === 'applepay' ? (
                    <ApplePayButton product={product} orderId={paymentSession.orderId} clientSecret={paymentSession.paymentData.clientSecret} onSuccess={(data) => console.log('Apple Pay success:', data)} onError={(err) => setError(err)} />
                  ) : (
                    <GooglePayButton product={product} orderId={paymentSession.orderId} clientSecret={paymentSession.paymentData.clientSecret} onSuccess={(data) => console.log('Google Pay success:', data)} onError={(err) => setError(err)} />
                  )}
                </Elements>
              ) : (
                <div className="bg-red-900/30 border border-red-700 rounded-lg p-6">
                  <p className="text-red-400">Stripe is required. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</p>
                </div>
              )
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
