import styles from '../styles/PaymentButtons.module.css';

export default function PaymentButtons({ onSelect }) {
  const paymentProviders = [
    { id: 'stripe', name: 'Stripe', icon: '💳' },
    { id: 'paypal', name: 'PayPal', icon: '🔵' },
    { id: 'square', name: 'Square', icon: '⬜' },
    { id: 'applepay', name: 'Apple Pay', icon: '🍎' },
    { id: 'googlepay', name: 'Google Pay', icon: '📱' },
  ];

  return (
    <div className={styles.container}>
      {paymentProviders.map((provider) => (
        <button
          key={provider.id}
          onClick={() => onSelect(provider.id)}
          className={styles.paymentButton}
        >
          <span className={styles.icon}>{provider.icon}</span>
          <span className={styles.name}>{provider.name}</span>
        </button>
      ))}
    </div>
  );
}

