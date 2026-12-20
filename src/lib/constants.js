export const SITE_NAME = 'OroHomes';
export const SITE_CITY = 'Ahmedabad';
export const SITE_TAGLINE = 'Verified PGs in Ahmedabad, Mapped by Locality & Real Room Prices';

export const LISTING_FEE_TIERS = [
  { amount: 500, label: 'Starter Listing', description: 'Up to 3 room types & 6 photos' },
  { amount: 750, label: 'Standard Verified', description: 'Unlimited photos + priority map pin' },
  { amount: 1000, label: 'Featured Residence', description: 'Featured badge + homepage showcase' },
];

export const DEFAULT_FEE_AMOUNT = 750;

export const PAYMENT_CONFIG = {
  upiId: process.env.NEXT_PUBLIC_UPI_ID || 'orohomes.fees@okaxis',
  upiName: process.env.NEXT_PUBLIC_UPI_NAME || 'OroHomes Listings',
  bankName: 'HDFC Bank',
  accountName: 'OroHomes Hospitality Pvt Ltd',
  accountNumber: '50200084192831',
  ifsc: 'HDFC0001234',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919845000001',
};

export const FACILITIES = [
  'Wi-Fi',
  'AC',
  'Food',
  'Laundry',
  'Power Backup',
  'CCTV',
  'Housekeeping',
  'Biometric Access',
  'Gym',
  'Parking',
  'RO Water',
  'Attached Bath',
  'Study Desk',
  'Fridge',
  'Lift',
  'Balcony',
];

export const GENDER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'boys', label: 'Boys' },
  { value: 'girls', label: 'Girls' },
  { value: 'co-ed', label: 'Co-ed' },
];

export const SHARING_OPTIONS = [
  { value: 'all', label: 'Any Sharing' },
  { value: '1', label: 'Private (1)' },
  { value: '2', label: '2-Sharing' },
  { value: '3', label: '3-Sharing' },
  { value: '4', label: '4+ Sharing' },
];

export const INQUIRY_STATUSES = [
  { value: 'new', label: 'New', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'contacted', label: 'Contacted', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'visit_scheduled', label: 'Visit Scheduled', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'closed', label: 'Closed', color: 'bg-slate-100 text-slate-600 border-slate-200' },
];

export const LISTING_STATUS_META = {
  draft: { label: 'Draft', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  pending_approval: { label: 'Pending Approval', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  live: { label: 'Live on Map', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const PAYMENT_STATUS_META = {
  pending: { label: 'Pending Review', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  verified: { label: 'Verified', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  waived: { label: 'Waived (Partner)', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  rejected: { label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const AHMEDABAD_LOCALITIES = [
  {
    name: 'Navrangpura',
    subtitle: 'Near HL College, CEPT & Gujarat University',
    lat: 23.0365,
    lng: 72.5611,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Prahlad Nagar',
    subtitle: 'SG Highway corporate towers & cafes',
    lat: 23.0124,
    lng: 72.5074,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Vastrapur',
    subtitle: 'Near IIM Ahmedabad & Alpha One Mall',
    lat: 23.0358,
    lng: 72.5293,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Bodakdev',
    subtitle: 'Sindhu Bhavan Road & Judges Bungalow',
    lat: 23.0387,
    lng: 72.5117,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Satellite',
    subtitle: 'Jodhpur Cross Road & Shyamal',
    lat: 23.0258,
    lng: 72.5205,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'SG Highway',
    subtitle: 'Mondeal, Iscon & Vaishnodevi corridor',
    lat: 23.0504,
    lng: 72.5186,
    zoom: 13,
    image: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Bopal',
    subtitle: 'South Bopal & Ambli-Bopal residential hub',
    lat: 23.0303,
    lng: 72.4634,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Gota',
    subtitle: 'SG Highway North & Silver Oak University',
    lat: 23.1038,
    lng: 72.5409,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Thaltej',
    subtitle: 'Thaltej Metro & Zydus Hospital Road',
    lat: 23.0496,
    lng: 72.5015,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Maninagar',
    subtitle: 'East Ahmedabad & Kankaria Lake area',
    lat: 22.9964,
    lng: 72.6033,
    zoom: 14,
    image: 'https://images.unsplash.com/photo-1505691723518-36a5ac3be353?auto=format&fit=crop&w=900&q=80',
  },
];

// Featured 4 cards for the Home page
export const POPULAR_CITIES = AHMEDABAD_LOCALITIES.slice(0, 4);

// Ahmedabad City Center (Navrangpura / Ashram Road)
export const DEFAULT_MAP_CENTER = [23.0285, 72.536];
export const DEFAULT_MAP_ZOOM = 12;

export const FALLBACK_PG_IMAGE =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80';
