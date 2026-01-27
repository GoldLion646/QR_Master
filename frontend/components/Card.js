/**
 * Enhanced Card Component
 * Provides flexible, reusable card styling with various variants
 */

export default function Card({ 
  children, 
  variant = 'default',
  className = '',
  ...props 
}) {
  const variants = {
    default: 'card',
    elevated: 'card-elevated',
    compact: 'card-compact',
    product: 'card-product',
  };

  const baseClass = variants[variant] || variants.default;

  return (
    <div 
      className={`${baseClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
