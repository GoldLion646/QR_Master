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

// Initialize Stripe only if valid key is provided
const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripePromise = null;

if (stripeKey && stripeKey.startsWith('pk_') && stripeKey.length > 20) {
  try {
    stripePromise = loadStripe(stripeKey);
  } catch (error) {
    console.warn('Failed to initialize Stripe:', error);
    stripePromise = null;
  }
}

function CheckoutForm({ product, orderId, clientSecret }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) {
      setError('Payment system is not ready. Please wait a moment and try again.');
      return;
    }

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
      setError(err.message || 'An error occurred during payment processing');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-200 dark:border-neutral-700">
      <PaymentElement 
        options={{
          paymentMethodTypes: ['card'], // Only load card to avoid Google Pay/Apple Pay manifest errors when Stripe isn't configured
        }}
      />
      {error && (
        <div className="mt-6 p-4 bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg">
          <p className="text-red-700 dark:text-red-200 text-sm font-medium">{error}</p>
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full mt-6 py-3 px-6 bg-accent text-white font-semibold rounded-lg hover:bg-accent-dark disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors duration-200"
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
  const [brokenImages, setBrokenImages] = useState(new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  // Handle escape key and arrow keys for lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!lightboxOpen || !product) return;
      
      const images = product.images && product.images.length > 0 
        ? product.images 
        : (product.image ? [product.image] : []);
      
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setLightboxIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    
    if (lightboxOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [lightboxOpen, product]);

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
    // Check if Stripe is required but not configured
    if ((provider === 'stripe' || provider === 'applepay' || provider === 'googlepay') && !stripePromise) {
      setError('Stripe is not configured. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in your environment variables.');
      return;
    }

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
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-600 dark:text-neutral-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 flex items-center justify-center">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white dark:bg-neutral-800 rounded-xl p-12 shadow-lg border border-neutral-200 dark:border-neutral-700 text-center">
            <p className="text-neutral-700 dark:text-neutral-300 mb-6">{error || 'Product not found'}</p>
            <button onClick={() => router.push('/')} className="inline-block px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors">
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h1 className="text-4xl font-bold text-center mb-12 text-primary dark:text-neutral-100">Complete Your Purchase</h1>

        {error && (
          <div className="mb-6 max-w-2xl mx-auto p-4 bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-200 font-medium">{error}</p>
          </div>
        )}

        <div className="bg-white dark:bg-neutral-800 rounded-xl p-8 sm:p-10 shadow-lg border border-neutral-200 dark:border-neutral-700 mb-12 max-w-2xl mx-auto">
          <div className="flex items-start gap-6 sm:gap-8 mb-8">
            {(() => {
              const images = product.images && product.images.length > 0 
                ? product.images 
                : (product.image ? [product.image] : []);
              
              return images.length > 0 ? (
                <div 
                  className="flex-shrink-0 relative w-40 h-40 sm:w-48 sm:h-48 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-700 p-2 flex items-center justify-center overflow-hidden cursor-pointer hover:border-accent hover:shadow-lg transition-all group"
                  onClick={() => !brokenImages.has(0) && setLightboxOpen(true)}
                  title="Click to view full size"
                >
                  {brokenImages.has(0) ? (
                    <div className="text-center">
                      <svg className="w-12 h-12 text-neutral-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-xs text-neutral-500">Image unavailable</p>
                    </div>
                  ) : (
                    <>
                      <img 
                        src={images[0]} 
                        alt={product.name} 
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                        onError={() => setBrokenImages(prev => new Set(prev).add(0))}
                        draggable={false}
                      />
                      {/* Hover overlay with zoom icon */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                        <svg className="w-10 h-10 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                        </svg>
                      </div>
                      {/* Image count badge */}
                      {images.length > 1 && (
                        <div className="absolute bottom-3 right-3 bg-black/70 text-white text-xs font-medium px-2 py-1 rounded-full">
                          1 / {images.length}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : null;
            })()}
            <div className="flex-1 min-w-0">
              <h2 className="text-3xl sm:text-4xl font-bold text-primary dark:text-neutral-100 mb-4 leading-tight">{product.name}</h2>
              {product.description && (
                <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 mb-5 leading-relaxed">{product.description}</p>
              )}
              <div className="mt-6">
                <p className="text-sm sm:text-base font-medium text-neutral-500 dark:text-neutral-400 mb-1">Price</p>
                <p className="text-4xl sm:text-5xl font-bold text-accent">{product.currency} ${product.price.toFixed(2)}</p>
              </div>
            </div>
          </div>
          
          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-700">
            <label htmlFor="customerEmail" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
              Email Address (for receipt)
            </label>
            <input
              type="email"
              id="customerEmail"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-base"
            />
            <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">We'll send your receipt to this email address</p>
          </div>
        </div>

        {!paymentSession ? (
          <div>
            <h2 className="text-2xl font-semibold text-center mb-8 text-primary dark:text-neutral-100">Select Payment Method</h2>
            <PaymentButtons onSelect={handlePaymentProviderSelect} />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            {paymentProvider === 'stripe' && paymentSession.paymentData?.clientSecret ? (
              stripePromise ? (
                <Elements stripe={stripePromise} options={{ clientSecret: paymentSession.paymentData.clientSecret }}>
                  <CheckoutForm product={product} orderId={paymentSession.orderId} clientSecret={paymentSession.paymentData.clientSecret} />
                </Elements>
              ) : (
                <div className="bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg p-6">
                  <p className="text-red-700 dark:text-red-200">Stripe is not configured. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</p>
                </div>
              )
            ) : paymentProvider === 'paypal' && paymentSession.paymentData?.orderId ? (
              <div className="bg-white dark:bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-200 dark:border-neutral-700">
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
                <div className="bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg p-6">
                  <p className="text-red-700 dark:text-red-200">Stripe is required. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.</p>
                </div>
              )
            ) : null}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && product && (() => {
        const images = product.images && product.images.length > 0 
          ? product.images 
          : (product.image ? [product.image] : []);
        
        if (images.length === 0) return null;
        
        return (
          <div 
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
            onClick={() => setLightboxOpen(false)}
          >
            {/* Close button */}
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 text-white hover:text-neutral-300 transition-colors z-10"
              aria-label="Close"
            >
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Navigation arrows (if multiple images) */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-neutral-300 transition-colors bg-black/50 hover:bg-black/70 rounded-full p-3"
                  aria-label="Previous image"
                >
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev + 1) % images.length);
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-neutral-300 transition-colors bg-black/50 hover:bg-black/70 rounded-full p-3"
                  aria-label="Next image"
                >
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                
                {/* Image counter */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white text-base bg-black/60 px-5 py-2 rounded-full font-medium">
                  {lightboxIndex + 1} / {images.length}
                </div>
              </>
            )}

            {/* Main image - full screen */}
            <div 
              className="w-full h-full flex items-center justify-center p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={images[lightboxIndex]}
                alt={`${product.name} - Image ${lightboxIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                draggable={false}
              />
            </div>

            {/* Instructions */}
            <div className="absolute bottom-6 right-6 text-white/50 text-xs hidden sm:block">
              {images.length > 1 ? 'ESC to close • Arrow keys to navigate' : 'ESC to close'}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
