import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-400">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900">
      {/* Navigation Header */}
      <header className="bg-neutral-800 shadow-xl sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div>
            <h1 className="text-2xl font-bold text-primary">QR Master</h1>
            <p className="text-sm text-neutral-400">Fast, secure payment solutions</p>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="heading-xl mb-4 text-white">Welcome to QR Master</h2>
          <p className="body-lg max-w-2xl mx-auto text-neutral-300">
            Scan QR codes to instantly access products and make fast, secure payments. 
            No signup required, just scan and pay.
          </p>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-16">
            <div className="bg-neutral-800 rounded-xl p-12 shadow-lg border border-primary">
              <p className="text-neutral-300 mb-4">No products available yet.</p>
              <p className="text-neutral-400 text-sm">Add products via the admin panel to get started.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Link key={product._id} href={`/product/${product._id}`}>
                <div className="group bg-neutral-800 rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer border border-neutral-700 hover:border-accent">
                  {/* Product Image */}
                  <div className="relative aspect-video bg-neutral-700 overflow-hidden flex items-center justify-center">
                    {product.image && (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    {!product.image && (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-700 to-neutral-600">
                        <svg className="w-16 h-16 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-6">
                    <h3 className="heading-sm mb-2 text-white group-hover:text-accent transition-colors">
                      {product.name}
                    </h3>
                    <p className="body-sm text-neutral-400 line-clamp-2 mb-4">
                      {product.description || 'High-quality product'}
                    </p>
                    
                    {/* Price */}
                    <div className="flex items-end justify-between">
                      <span className="text-2xl font-bold text-accent">
                        {product.currency} ${product.price.toFixed(2)}
                      </span>
                      <div className="inline-flex items-center text-accent text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        View <svg className="ml-1 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-neutral-900 text-white mt-16 border-t border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="heading-sm text-white mb-4">QR Master</h3>
              <p className="text-neutral-400 body-sm">
                Fast, secure, and simple payment solutions using QR codes.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><a href="/" className="text-neutral-400 hover:text-accent transition-colors">Home</a></li>
                <li><a href="/admin" className="text-neutral-400 hover:text-accent transition-colors">Admin</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Support</h4>
              <p className="text-neutral-400 body-sm">
                For questions or support, please contact our team.
              </p>
            </div>
          </div>
          <div className="border-t border-neutral-700 pt-8">
            <p className="text-neutral-400 text-sm text-center">
              &copy; 2024 QR Master. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
