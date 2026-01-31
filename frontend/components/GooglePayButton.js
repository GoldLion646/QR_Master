import { useState } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { useRouter } from 'next/router';
import axios from 'axios';
import styles from '../styles/Payment.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function GooglePayButton({ product, orderId, clientSecret, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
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

      // Confirm payment with Google Pay
      const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          payment_method_data: {
            type: 'card'
          },
          return_url: `${window.location.origin}/payment-success?orderId=${orderId}`,
        },
      });

      if (confirmError) {
        setError(confirmError.message);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Confirm with backend
        await axios.post(`${API_URL}/payments/confirm`, {
          orderId,
          paymentIntentId: paymentIntent.id
        });
        onSuccess({ orderId, status: 'succeeded' });
        router.push(`/payment-success?orderId=${orderId}`);
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!stripe) {
    return (
      <div className="bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg p-6">
        <p className="text-red-700 dark:text-red-200">Stripe is not available. Please configure Stripe to use Google Pay.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.paymentForm}>
      <PaymentElement 
        options={{
          paymentMethodTypes: ['card', 'google_pay'],
          layout: 'tabs'
        }}
        onReady={() => {
          // Payment element is ready
        }}
      />
      {error && <div className={styles.error}>{error}</div>}
      <button
        type="submit"
        disabled={!stripe || loading}
        className={styles.submitButton}
      >
        {loading ? 'Processing...' : `Pay with Google Pay - ${product.currency} ${product.price.toFixed(2)}`}
      </button>
    </form>
  );
}

