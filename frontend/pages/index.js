import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceFilter, setPriceFilter] = useState({ min: '', max: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9);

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

  // Filter and paginate products
  const getFilteredProducts = () => {
    // Only show active products
    let filtered = products.filter(product => product.active !== false);

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(query) ||
        (product.description && product.description.toLowerCase().includes(query))
      );
    }

    // Apply price filter
    if (priceFilter.min !== '') {
      const minPrice = parseFloat(priceFilter.min);
      if (!isNaN(minPrice)) {
        filtered = filtered.filter(product => product.price >= minPrice);
      }
    }
    if (priceFilter.max !== '') {
      const maxPrice = parseFloat(priceFilter.max);
      if (!isNaN(maxPrice)) {
        filtered = filtered.filter(product => product.price <= maxPrice);
      }
    }

    return filtered;
  };

  const filteredProducts = getFilteredProducts();
  
  // Calculate pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, priceFilter.min, priceFilter.max]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handlePriceFilterChange = (field, value) => {
    setPriceFilter(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setPriceFilter({ min: '', max: '' });
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      {/* Navigation Header */}
      <header className="bg-white dark:bg-neutral-800 shadow-md sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div>
            <h1 className="text-2xl font-bold text-primary">QR Master</h1>
            <p className="text-sm text-neutral-500">Fast, secure payment solutions</p>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="heading-xl mb-4">Welcome to QR Master</h2>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 card-elevated p-6 dark:bg-neutral-800 dark:border-neutral-700">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 w-full lg:w-80">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full px-4 py-2.5 pl-10 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <svg className="absolute left-3 top-3 w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Price Filter */}
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min Price"
                value={priceFilter.min}
                onChange={(e) => handlePriceFilterChange('min', e.target.value)}
                step="0.01"
                min="0"
                className="w-28 px-3 py-2.5 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              />
              <span className="text-neutral-500 dark:text-neutral-400">-</span>
              <input
                type="number"
                placeholder="Max Price"
                value={priceFilter.max}
                onChange={(e) => handlePriceFilterChange('max', e.target.value)}
                step="0.01"
                min="0"
                className="w-28 px-3 py-2.5 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              />
            </div>

            {/* Items per page */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-neutral-600 dark:text-neutral-400 whitespace-nowrap">rows:</label>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-3 py-2.5 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              >
                <option value={6}>6</option>
                <option value={9}>9</option>
                <option value={12}>12</option>
                <option value={18}>18</option>
                <option value={24}>24</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(searchQuery || priceFilter.min || priceFilter.max) && (
              <button
                onClick={clearFilters}
                className="px-4 py-2.5 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-lg font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors text-sm whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16">
            <div className="card-elevated p-12 dark:bg-neutral-800 dark:border-neutral-700">
              {products.length === 0 ? (
                <>
                  <p className="text-neutral-700 mb-4">No products available yet.</p>
                  <p className="text-neutral-500 text-sm">Add products via the admin panel to get started.</p>
                </>
              ) : (
                <>
                  <p className="text-neutral-700 mb-4">No products match your filters.</p>
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors"
                  >
                    Clear Filters
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedProducts.map((product) => (
              <Link key={product._id} href={`/product/${product._id}`}>
                <div className="group card-product cursor-pointer h-full flex flex-col dark:bg-neutral-800 dark:border-neutral-700">
                  {/* Product Image Container */}
                  <div className="relative aspect-video bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-700 dark:to-neutral-800 overflow-hidden flex items-center justify-center">
                    {(() => {
                      const imageUrl = (product.images && product.images.length > 0) 
                        ? product.images[0] 
                        : product.image;
                      return imageUrl ? (
                        <img 
                          src={imageUrl} 
                          alt={product.name} 
                          className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200">
                          <svg className="w-16 h-16 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Product Info */}
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="heading-sm mb-2 group-hover:text-accent transition-colors duration-300 line-clamp-2 dark:text-neutral-100">
                      {product.name}
                    </h3>
                    <p className="body-sm text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-4 flex-1">
                      {product.description || 'High-quality product'}
                    </p>
                    
                    {/* Price and Action */}
                    <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-700">
                      <span className="text-xl font-bold text-transparent bg-clip-text" style={{backgroundImage: 'var(--gradient-accent)'}}>
                        {product.currency} ${product.price.toFixed(2)}
                      </span>
                      <div className="inline-flex items-center text-accent text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        View <svg className="ml-1 w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-700 dark:text-neutral-200 font-medium hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                
                <div className="flex gap-1">
                   {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                     // Show first page, last page, current page, and pages around current
                     if (
                       page === 1 ||
                       page === totalPages ||
                       (page >= currentPage - 1 && page <= currentPage + 1)
                     ) {
                       return (
                         <button
                           key={page}
                           onClick={() => setCurrentPage(page)}
                           className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                             currentPage === page
                               ? 'bg-accent text-white'
                               : 'bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700'
                           }`}
                         >
                           {page}
                         </button>
                       );
                     } else if (
                       page === currentPage - 2 ||
                       page === currentPage + 2
                     ) {
                       return <span key={page} className="px-2 text-neutral-400 dark:text-neutral-600">...</span>;
                     }
                     return null;
                   })}
                 </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-700 dark:text-neutral-200 font-medium hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}

            {/* Pagination Info */}
            {totalPages > 1 && (
              <div className="mt-4 text-center text-sm text-neutral-600 dark:text-neutral-400">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredProducts.length)} of {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-primary dark:bg-neutral-800 text-white mt-16 border-t-4 border-accent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-xl font-bold text-white mb-4">QR Master</h3>
              <p className="text-blue-100 dark:text-neutral-400 body-sm">
                Fast, secure, and simple payment solutions using QR codes.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><a href="/" className="text-blue-100 dark:text-neutral-400 hover:text-accent transition-colors">Home</a></li>
                <li><a href="/admin" className="text-blue-100 dark:text-neutral-400 hover:text-accent transition-colors">Admin</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Support</h4>
              <p className="text-blue-100 dark:text-neutral-400 body-sm">
                For questions or support, please contact our team.
              </p>
            </div>
          </div>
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
