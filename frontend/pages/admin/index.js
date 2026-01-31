import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AdminPanel() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceFilter, setPriceFilter] = useState({ min: '', max: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(9);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    currency: 'USD',
    image: '',
    active: true
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [brokenImages, setBrokenImages] = useState(new Set());

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/products?admin=true`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setSelectedFiles(files);
      // Create previews for all files
      const previews = [];
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          previews.push(reader.result);
          if (previews.length === files.length) {
            setImagePreviews(previews);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeNewImage = (index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setImagePreviews(newPreviews);
  };

  const removeExistingImage = (index) => {
    const newImages = existingImages.filter((_, i) => i !== index);
    setExistingImages(newImages);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('price', formData.price);
      submitData.append('currency', formData.currency);
      submitData.append('active', formData.active);
      
      // Append all new selected images
      selectedFiles.forEach((file) => {
        submitData.append('images', file);
      });
      
      // Append existing images that user wants to keep
      // When new files exist, backend will add them to this list
      // When no new files exist, backend uses this as the complete list
      if (existingImages.length > 0) {
        // Send as JSON string so backend can differentiate from files
        existingImages.forEach((imageUrl) => {
          submitData.append('existingImages', imageUrl);
        });
      }

      await axios.put(`${API_URL}/products/${editingProduct._id}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setSuccess('Product updated successfully!');
      setFormData({ name: '', description: '', price: '', currency: 'USD', image: '', active: true });
      setSelectedFiles([]);
      setImagePreviews([]);
      setExistingImages([]);
      setEditingProduct(null);
      fetchProducts();
      setTimeout(() => setSuccess(null), 3000);
    } catch (error) {
      console.error('Error updating product:', error);
      setError(error.response?.data?.error || 'Failed to update product');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      currency: product.currency || 'USD',
      image: product.image || '',
      active: product.active !== false
    });
    // Set existing images (use images array if available, fallback to single image)
    const images = product.images && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);
    setExistingImages(images);
    setSelectedFiles([]);
    setImagePreviews([]);
    setBrokenImages(new Set()); // Reset broken images when editing a new product
    setError(null);
    setSuccess(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (productId) => {
    if (!confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/products/${productId}`);
      setSuccess('Product deleted successfully!');
      fetchProducts();
      setTimeout(() => setSuccess(null), 3000);
    } catch (error) {
      console.error('Error deleting product:', error);
      setError(error.response?.data?.error || 'Failed to delete product');
    }
  };

  const handleCancel = () => {
    setEditingProduct(null);
    setFormData({ name: '', description: '', price: '', currency: 'USD', image: '', active: true });
    setSelectedFiles([]);
    setImagePreviews([]);
    setExistingImages([]);
    setError(null);
  };

  // Filter and paginate products
  const getFilteredProducts = () => {
    let filtered = [...products];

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
          <p className="mt-4 text-neutral-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      {/* Header */}
      <header className="bg-white dark:bg-neutral-800 shadow-md sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-primary">Admin Panel</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Product Management</p>
          </div>
          <Link href="/" className="inline-flex items-center px-6 py-2.5 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-lg font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors">
            Back to Store
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-200 font-medium">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-950 border border-green-300 dark:border-green-800 rounded-lg">
            <p className="text-green-700 dark:text-green-200 font-medium">{success}</p>
          </div>
        )}

        <div className="mb-8 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <Link href="/admin/addProduct" className="inline-block px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors shadow-md">
            + Add New Product
          </Link>
          
          {/* Search and Filters */}
          <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full px-4 py-2 pl-10 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <svg className="absolute left-3 top-2.5 w-5 h-5 text-neutral-400 dark:text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Price Filter */}
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min Price"
                value={priceFilter.min}
                onChange={(e) => handlePriceFilterChange('min', e.target.value)}
                step="0.01"
                min="0"
                className="w-24 px-3 py-2 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              />
              <input
                type="number"
                placeholder="Max Price"
                value={priceFilter.max}
                onChange={(e) => handlePriceFilterChange('max', e.target.value)}
                step="0.01"
                min="0"
                className="w-24 px-3 py-2 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              />
            </div>

            {/* Clear Filters */}
            {(searchQuery || priceFilter.min || priceFilter.max) && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-lg font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors text-sm whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {editingProduct && (
          <div className="card-elevated p-8 mb-12 dark:bg-neutral-800 dark:border-neutral-700">
            <h2 className="heading-md mb-8">Edit Product</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="name" className="label-text mb-2 block dark:text-neutral-200">Product Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div>
                <label htmlFor="description" className="label-text mb-2 block dark:text-neutral-200">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="4"
                  className="w-full px-4 py-2 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="price" className="label-text mb-2 block dark:text-neutral-200">Price *</label>
                  <input
                    type="number"
                    id="price"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    required
                    className="w-full px-4 py-2 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 placeholder-neutral-500 dark:placeholder-neutral-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>

                <div>
                  <label htmlFor="currency" className="label-text mb-2 block dark:text-neutral-200">Currency</label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                    <option value="AUD">AUD</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="images" className="label-text mb-2 block dark:text-neutral-200">Product Images (Multiple)</label>
                <input
                  type="file"
                  id="images"
                  name="images"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 bg-neutral-50 dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-700 dark:text-neutral-300 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">You can select multiple images at once</p>
                
                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">Current images ({existingImages.length}):</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {existingImages.map((img, index) => (
                        <div key={index} className="relative group">
                           {brokenImages.has(index) ? (
                             <div className="w-full h-32 bg-neutral-100 dark:bg-neutral-700 rounded-lg border border-neutral-300 dark:border-neutral-600 flex items-center justify-center">
                               <div className="text-center">
                                 <svg className="w-8 h-8 text-neutral-400 dark:text-neutral-500 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                 </svg>
                                 <p className="text-xs text-neutral-500 dark:text-neutral-400">Image not found</p>
                               </div>
                             </div>
                           ) : (
                             <div 
                               className="w-full h-32 cursor-pointer"
                               onClick={(e) => {
                                 e.stopPropagation();
                                 // Only open if image URL is valid
                                 if (img && (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('/'))) {
                                   window.open(img, '_blank', 'noopener,noreferrer');
                                 }
                               }}
                               title="Click to view full size"
                             >
                               <img 
                                 src={img} 
                                 alt={`Current ${index + 1}`} 
                                 className="w-full h-32 object-cover rounded-lg border border-neutral-300 dark:border-neutral-600 pointer-events-none" 
                                 onError={() => setBrokenImages(prev => new Set(prev).add(index))}
                                 draggable="false"
                                 style={{ userSelect: 'none' }}
                               />
                             </div>
                           )}
                           <button
                             type="button"
                             onClick={(e) => {
                               e.stopPropagation();
                               removeExistingImage(index);
                             }}
                             className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
                           >
                             ×
                           </button>
                         </div>
                       ))}
                     </div>
                   </div>
                )}
                
                {/* New Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">New previews ({imagePreviews.length}):</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative group">
                          <img 
                            src={preview} 
                            alt={`Preview ${index + 1}`} 
                            className="w-full h-32 object-cover rounded-lg border border-neutral-300 dark:border-neutral-600" 
                          />
                          <button
                            type="button"
                            onClick={() => removeNewImage(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="active"
                  name="active"
                  checked={formData.active}
                  onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                  className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-700"
                />
                <label htmlFor="active" className="label-text dark:text-neutral-200">Active (visible to customers)</label>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="submit" className="flex-1 py-2.5 px-4 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark dark:hover:bg-accent-dark transition-colors">
                  Update Product
                </button>
                <button type="button" onClick={handleCancel} className="flex-1 py-2.5 px-4 bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-lg font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-8">
            <h2 className="heading-md dark:text-neutral-100">
              Products ({filteredProducts.length} {filteredProducts.length !== products.length ? `of ${products.length}` : ''})
            </h2>
            {/* Items per page selector */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-neutral-600 dark:text-neutral-400">Items per page:</label>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 bg-white dark:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm"
              >
                <option value={6}>6</option>
                <option value={9}>9</option>
                <option value={12}>12</option>
                <option value={18}>18</option>
                <option value={24}>24</option>
              </select>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="card-elevated p-12 text-center dark:bg-neutral-800 dark:border-neutral-700">
              <p className="text-neutral-700 dark:text-neutral-300">No products found. Add your first product above.</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="card-elevated p-12 text-center dark:bg-neutral-800 dark:border-neutral-700">
              <p className="text-neutral-700 dark:text-neutral-300">No products match your filters. Try adjusting your search or price range.</p>
              <button
                onClick={clearFilters}
                className="mt-4 px-4 py-2 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                <div key={product._id} className="card-product h-full flex flex-col dark:bg-neutral-800 dark:border-neutral-700">
                  {/* Image Container */}
                  <div className="w-full aspect-video bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-700 dark:to-neutral-800 overflow-hidden flex items-center justify-center group-hover:bg-gradient-to-br group-hover:from-primary/5 group-hover:to-accent/5 transition-colors duration-300">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`${product.image ? 'hidden' : ''} flex items-center justify-center`}>
                      <svg className="w-12 h-12 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="heading-sm mb-2 line-clamp-2 dark:text-neutral-100">{product.name}</h3>
                    <p className="body-sm text-neutral-600 dark:text-neutral-400 mb-4 line-clamp-2 flex-1">{product.description || 'No description'}</p>
                    
                    {/* Price */}
                    <p className="text-lg font-bold text-transparent bg-clip-text mb-4" style={{backgroundImage: 'var(--gradient-accent)'}}>
                      {product.currency} ${product.price.toFixed(2)}
                    </p>

                    {/* Status and Actions */}
                    <div className="flex items-center justify-between mb-4 pt-4 border-t border-neutral-100 dark:border-neutral-700">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full transition-colors duration-300 ${product.active ? 'bg-green-50 dark:bg-green-900 text-green-700 dark:text-green-200' : 'bg-red-50 dark:bg-red-900 text-red-700 dark:text-red-200'}`}>
                         {product.active ? 'Active' : 'Inactive'}
                       </span>
                       <a href={`/product/${product._id}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-dark dark:hover:text-accent-light text-sm font-medium transition-colors duration-300">
                         View
                       </a>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleEdit(product)} 
                        className="flex-1 py-2.5 px-3 bg-gradient-to-r from-accent to-accent-light text-white rounded-lg text-sm font-medium hover:shadow-lg hover:shadow-accent/30 transition-all duration-300 transform hover:scale-105 active:scale-95"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(product._id)} 
                        className="flex-1 py-2.5 px-3 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 hover:shadow-lg hover:shadow-red-600/30 transition-all duration-300 transform hover:scale-105 active:scale-95"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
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
                  Showing {startIndex + 1} to {Math.min(endIndex, filteredProducts.length)} of {filteredProducts.length} products
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
