import styles from '../styles/PaymentButtons.module.css';

export default function PaymentButtons({ onSelect }) {
  const paymentProviders = [
    { 
      id: 'stripe', 
      name: 'Stripe',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="2" y="6" width="20" height="12" rx="1.5" fill="#635BFF"/>
          <rect x="4" y="9" width="16" height="1.5" rx="0.75" fill="white"/>
          <rect x="4" y="12" width="12" height="1.5" rx="0.75" fill="white" opacity="0.8"/>
        </svg>
      ),
      color: '#635BFF',
      gradient: 'linear-gradient(135deg, #635BFF 0%, #8B7FFF 100%)'
    },
    { 
      id: 'paypal', 
      name: 'PayPal',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="#0070BA"/>
          <path d="M9.5 8.5C9.5 8.224 9.724 8 10 8H13.5C14.881 8 16 9.119 16 10.5C16 11.881 14.881 13 13.5 13H11.5C11.224 13 11 12.776 11 12.5V9.5C11 9.224 11.224 9 11.5 9H12.5C12.776 9 13 9.224 13 9.5C13 9.776 12.776 10 12.5 10H11.5V11.5H13.5C14.328 11.5 15 10.828 15 10C15 9.172 14.328 8.5 13.5 8.5H10C9.724 8.5 9.5 8.724 9.5 9V8.5Z" fill="white"/>
        </svg>
      ),
      color: '#0070BA',
      gradient: 'linear-gradient(135deg, #0070BA 0%, #009CDE 100%)'
    },
    { 
      id: 'square', 
      name: 'Square',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="16" height="16" rx="3" fill="#006AFF"/>
          <path d="M9 12L11.5 14.5L15 11" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      color: '#006AFF',
      gradient: 'linear-gradient(135deg, #006AFF 0%, #0080FF 100%)'
    },
    { 
      id: 'applepay', 
      name: 'Apple Pay',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" fill="#000000"/>
        </svg>
      ),
      color: '#000000',
      gradient: 'linear-gradient(135deg, #000000 0%, #333333 100%)'
    },
    { 
      id: 'googlepay', 
      name: 'Google Pay',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="2" y="6" width="20" height="12" rx="2.5" fill="#4285F4"/>
          <path d="M8 9.5C8 9.224 8.224 9 8.5 9H10.5C11.328 9 12 9.672 12 10.5V13.5C12 14.328 11.328 15 10.5 15H8.5C8.224 15 8 14.776 8 14.5V9.5Z" fill="#EA4335"/>
          <path d="M12 9.5C12 9.224 12.224 9 12.5 9H14.5C15.328 9 16 9.672 16 10.5V13.5C16 14.328 15.328 15 14.5 15H12.5C12.224 15 12 14.776 12 14.5V9.5Z" fill="#34A853"/>
          <path d="M10 12H14" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      ),
      color: '#4285F4',
      gradient: 'linear-gradient(135deg, #4285F4 0%, #5A9DFF 100%)'
    },
  ];

  return (
    <div className={styles.container}>
      {paymentProviders.map((provider) => (
        <button
          key={provider.id}
          onClick={() => onSelect(provider.id)}
          className={styles.paymentButton}
          style={{ 
            '--brand-color': provider.color,
            '--brand-gradient': provider.gradient
          }}
        >
          <div className={styles.iconWrapper}>
            {provider.icon}
          </div>
          <span className={styles.name}>{provider.name}</span>
        </button>
      ))}
    </div>
  );
}

