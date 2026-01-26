import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { useRouter } from 'next/router';
import axios from 'axios';
import { useEffect, useState } from 'react';
import styles from '../styles/Payment.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function PayPalButton({ orderId, amount, currency, paypalOrderId, onSuccess, onError }) {
  const router = useRouter();
  const [paypalClientId, setPaypalClientId] = useState('');

  useEffect(() => {
    // Get PayPal client ID from backend or env
    const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || '';
    setPaypalClientId(clientId);
  }, []);

  const createOrder = async (data, actions) => {
    // Use the PayPal order ID from backend
    return paypalOrderId || orderId;
  };

  const onApprove = async (data, actions) => {
    try {
      // Capture the payment
      const response = await axios.post(`${API_URL}/payments/confirm`, {
        orderId: orderId,
        paymentId: data.orderID
      });

      if (response.data.success) {
        onSuccess(response.data);
        router.push(`/payment-success?orderId=${orderId}`);
      } else {
        onError(response.data.error || 'Payment failed');
      }
    } catch (error) {
      console.error('PayPal approval error:', error);
      onError(error.response?.data?.error || 'Payment processing failed');
    }
  };

  const onCancel = () => {
    console.log('PayPal payment cancelled');
    router.push(`/pay/${router.query.id}`);
  };

  if (!paypalClientId) {
    return (
      <div className={styles.error}>
        PayPal is not configured. Please set NEXT_PUBLIC_PAYPAL_CLIENT_ID in your environment variables.
      </div>
    );
  }

  return (
    <PayPalScriptProvider
      options={{
        clientId: paypalClientId,
        currency: currency.toUpperCase(),
      }}
    >
      <PayPalButtons
        createOrder={createOrder}
        onApprove={onApprove}
        onCancel={onCancel}
        onError={onError}
        style={{
          layout: 'vertical',
          color: 'blue',
          shape: 'rect',
          label: 'paypal'
        }}
      />
    </PayPalScriptProvider>
  );
}

