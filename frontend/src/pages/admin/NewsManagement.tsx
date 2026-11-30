import React, { useState, useEffect, useRef } from 'react';
import { 
  Newspaper, 
  Plus, 
  Search, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  Calendar, 
  X,
  UploadCloud,
  Link2,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { newsApi, uploadApi, type NewsItem } from '../../services/api';
import { 
  getStoredNews, 
  saveStoredNews, 
  addStoredNews, 
  updateStoredNews, 
  deleteStoredNews, 
  DUMMY_SOLAR_NEWS_IMAGES, 
  getNewsImage, 
  NEWS_UPDATED_EVENT 
} from '../../data/newsStorage';

const PRESET_IMAGES = [
  { label: 'Rooftop Solar', url: DUMMY_SOLAR_NEWS_IMAGES[0] },
  { label: 'Bifacial Solar', url: DUMMY_SOLAR_NEWS_IMAGES[1] },
  { label: 'Rooftop Engineers', url: DUMMY_SOLAR_NEWS_IMAGES[2] },
  { label: 'Solar Farm / Park', url: DUMMY_SOLAR_NEWS_IMAGES[3] },
  { label: 'Installation Tech', url: DUMMY_SOLAR_NEWS_IMAGES[4] },
  { label: 'Energy Savings / ROI', url: DUMMY_SOLAR_NEWS_IMAGES[5] },
  { label: 'Inverter & Battery', url: DUMMY_SOLAR_NEWS_IMAGES[6] },
  { label: 'Govt Subsidy / Docs', url: DUMMY_SOLAR_NEWS_IMAGES[7] },
];

/**
 * Compresses an image in the browser to reduce size down to ~50-80KB
 */
const compressImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDimension = 1200;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

const NewsManagement: React.FC = () => {
  const [posts, setPosts] = useState<NewsItem[]>(() => getStoredNews());
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<NewsItem | null>(null);
  const [imageMode, setImageMode] = useState<'upload' | 'preset' | 'url'>('upload');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: '',
    brief: '',
    image_url: PRESET_IMAGES[0].url,
    category: 'Govt Subsidy',
    link: '',
    is_active: true,
  });
  const [isSaving, setIsSaving] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      // First load local storage
      const local = getStoredNews();
      setPosts(local);

      // Try fetching fresh data from backend
      const res = await newsApi.getAll(true);
      if (res.success && res.data && res.data.length > 0) {
        saveStoredNews(res.data);
        setPosts(res.data);
      }
    } catch (err: any) {
      console.warn('News fetch note:', err.message);
      setPosts(getStoredNews());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();

    const handleNewsUpdate = () => {
      setPosts(getStoredNews());
    };

    window.addEventListener(NEWS_UPDATED_EVENT, handleNewsUpdate);
    window.addEventListener('storage', handleNewsUpdate);

    return () => {
      window.removeEventListener(NEWS_UPDATED_EVENT, handleNewsUpdate);
      window.removeEventListener('storage', handleNewsUpdate);
    };
  }, []);

  const handleOpenAddModal = () => {
    setEditingPost(null);
    setImageMode('upload');
    setUploadStatus(null);
    setFormData({
      title: '',
      brief: '',
      image_url: PRESET_IMAGES[0].url,
      category: 'Govt Subsidy',
      link: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: NewsItem) => {
    setEditingPost(item);
    setImageMode('upload');
    setUploadStatus(null);
    setFormData({
      title: item.title,
      brief: item.brief,
      image_url: item.image_url || PRESET_IMAGES[0].url,
      category: item.category || 'Solar News',
      link: item.link || '',
      is_active: Boolean(item.is_active),
    });
    setIsModalOpen(true);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, WEBP, etc.)');
      return;
    }

    setUploadingImage(true);
    setUploadStatus('Optimizing image...');
    try {
      const compressed = await compressImageFile(file);
      const cleanCompressed = getNewsImage(compressed);
      // Immediately set preview & local data URL
      setFormData(prev => ({ ...prev, image_url: cleanCompressed }));
      setUploadStatus('Image optimized. Uploading to server...');

      // Attempt to save to backend /uploads
      try {
        const res = await uploadApi.uploadImage(cleanCompressed);
        if (res.success && res.url) {
          setFormData(prev => ({ ...prev, image_url: res.url }));
          setUploadStatus('✓ Uploaded to server file directory');
        } else {
          setUploadStatus('✓ Image ready (saved locally in DB)');
        }
      } catch {
        // Fallback to compressed base64
        setUploadStatus('✓ Image ready (saved locally in DB)');
      }
    } catch (err: any) {
      console.error('File process error:', err);
      alert('Failed to process image: ' + err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.brief.trim()) return;

    setIsSaving(true);
    const sanitizedImageUrl = getNewsImage(formData.image_url.trim());

    try {
      if (editingPost) {
        // Update local storage first (instant responsiveness)
        const updated = updateStoredNews(editingPost.id, {
          title: formData.title.trim(),
          brief: formData.brief.trim(),
          image_url: sanitizedImageUrl,
          category: formData.category.trim(),
          link: formData.link.trim(),
          is_active: formData.is_active ? 1 : 0,
        });
        setPosts(updated);

        // Sync with backend API
        try {
          await newsApi.update(editingPost.id, {
            title: formData.title.trim(),
            brief: formData.brief.trim(),
            image_url: sanitizedImageUrl,
            category: formData.category.trim(),
            link: formData.link.trim(),
            is_active: formData.is_active ? 1 : 0,
          });
        } catch (apiErr) {
          console.warn('Backend update note:', apiErr);
        }
      } else {
        // Create new
        const newItem: Omit<NewsItem, 'id' | 'created_at'> = {
          title: formData.title.trim(),
          brief: formData.brief.trim(),
          image_url: sanitizedImageUrl,
          category: formData.category.trim(),
          link: formData.link.trim(),
          is_active: formData.is_active ? 1 : 0,
        };

        const updated = addStoredNews(newItem);
        setPosts(updated);

        // Sync with backend API
        try {
          await newsApi.create(newItem);
        } catch (apiErr) {
          console.warn('Backend create note:', apiErr);
        }
      }
      setIsModalOpen(false);
    } catch (err: any) {
      console.warn('Save post note:', err.message);
      setIsModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (item: NewsItem) => {
    const nextState = item.is_active ? 0 : 1;
    const updated = updateStoredNews(item.id, { is_active: nextState });
    setPosts(updated);
    try {
      await newsApi.update(item.id, { is_active: nextState });
    } catch (err: any) {
      console.warn('Toggle status note:', err.message);
    }
  };

  const handleDeletePost = async (id: number | string) => {
    if (!window.confirm('Are you sure you want to delete this news update?')) return;
    const updated = deleteStoredNews(id);
    setPosts(updated);
    try {
      await newsApi.delete(id);
    } catch (err: any) {
      console.warn('Delete post note:', err.message);
    }
  };

  const filteredPosts = posts.filter(item => {
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || 
      item.title.toLowerCase().includes(q) || 
      item.brief.toLowerCase().includes(q) || 
      (item.category && item.category.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  const countActive = posts.filter(p => Boolean(p.is_active)).length;
  const countHidden = posts.length - countActive;
  const categories = ['All', ...Array.from(new Set(posts.map(p => p.category).filter(Boolean)))];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <Newspaper className="h-7 w-7 text-amber-500" />
            News, Blogs & Website Updates
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage the continuous blog and news ticker displayed below Customer Testimonials on the website.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchPosts}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-[#f59e0b] hover:bg-amber-600 rounded-xl transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            Add New Update
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Total Posts</span>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{posts.length}</div>
          <p className="text-xs text-slate-400 mt-1">News, blogs & announcements</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs bg-gradient-to-br from-emerald-50/50 to-white">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Active on Website
          </span>
          <div className="text-3xl font-extrabold text-emerald-700 mt-2">{countActive}</div>
          <p className="text-xs text-emerald-600 mt-1">Currently rotating on homepage</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Hidden / Drafts</span>
          <div className="text-3xl font-extrabold text-slate-700 mt-2">{countHidden}</div>
          <p className="text-xs text-slate-400 mt-1">Not visible to public visitors</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat as string)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, details, category..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>
      </div>

      {/* Posts Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPosts.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-200">
            No updates found matching your filter. Click "Add New Update" to create one.
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div
              key={post.id}
              className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md flex flex-col overflow-hidden ${
                post.is_active ? 'border-slate-200' : 'border-slate-200/60 opacity-60'
              }`}
            >
              {/* Image Banner */}
              <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                <img
                  src={getNewsImage(post.image_url)}
                  alt={post.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = PRESET_IMAGES[0].url;
                  }}
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-900/80 backdrop-blur-xs text-amber-300">
                    {post.category || 'Solar Update'}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    post.is_active ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-200'
                  }`}>
                    {post.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
              </div>

              {/* Content Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mb-1.5">
                    <Calendar className="h-3 w-3" />
                    {post.created_at ? new Date(post.created_at).toLocaleDateString() : 'Recent'}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 mb-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {post.brief}
                  </p>
                </div>

                {/* Footer Controls */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => handleToggleStatus(post)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      post.is_active
                        ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                    title={post.is_active ? 'Hide from website' : 'Show on website'}
                  >
                    {post.is_active ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Publish
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(post)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Edit Post"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete Post"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  {editingPost ? 'Edit Update' : 'New Update for Website'}
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingPost ? 'Update Post Details' : 'Publish News or Blog'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePost} className="space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PM Surya Ghar Subsidy Rate Revised for 2026"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Category Tag <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Govt Subsidy', 'Technology', 'Milestone', 'Finance & EMI', 'Solar Blog', 'Notice'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: cat })}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer text-center ${
                        formData.category === cat
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Featured Image Selection / Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-700">
                    Featured Image <span className="text-rose-500">*</span>
                  </label>
                  {/* Mode Selector Tabs */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setImageMode('upload')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                        imageMode === 'upload'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <UploadCloud className="w-3 h-3" />
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode('preset')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                        imageMode === 'preset'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      Presets
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageMode('url')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                        imageMode === 'url'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Link2 className="w-3 h-3" />
                      URL
                    </button>
                  </div>
                </div>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                  className="hidden"
                />

                {/* Mode 1: Upload from Computer */}
                {imageMode === 'upload' && (
                  <div className="space-y-2.5">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-amber-300/80 hover:border-amber-500 hover:bg-amber-50/40 rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 group bg-slate-50/60"
                    >
                      <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                        {uploadingImage ? (
                          <RefreshCw className="w-4 h-4 animate-spin text-amber-600" />
                        ) : (
                          <UploadCloud className="w-4 h-4" />
                        )}
                      </div>
                      <div className="text-center">
                        <span className="font-bold text-slate-800 text-xs block">
                          {uploadingImage ? 'Processing file...' : 'Choose image from your computer'}
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          Click to browse JPG, PNG, WEBP (auto-compressed for fastest website loading)
                        </span>
                      </div>
                    </div>

                    {uploadStatus && (
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{uploadStatus}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Mode 2: Quick Solar Presets */}
                {imageMode === 'preset' && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      Choose from high-resolution curated solar photos:
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PRESET_IMAGES.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, image_url: img.url });
                            setUploadStatus(null);
                          }}
                          className={`flex flex-col items-center p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                            formData.image_url === img.url
                              ? 'border-amber-500 ring-2 ring-amber-400/30 bg-amber-50/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="h-12 w-full rounded overflow-hidden bg-slate-100 mb-1">
                            <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                          </div>
                          <span className={`text-[10px] truncate w-full text-center ${
                            formData.image_url === img.url ? 'font-bold text-amber-900' : 'text-slate-600'
                          }`}>
                            {img.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mode 3: Direct URL */}
                {imageMode === 'url' && (
                  <div>
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/..."
                      value={formData.image_url}
                      onChange={(e) => {
                        setFormData({ ...formData, image_url: e.target.value });
                        setUploadStatus(null);
                      }}
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-mono text-[11px]"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Paste a direct HTTPS image URL from the web.
                    </span>
                  </div>
                )}

                {/* Active Image Preview Card */}
                {formData.image_url && (
                  <div className="mt-2.5 p-2 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="h-14 w-20 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        <img
                          src={getNewsImage(formData.image_url)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = PRESET_IMAGES[0].url;
                          }}
                        />
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-[11px] font-bold text-slate-800 block truncate">
                          Selected Image Preview
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate max-w-xs font-mono">
                          {getNewsImage(formData.image_url).startsWith('data:') ? 'Local file (Base64 optimized)' : formData.image_url}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                )}
              </div>

              {/* Brief Details */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Brief Details / Summary <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write a clear 2-4 sentence summary of the news, blog or update for website visitors..."
                  value={formData.brief}
                  onChange={(e) => setFormData({ ...formData, brief: e.target.value })}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 leading-relaxed"
                ></textarea>
              </div>

              {/* Action Link (Optional) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Action Link (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. /emi-solar-plan, /products, /contact"
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Clicking "Read More" on this card can open this link on the website.
                </span>
              </div>

              {/* Status Switch */}
              <div className="flex items-center gap-3 pt-2">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
                <span className="font-semibold text-slate-700">
                  Publish immediately to website ticker
                </span>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-[#f59e0b] hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : editingPost ? 'Update Post' : 'Publish to Website'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewsManagement;
