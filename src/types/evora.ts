export type UserRole = 'peserta' | 'organizer';

export type EventStatus = 'draft' | 'pending' | 'revision' | 'published';

export type AvatarPose = 'idle' | 'wave' | 'camera' | 'cheer' | 'jump';

export interface TicketTier {
  id: string;
  name: string;
  price: number;
  quota: number;
  sold: number;
}

export interface RundownItem {
  time: string;
  title: string;
  speaker?: string;
}

export interface EventItem {
  id: string;
  title: string;
  category: 'Musik' | 'Teknologi' | 'Kreatif' | 'Bisnis' | 'Komunitas';
  date: string;
  dateLabel: string;
  timeLabel: string;
  city: string;
  venue: string;
  address: string;
  lat: number;
  lng: number;
  pinColor: string;
  description: string;
  organizerName: string;
  speakers: string[];
  sponsors: string[];
  promoCode?: string;
  promoDiscountPercent?: number;
  tiers: TicketTier[];
  rundown: RundownItem[];
  status: EventStatus;
  revisionNote?: string;
}

export interface AvatarConfig {
  gender: 'cowok' | 'cewek' | 'netral';
  skinColor: string;
  faceShape: 'round' | 'oval' | 'square' | 'heart';
  hairStyle:
    | 'poni'
    | 'bob'
    | 'round-bob'
    | 'pigtails'
    | 'braids'
    | 'half-up'
    | 'bun'
    | 'parted'
    | 'short'
    | 'shaggy-boy'
    | 'side-swept'
    | 'curly-afro'
    | 'wavy-long'
    | 'twintails-low';
  hairColor: string;
  eyeStyle:
    | 'sparkle'
    | 'big'
    | 'wide-cute'
    | 'chill'
    | 'half-lid'
    | 'lashes'
    | 'cat'
    | 'happy'
    | 'starry'
    | 'wink'
    | 'sleepy';
  eyeColor: string;
  eyebrowStyle: 'soft' | 'thick' | 'raised' | 'flat';
  eyebrowColor: string;
  noseStyle: 'triangle' | 'button' | 'tiny';
  mouthStyle:
    | 'smile'
    | 'sweet-smile'
    | 'grin'
    | 'surprised'
    | 'cat'
    | 'cat-wink'
    | 'cool'
    | 'cheer'
    | 'pout'
    | 'tongue';
  makeupStyle: 'none' | 'blush-pink' | 'blush-peach' | 'freckles' | 'pastel-shadow';
  shirtStyle:
    | 'tee'
    | 'ribbon-uniform'
    | 'sailor-double'
    | 'collar'
    | 'dress'
    | 'apron-dress'
    | 'striped-coat'
    | 'checkered-vest'
    | 'flannel-waist'
    | 'pinafore'
    | 'aloha'
    | 'hoodie'
    | 'overall';
  shirtColor: string;
  jacketStyle:
    | 'none'
    | 'almet-unj'
    | 'jas-pr'
    | 'cardigan'
    | 'coat-long'
    | 'flannel-open'
    | 'denim'
    | 'varsity'
    | 'blazer'
    | 'sweater-vest'
    | 'parka';
  jacketColor: string;
  shoeStyle:
    | 'sneakers'
    | 'high-tops'
    | 'loafers'
    | 'maryjane'
    | 'ribbon-flats'
    | 'boots'
    | 'ankle-boots';
  shoeColor: string;
  accessory:
    | 'none'
    | 'flower-crown'
    | 'sun-hat'
    | 'glasses'
    | 'round-glasses'
    | 'cap'
    | 'headphones'
    | 'ribbon-bow'
    | 'beret'
    | 'cat-ears'
    | 'star-clip'
    | 'sunglasses'
    | 'backpack';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  verified: boolean;
}

export interface TicketOrder {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDateLabel: string;
  eventTimeLabel: string;
  eventVenue: string;
  tierName: string;
  quantity: number;
  totalPaid: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  paymentMethod: 'QRIS' | 'Virtual Account' | 'E-Wallet';
  qrCode: string;
  checkedIn: boolean;
  reminderActive: boolean;
  feedbackSubmitted: boolean;
  rating?: number;
  feedbackComment?: string;
  purchasedAt: string;
}

export interface StreakState {
  currentDays: number;
  longestDays: number;
  isFrozen: boolean;
  freezeTokens: number;
  monthlyEventsHosted: number;
  monthlyHostGoal: number;
  monthlyEventsJoined: number;
  activeDaysInMonth: number[];
  unlockedPets: string[];
  questBestScore: number;
  completedDailyGoals: string[];
}
