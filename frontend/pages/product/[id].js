import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function ProductImageGallery({ product }) {
  const images = product.images && product.images.length > 0 
    ? product.images 
    : (product.image ? [product.image] : []);
  const [selectedImage, setSelectedImage] = useState(0);

  if (images.length === 0) {
    return (
      <div className="w-full max-w-md bg-white dark:bg-neutral-800 rounded-xl overflow-hidden shadow-lg border border-neutral-200 dark:border-neutral-700">
        <div className="aspect-square bg-gradient-to-br from-neutral-100 dark:from-neutral-700 to-neutral-200 dark:to-neutral-800 flex items-center justify-center">
          <svg className="w-24 h-24 text-neutral-400 dark:text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      {/* Main Image */}
      <div className="bg-white dark:bg-neutral-800 rounded-xl overflow-hidden shadow-lg border border-neutral-200 dark:border-neutral-700 mb-4">
        <div className="aspect-square bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center overflow-hidden">
          <img 
            src={images[selectedImage]} 
            alt={`${product.name} - Image ${selectedImage + 1}`}
            className="w-full h-full object-contain"
          />
        </div>
      </div>
      
      {/* Thumbnail Gallery */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((img, index) => (
            <button
              key={index}
              onClick={() => setSelectedImage(index)}
              className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                selectedImage === index 
                  ? 'border-accent ring-2 ring-accent/20' 
                  : 'border-neutral-200 dark:border-neutral-600 hover:border-neutral-300 dark:hover:border-neutral-500'
              }`}
            >
              <img 
                src={img} 
                alt={`Thumbnail ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductPage() {
  const router = useRouter();
  const { id } = router.query;
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
      console.error('Error fetching product:', error);
      if (error.response?.status === 404) {
        setError('Product not found');
      } else if (error.response?.status === 400) {
        setError('Invalid product ID');
      } else {
        setError('Cannot connect to server. Please make sure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-600 dark:text-neutral-400">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Link href="/" className="inline-flex items-center text-primary hover:text-accent-dark dark:hover:text-accent-light mb-8">
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </Link>
          <div className="bg-white dark:bg-neutral-800 rounded-xl p-12 shadow-lg border border-neutral-200 dark:border-neutral-700 text-center">
            <p className="text-neutral-700 dark:text-neutral-300 mb-6">{error || 'Product not found'}</p>
            <Link href="/" className="inline-block px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const qrData = `${typeof window !== 'undefined' ? window.location.origin : ''}/pay/${id}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      {/* Header */}
      <header className="bg-white dark:bg-neutral-800 shadow-md sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/" className="inline-flex items-center text-primary hover:text-accent-dark font-medium">
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Products
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Product Images */}
          <div className="flex flex-col items-center lg:items-start">
            <ProductImageGallery product={product} />
          </div>

          {/* Product Details */}
          <div className="flex flex-col">
            <h1 className="heading-lg mb-4 dark:text-neutral-100">{product.name}</h1>
            
            <p className="body-lg text-neutral-600 dark:text-neutral-400 mb-8 pb-8 border-b border-neutral-300 dark:border-neutral-700">
              {product.description || 'High-quality product'}
            </p>

            {/* Price */}
            <div className="mb-12">
              <p className="label-text mb-2 text-neutral-600 dark:text-neutral-400">Price</p>
              <p className="text-4xl font-bold text-accent">
                {product.currency} ${product.price.toFixed(2)}
              </p>
            </div>

            {/* QR Code Section */}
            <div className="bg-white dark:bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-200 dark:border-neutral-700 mb-8">
              <h3 className="heading-sm mb-6 text-center dark:text-neutral-100">Scan to Purchase</h3>
              <div className="flex justify-center mb-6 p-6 bg-neutral-100 dark:bg-neutral-700 rounded-lg">
                <QRCodeSVG 
                  value={qrData} 
                  size={256}
                  level="H"
                  includeMargin={true}
                  className="w-64 h-64"
                />
              </div>
              <p className="text-center body-sm text-neutral-600 dark:text-neutral-400">
                Scan this QR code with your phone to proceed to checkout instantly
              </p>
            </div>

            {/* Action Button */}
            <Link 
              href={`/pay/${id}`}
              className="w-full py-3 px-6 bg-accent text-white font-semibold rounded-lg hover:bg-accent-dark transition-colors duration-200 shadow-md hover:shadow-lg text-center"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-primary dark:bg-neutral-800 text-white mt-16 border-t-4 border-accent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="border-t border-blue-400 dark:border-neutral-700 pt-8">
            <p className="text-blue-100 dark:text-neutral-400 text-sm text-center">
              &copy; 2024 QR Master. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
