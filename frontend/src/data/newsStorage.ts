import { type NewsItem } from '../services/api';

export const DUMMY_SOLAR_NEWS_IMAGES = [
  'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80', // solar rooftop
  'https://images.unsplash.com/photo-1508873696983-2df570464756?w=800&auto=format&fit=crop&q=80', // bifacial panels
  'https://images.unsplash.com/photo-1545209179-a5dc550496ac?w=800&auto=format&fit=crop&q=80', // rooftop install
  'https://images.unsplash.com/photo-1497440001374-f26997328c1b?w=800&auto=format&fit=crop&q=80', // clean energy solar park
  'https://images.unsplash.com/photo-1613665813446-82a78c468a1d?w=800&auto=format&fit=crop&q=80', // technician installation
  'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80', // solar savings / roi
  'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=800&auto=format&fit=crop&q=80', // inverter & battery
  'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=800&auto=format&fit=crop&q=80', // documents & subsidy
];

export const DEFAULT_NEWS_POSTS: NewsItem[] = [
  {
    id: 1,
    title: 'PM Surya Ghar Yojana 2026: Get ₹78,000 Direct Subsidy in Rajasthan',
    brief: 'Under PM Surya Ghar Muft Bijli Yojana, homeowners can get up to ₹78,000 central financial assistance directly into their bank accounts. SB Solar handles the end-to-end DISCOM approval & net-metering process.',
    image_url: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
    category: 'Govt Subsidy',
    link: '/emi-solar-plan',
    is_active: 1,
    created_at: '2026-11-20 10:00:00'
  },
  {
    id: 2,
    title: 'Next-Gen Bi-facial & TOPCon Solar Panels: Up to 30% Extra Power',
    brief: 'SB Solar now installs Tier-1 dual-glass bifacial panels in Rajasthan that capture reflected sunlight from the roof surface, providing superior power generation even during hot peak summers.',
    image_url: 'https://images.unsplash.com/photo-1508873696983-2df570464756?w=800&auto=format&fit=crop&q=80',
    category: 'Technology',
    link: '/products',
    is_active: 1,
    created_at: '2026-11-18 14:30:00'
  },
  {
    id: 3,
    title: 'Milestone: SB Solar Crosses 500+ Rooftop Installations in South Rajasthan',
    brief: 'We are proud to announce the milestone of over 500 residential, commercial, and agricultural installations across Dungarpur, Banswara, Udaipur, and surrounding districts with 99.8% customer satisfaction.',
    image_url: 'https://images.unsplash.com/photo-1545209179-a5dc550496ac?w=800&auto=format&fit=crop&q=80',
    category: 'Milestone',
    link: '/about',
    is_active: 1,
    created_at: '2026-11-15 09:15:00'
  },
  {
    id: 4,
    title: 'Zero Down Payment Solar Loans at 6.5% - Offset 100% of Your Electricity Bill',
    brief: 'With partnerships across nationalized banks, residential rooftop solar is now 100% collateral-free. The money saved on your electricity bill covers your EMI from the very first month.',
    image_url: 'https://images.unsplash.com/photo-1497440001374-f26997328c1b?w=800&auto=format&fit=crop&q=80',
    category: 'Finance & EMI',
    link: '/emi-solar-plan',
    is_active: 1,
    created_at: '2026-11-10 11:20:00'
  }
];

export const STORAGE_KEY_NEWS = 'sb_solar_news_updates_v2';
export const NEWS_UPDATED_EVENT = 'sb-solar-news-updated';

/**
 * Returns a valid dummy solar image if url is empty, missing, or broken.
 * Also auto-heals corrupted data URLs (e.g. missing leading 'd' in 'ata:image/...').
 */
export function getNewsImage(url?: string, fallbackIndex: number = 0): string {
  if (url && typeof url === 'string') {
    let trimmed = url.trim();

    // Auto-repair missing leading 'd' in 'data:image/...'
    if (trimmed.startsWith('ata:image/')) {
      trimmed = 'd' + trimmed;
    }

    // Must be a valid http/https URL, valid data:image URI, or root-relative path
    const isValid =
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('/');

    if (isValid && !trimmed.includes('placeholder') && !trimmed.includes('undefined')) {
      return trimmed;
    }
  }
  return DUMMY_SOLAR_NEWS_IMAGES[Math.abs(fallbackIndex) % DUMMY_SOLAR_NEWS_IMAGES.length];
}

/**
 * Read news list from localStorage, with fallback to DEFAULT_NEWS_POSTS
 */
export function getStoredNews(): NewsItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NEWS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_NEWS, JSON.stringify(DEFAULT_NEWS_POSTS));
      return DEFAULT_NEWS_POSTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Auto-sanitize any items that might have a broken 'ata:image/' string
      let changed = false;
      const sanitized = parsed.map((item) => {
        if (item.image_url && typeof item.image_url === 'string' && item.image_url.startsWith('ata:image/')) {
          changed = true;
          return { ...item, image_url: 'd' + item.image_url };
        }
        return item;
      });
      if (changed) {
        localStorage.setItem(STORAGE_KEY_NEWS, JSON.stringify(sanitized));
      }
      return sanitized;
    }
    return DEFAULT_NEWS_POSTS;
  } catch {
    return DEFAULT_NEWS_POSTS;
  }
}

/**
 * Save news array to localStorage and notify all listeners
 */
export function saveStoredNews(posts: NewsItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_NEWS, JSON.stringify(posts));
    window.dispatchEvent(new CustomEvent(NEWS_UPDATED_EVENT));
  } catch (e) {
    console.error('Failed to save news to localStorage', e);
  }
}

/**
 * Add a new news item locally and dispatch update
 */
export function addStoredNews(item: Omit<NewsItem, 'id'>): NewsItem[] {
  const current = getStoredNews();
  const newItem: NewsItem = {
    ...item,
    id: Date.now(),
    created_at: item.created_at || new Date().toISOString(),
    image_url: getNewsImage(item.image_url, current.length),
  };
  const updated = [newItem, ...current];
  saveStoredNews(updated);
  return updated;
}

/**
 * Update a news item locally and dispatch update
 */
export function updateStoredNews(id: number | string, data: Partial<NewsItem>): NewsItem[] {
  const current = getStoredNews();
  const updated = current.map(item => {
    if (String(item.id) === String(id)) {
      return {
        ...item,
        ...data,
        image_url: data.image_url !== undefined ? getNewsImage(data.image_url, 0) : item.image_url,
        updated_at: new Date().toISOString()
      };
    }
    return item;
  });
  saveStoredNews(updated);
  return updated;
}

/**
 * Delete a news item locally and dispatch update
 */
export function deleteStoredNews(id: number | string): NewsItem[] {
  const current = getStoredNews();
  const updated = current.filter(item => String(item.id) !== String(id));
  saveStoredNews(updated);
  return updated;
}
