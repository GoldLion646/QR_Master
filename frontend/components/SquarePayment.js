import { useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import styles from '../styles/Payment.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function SquarePayment({ orderId, amount, currency, onSuccess, onError }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      // Load Square Web Payments SDK
      if (!window.Square) {
        const script = document.createElement('script');
        script.src = 'https://sandbox.web.squarecdn.com/v1/square.js';
        script.onload = () => initializeSquarePayment();
        document.body.appendChild(script);
      } else {
        initializeSquarePayment();
      }
    } catch (err) {
      setError('Failed to load Square payment SDK');
      setLoading(false);
    }
  };

  const initializeSquarePayment = async () => {
    try {
      const payments = window.Square.payments(
        process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID || '',
        process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || ''
      );

      const card = await payments.card();
      await card.attach('#square-card-container');

      const paymentRequest = payments.paymentRequest({
        countryCode: 'US',
        currencyCode: currency.toUpperCase(),
        total: {
          amount: Math.round(amount * 100).toString(),
          label: 'Total'
        }
      });

      const paymentResult = await card.tokenize();
      
      if (paymentResult.status === 'OK') {
        // Send token to backend
        const response = await axios.post(`${API_URL}/payments/confirm`, {
          orderId: orderId,
          sourceId: paymentResult.token
        });

        if (response.data.success) {
          onSuccess(response.data);
          router.push(`/payment-success?orderId=${orderId}`);
        } else {
          setError(response.data.error || 'Payment failed');
        }
      } else {
        setError('Failed to process card');
      }
    } catch (err) {
      console.error('Square payment error:', err);
      setError(err.message || 'Payment processing failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.paymentForm}>
      <div id="square-card-container"></div>
      {error && <div className={styles.error}>{error}</div>}
      <button
        onClick={handlePayment}
        disabled={loading}
        className={styles.submitButton}
      >
        {loading ? 'Processing...' : `Pay ${currency} ${amount.toFixed(2)}`}
      </button>
    </div>
  );
}

