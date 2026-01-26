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
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    currency: 'USD',
    image: '',
    active: true
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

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
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result);
        setShowCropper(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedFile) => {
    setSelectedFile(croppedFile);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(croppedFile);
    setShowCropper(false);
    setImageToCrop(null);
  };

  const handleCropCancel = () => {
    setShowCropper(false);
    setImageToCrop(null);
    const fileInput = document.getElementById('image');
    if (fileInput) {
      fileInput.value = '';
    }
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
      
      if (selectedFile) {
        submitData.append('image', selectedFile);
      } else if (formData.image && !editingProduct) {
        submitData.append('image', formData.image);
      }

      await axios.put(`${API_URL}/products/${editingProduct._id}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setSuccess('Product updated successfully!');
      setFormData({ name: '', description: '', price: '', currency: 'USD', image: '', active: true });
      setSelectedFile(null);
      setImagePreview(null);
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
    setSelectedFile(null);
    setImagePreview(null);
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
    setSelectedFile(null);
    setImagePreview(null);
    setShowCropper(false);
    setImageToCrop(null);
    setError(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-neutral-400">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900">
      {/* Header */}
      <header className="bg-neutral-800 shadow-xl sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-primary">Admin Panel</h1>
            <p className="text-sm text-neutral-400">Product Management</p>
          </div>
          <Link href="/" className="inline-flex items-center px-6 py-2.5 bg-neutral-700 text-neutral-200 rounded-lg font-medium hover:bg-neutral-600 transition-colors">
            Back to Store
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {error && (
          <div className="mb-6 p-4 bg-red-900/30 border border-red-700 rounded-lg">
            <p className="text-red-400 font-medium">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 bg-green-900/30 border border-green-700 rounded-lg">
            <p className="text-green-400 font-medium">{success}</p>
          </div>
        )}

        <div className="mb-8">
          <Link href="/admin/addProduct" className="inline-block px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors shadow-md">
            + Add New Product
          </Link>
        </div>

        {editingProduct && (
          <div className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-700 mb-12">
            <h2 className="heading-md mb-8 text-white">Edit Product</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="name" className="label-text mb-2 block text-neutral-300">Product Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div>
                <label htmlFor="description" className="label-text mb-2 block text-neutral-300">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="4"
                  className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="price" className="label-text mb-2 block text-neutral-300">Price *</label>
                  <input
                    type="number"
                    id="price"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    required
                    className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>

                <div>
                  <label htmlFor="currency" className="label-text mb-2 block text-neutral-300">Currency</label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-white focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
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
                <label htmlFor="image" className="label-text mb-2 block text-neutral-300">Product Image</label>
                <input
                  type="file"
                  id="image"
                  name="image"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full px-4 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-neutral-300 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
                {imagePreview && (
                  <div className="mt-4">
                    <p className="text-sm text-neutral-400 mb-2">New preview:</p>
                    <img src={imagePreview} alt="Preview" className="max-w-xs max-h-64 object-contain rounded-lg border border-neutral-600" />
                  </div>
                )}
                {!imagePreview && formData.image && (
                  <div className="mt-4">
                    <p className="text-sm text-neutral-400 mb-2">Current image:</p>
                    <img src={formData.image} alt="Current" className="max-w-xs max-h-64 object-contain rounded-lg border border-neutral-600" />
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
                  className="w-4 h-4 rounded border-neutral-600 bg-neutral-700"
                />
                <label htmlFor="active" className="label-text text-neutral-300">Active (visible to customers)</label>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="submit" className="flex-1 py-2.5 px-4 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark transition-colors">
                  Update Product
                </button>
                <button type="button" onClick={handleCancel} className="flex-1 py-2.5 px-4 bg-neutral-700 text-neutral-200 rounded-lg font-medium hover:bg-neutral-600 transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div>
          <h2 className="heading-md mb-8 text-white">Products ({products.length})</h2>
          {products.length === 0 ? (
            <div className="bg-neutral-800 rounded-xl p-12 shadow-lg border border-neutral-700 text-center">
              <p className="text-neutral-300">No products found. Add your first product above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <div key={product._id} className="bg-neutral-800 rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-shadow border border-neutral-700">
                  <div className="w-full aspect-video bg-neutral-700 overflow-hidden flex items-center justify-center">
                    {product.image && (
                      <img src={product.image} alt={product.name} className="w-full h-full object-contain" />
                    )}
                    {!product.image && (
                      <svg className="w-12 h-12 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="heading-sm text-white mb-2">{product.name}</h3>
                    <p className="body-sm text-neutral-400 mb-4 line-clamp-2">{product.description || 'No description'}</p>
                    <p className="text-lg font-bold text-accent mb-4">{product.currency} ${product.price.toFixed(2)}</p>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full ${product.active ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                        {product.active ? 'Active' : 'Inactive'}
                      </span>
                      <a href={`/product/${product._id}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-light text-sm font-medium">
                        View
                      </a>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(product)} className="flex-1 py-2 px-3 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-dark transition-colors">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(product._id)} className="flex-1 py-2 px-3 bg-red-700 text-white rounded-lg text-sm font-medium hover:bg-red-800 transition-colors">
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
