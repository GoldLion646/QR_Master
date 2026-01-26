import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function PaymentSuccess() {
  const router = useRouter();
  const { orderId } = router.query;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      const response = await axios.get(`${API_URL}/payments/order/${orderId}`);
      setOrder(response.data);
    } catch (error) {
      console.error('Error fetching order:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewReceipt = () => {
    if (orderId) {
      window.open(`${API_URL}/payments/receipt/${orderId}`, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center">
      <div className="max-w-md w-full px-4">
        <div className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-primary text-center">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-900/30 border border-green-700 rounded-full">
              <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Payment Successful!</h1>
          <p className="text-neutral-300 mb-6">
            Your payment has been processed successfully.
          </p>
          {orderId && (
            <p className="text-neutral-400 text-sm mb-6">
              Order ID: <span className="font-mono text-accent">{orderId}</span>
            </p>
          )}
          {order && order.customerEmail && (
            <p className="text-neutral-400 text-sm mb-4">
              Receipt sent to: <span className="text-accent">{order.customerEmail}</span>
            </p>
          )}
          <p className="text-neutral-400 mb-8">
            {order?.customerEmail 
              ? 'A digital receipt has been sent to your email address.'
              : 'Thank you for your purchase. You will receive a confirmation email shortly.'}
          </p>
          <div className="space-y-3">
            <button
              onClick={handleViewReceipt}
              className="w-full px-6 py-2.5 bg-neutral-700 text-white rounded-lg font-medium hover:bg-neutral-600 transition-colors"
            >
              View Digital Receipt
            </button>
            <Link 
              href="/" 
              className="inline-block w-full px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
