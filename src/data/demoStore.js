export const STORAGE_KEYS = {
  config: "r123_demo_config_v2",
  menu: "r123_demo_menu_v2",
  rooms: "r123_demo_rooms_v2",
  orders: "r123_demo_orders_v2",
  bookings: "r123_demo_bookings_v2",
  requests: "r123_demo_requests_v2",
  dnd: "r123_demo_dnd_v2",
};

export const DEFAULT_CONFIG = {
  name: "123 Restaurant",
  tagline: "Guest House, Dining & Executive Suites",
  location: "Ruiru / Nairobi, Kenya",
  theme: "hotel", // "hotel" (White/Navy/Gold) | "lounge" (Charcoal/Terracotta/Gold)
  wifiSsid: "123Restaurant_Guest_WiFi",
  wifiPass: "123Guest2026!",
  wifiSecurity: "WPA",
  mpesaTill: "514 820",
  whatsappPhone: "254700000000",
  staffPin: "1234",
};

export const DEFAULT_MENU = [
  {
    id: "bf-1",
    category: "Breakfast",
    name: "Full Kenyan Breakfast",
    desc: "Spiced chai tangawizi, 2 eggs, 2 beef sausages, toast & 2 warm mandazi",
    price: 650,
    prepMins: 15,
    available: true,
    popular: true,
  },
  {
    id: "bf-2",
    category: "Breakfast",
    name: "Swahili Chai & Mahamri Platter",
    desc: "Pot of cardamom masala tea served with 4 fresh golden mahamri",
    price: 350,
    prepMins: 10,
    available: true,
    popular: false,
  },
  {
    id: "bf-3",
    category: "Breakfast",
    name: "Spanish Omelette & Arrowroots",
    desc: "3-egg veggie omelette with boiled nduma and sliced avocado",
    price: 500,
    prepMins: 15,
    available: true,
    popular: false,
  },
  {
    id: "gm-1",
    category: "Grill & Mains",
    name: "Signature Mbuzi Grill (1/2 Kg)",
    desc: "Charcoal-grilled goat meat with hot ugali, kachumbari & pilipili",
    price: 1100,
    prepMins: 25,
    available: true,
    popular: true,
  },
  {
    id: "gm-2",
    category: "Grill & Mains",
    name: "Grilled Beef & Mukimo Plate",
    desc: "Tender grilled beef strips with mashed mukimo and sauteed greens",
    price: 850,
    prepMins: 20,
    available: true,
    popular: true,
  },
  {
    id: "gm-3",
    category: "Grill & Mains",
    name: "Kienyeji Chicken Wet Fry (1/4)",
    desc: "Slow-simmered traditional chicken in rich tomato-coriander gravy + chapati",
    price: 750,
    prepMins: 20,
    available: true,
    popular: false,
  },
  {
    id: "dr-1",
    category: "Drinks",
    name: "Fresh Passion / Mango Juice",
    desc: "Chilled 400ml freshly blended seasonal fruit juice",
    price: 250,
    prepMins: 5,
    available: true,
    popular: false,
  },
  {
    id: "dr-2",
    category: "Drinks",
    name: "Dawa Hot Honey-Lemon-Ginger",
    desc: "Soothing Kenyan dawa brew served steaming hot",
    price: 250,
    prepMins: 5,
    available: true,
    popular: true,
  },
  {
    id: "dr-3",
    category: "Drinks",
    name: "Mineral Water (1 Litre)",
    desc: "Chilled or room-temperature sealed spring water",
    price: 120,
    prepMins: 3,
    available: true,
    popular: false,
  },
];

export const DEFAULT_ROOMS = [
  { id: "rm-101", roomNumber: "101", type: "Single", pricePerNight: 2500, status: "Available" },
  { id: "rm-102", roomNumber: "102", type: "Single", pricePerNight: 2500, status: "Available" },
  { id: "rm-103", roomNumber: "103", type: "Double", pricePerNight: 3800, status: "Available" },
  { id: "rm-104", roomNumber: "104", type: "Double", pricePerNight: 3800, status: "Available" },
  { id: "rm-201", roomNumber: "201", type: "Double", pricePerNight: 4000, status: "Occupied" },
  { id: "rm-vip1", roomNumber: "VIP-1", type: "VIP Suite", pricePerNight: 6500, status: "Available" },
];

export const HOUSEKEEPING_OPTIONS = [
  { id: "towels", icon: "🧺", label: "Fresh Towels", eta: "10 mins" },
  { id: "clean", icon: "🧹", label: "Full Room Cleaning", eta: "20 mins" },
  { id: "toiletries", icon: "🧼", label: "Soap & Toiletries Refill", eta: "10 mins" },
  { id: "bedding", icon: "🛏️", label: "Extra Pillow / Blanket", eta: "10 mins" },
  { id: "water_heater", icon: "🚿", label: "Hot Shower / Maintenance", eta: "15 mins" },
  { id: "wakeup", icon: "⏰", label: "Morning Wake-Up Call", eta: "Scheduled" },
];

export function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}