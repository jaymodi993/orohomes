export const SITE_NAME = 'OroHomes';
export const SITE_TAGLINE = 'Verified PGs, Mapped by Locality & Real Room Prices';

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
  ' Balcony',
].map((item) => item.trim());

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

export const POPULAR_CITIES = [
  {
    name: 'Bengaluru',
    subtitle: 'Koramangala, Indiranagar, HSR Layout',
    lat: 12.9352,
    lng: 77.6245,
    zoom: 12,
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Pune',
    subtitle: 'Hinjewadi, Viman Nagar, Baner',
    lat: 18.5679,
    lng: 73.9143,
    zoom: 12,
    image: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Hyderabad',
    subtitle: 'Gachibowli, Madhapur, Kondapur',
    lat: 17.4435,
    lng: 78.3772,
    zoom: 12,
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Delhi NCR',
    subtitle: 'North Campus, Noida Sec 62, Gurgaon',
    lat: 28.6289,
    lng: 77.3649,
    zoom: 11,
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80',
  },
];

export const DEFAULT_MAP_CENTER = [12.9352, 77.6245];
export const DEFAULT_MAP_ZOOM = 12;

export const FALLBACK_PG_IMAGE =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80';
