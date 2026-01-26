import { useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AddProduct() {
  const router = useRouter();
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
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('price', formData.price);
      submitData.append('currency', formData.currency);
      submitData.append('active', formData.active);
      
      if (selectedFile) {
        submitData.append('image', selectedFile);
      }

      await axios.post(`${API_URL}/products`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setSuccess('Product created successfully!');
      setFormData({ name: '', description: '', price: '', currency: 'USD', image: '', active: true });
      setSelectedFile(null);
      setImagePreview(null);
      // Reset file input
      const fileInput = document.getElementById('image');
      if (fileInput) {
        fileInput.value = '';
      }
      
      setTimeout(() => {
        router.push('/admin');
      }, 2000);
    } catch (error) {
      console.error('Error creating product:', error);
      setError(error.response?.data?.error || 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900">
      {/* Header */}
      <header className="bg-neutral-800 shadow-xl sticky top-0 z-50 border-b-2 border-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-primary">Add New Product</h1>
            <p className="text-sm text-neutral-400">Create a new product</p>
          </div>
          <Link href="/admin" className="inline-flex items-center px-6 py-2.5 bg-neutral-700 text-neutral-200 rounded-lg font-medium hover:bg-neutral-600 transition-colors">
            Back to Admin
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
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

        <div className="bg-neutral-800 rounded-xl p-8 shadow-lg border border-neutral-700">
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
                  <p className="text-sm text-neutral-400 mb-2">Preview:</p>
                  <img src={imagePreview} alt="Preview" className="max-w-xs max-h-64 object-contain rounded-lg border border-neutral-600" />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                name="active"
                checked={formData.active}
                onChange={handleInputChange}
                className="w-4 h-4 rounded border-neutral-600 bg-neutral-700"
              />
              <label htmlFor="active" className="label-text text-neutral-300">Active (visible to customers)</label>
            </div>

            <div className="flex gap-4 pt-4">
              <button type="submit" disabled={loading} className="flex-1 py-2.5 px-4 bg-accent text-white rounded-lg font-medium hover:bg-accent-dark disabled:bg-neutral-600 transition-colors">
                {loading ? 'Creating...' : 'Create Product'}
              </button>
              <Link href="/admin" className="flex-1">
                <button type="button" className="w-full py-2.5 px-4 bg-neutral-700 text-neutral-200 rounded-lg font-medium hover:bg-neutral-600 transition-colors">
                  Cancel
                </button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
