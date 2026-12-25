import { dataService, normalizeKenyanPhone } from "../lib/dataService";

export const STORAGE_KEYS = {
  config: "r123_demo_config_v4",
  menu: "r123_demo_menu_v4",
  rooms: "r123_demo_rooms_v4",
  services: "r123_demo_services_v4",
  orders: "r123_demo_orders_v4",
  bookings: "r123_demo_bookings_v4",
  requests: "r123_demo_requests_v4",
  dnd: "r123_demo_dnd_v4",
  staff: "r123_demo_staff_v4",
  audit: "r123_demo_audit_v4",
};

export const RESTAURANT_THEMES = [
  { id: "bistro", num: 1, name: "All-Round Bistro & Grill", badge: "#1 Pick", colors: ["#FAF8F5", "#2C1E16", "#D9532F"], mode: "Light" },
  { id: "choma", num: 2, name: "Nyama Choma & Night Lounge", badge: "Dark Mode", colors: ["#121212", "#1E1E1E", "#EA580C"], mode: "Dark" },
  { id: "fastfood", num: 3, name: "Fast Food, Burgers & Pizza", badge: "High Energy", colors: ["#F9FAFB", "#111827", "#DC2626"], mode: "Light" },
  { id: "cafe", num: 4, name: "Coffee Shop & Bakery", badge: "Cozy", colors: ["#FFFBEB", "#451A03", "#D97706"], mode: "Light" },
  { id: "steakhouse", num: 5, name: "Upscale Steakhouse & Wine", badge: "Dark Luxury", colors: ["#09090B", "#4C0519", "#CA8A04"], mode: "Dark" },
  { id: "healthy", num: 6, name: "Healthy, Vegan & Salad Bar", badge: "Fresh", colors: ["#F4F7F5", "#14532D", "#F59E0B"], mode: "Light" },
  { id: "coastal", num: 7, name: "Seafood & Coastal Swahili", badge: "Breezy", colors: ["#FFFFFF", "#115E59", "#F97316"], mode: "Light" },
  { id: "streetfood", num: 8, name: "Street Food & Shawarma", badge: "Trendy", colors: ["#F3F4F6", "#1F2937", "#EAB308"], mode: "Light" },
  { id: "italian", num: 9, name: "Italian Pizzeria & Pasta", badge: "Classic", colors: ["#FDFBF7", "#365314", "#B91C1C"], mode: "Light" },
  { id: "dessert", num: 10, name: "Ice Cream & Dessert Bar", badge: "Playful", colors: ["#FDF8F6", "#581C87", "#E11D48"], mode: "Light" },
];

export const DEFAULT_CONFIG = {
  name: "123 Restaurant",
  tagline: "Bistro, Grill & Executive Guest Suites",
  location: "Ruiru / Nairobi, Kenya",
  theme: "bistro",
  wifiSsid: "123Restaurant_Guest_WiFi",
  wifiPass: "123Guest2026!",
  wifiSecurity: "WPA",
  wifiSpeed: "50 Mbps",
  openingHours: "Daily 6:30 AM – 11:00 PM",
  checkInTime: "2:00 PM",
  checkOutTime: "10:00 AM",
  parkingNote: "Free Secure Parking",
  rating: "4.8",
  whatsappPhone: "254700000000",
  payment: {
    mpesaEnabled: true,
    mpesaType: "till",
    mpesaNumber: "514 820",
    mpesaAccountName: "123 RESTAURANT",
    mpesaAccountRef: "Room # or Guest Name",
    requireMpesaCode: false,
    roomBillEnabled: true,
    cashEnabled: true,
    cardEnabled: false,
  },
};

export const DEFAULT_STAFF = [
  {
    id: "st-owner",
    name: "Owner / Manager",
    role: "owner",
    shift: "Full Read & Write",
    pin: "1234",
    active: true,
  },
  {
    id: "st-rec-1",
    name: "Reception Staff",
    role: "reception",
    shift: "Front Desk (Read-Only)",
    pin: "2222",
    active: true,
  },
];

export const DEFAULT_MENU = [
  {
    id: "bf-1",
    category: "Breakfast",
    name: "Full Kenyan Breakfast",
    desc: "Spiced chai tangawizi, 2 fried eggs, 2 beef sausages, toast & 2 warm mandazi",
    price: 650,
    prepMins: 15,
    available: true,
    popular: true,
    imageUrl: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=640&q=75",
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
    imageUrl: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "bf-3",
    category: "Breakfast",
    name: "Spanish Omelette & Arrowroots",
    desc: "3-egg veggie omelette with boiled nduma and sliced Hass avocado",
    price: 500,
    prepMins: 15,
    available: true,
    popular: false,
    imageUrl: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "gm-1",
    category: "Grill & Mains",
    name: "Signature Mbuzi Choma (1/2 Kg)",
    desc: "Charcoal-grilled goat meat served with hot ugali, fresh kachumbari & pilipili",
    price: 1100,
    prepMins: 25,
    available: true,
    popular: true,
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "gm-2",
    category: "Grill & Mains",
    name: "Grilled Beef & Mukimo Plate",
    desc: "Tender flame-grilled beef strips with creamy mukimo and sauteed greens",
    price: 850,
    prepMins: 20,
    available: true,
    popular: true,
    imageUrl: "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=640&q=75",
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
    imageUrl: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "dr-1",
    category: "Drinks",
    name: "Fresh Passion / Mango Juice",
    desc: "Chilled 400ml freshly blended seasonal Kenyan fruit juice",
    price: 250,
    prepMins: 5,
    available: true,
    popular: false,
    imageUrl: "https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=640&q=75",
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
    imageUrl: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=640&q=75",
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
    imageUrl: "https://images.unsplash.com/photo-1564419320461-6870880221ad?auto=format&fit=crop&w=640&q=75",
  },
];

export const DEFAULT_ROOMS = [
  {
    id: "rm-101",
    roomNumber: "101",
    type: "Single",
    desc: "Cozy single bed, hot shower, smart TV & fast Wi-Fi",
    pricePerNight: 2500,
    status: "Available",
    imageUrl: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "rm-102",
    roomNumber: "102",
    type: "Single",
    desc: "Quiet garden-facing single room with work desk",
    pricePerNight: 2500,
    status: "Available",
    imageUrl: "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "rm-103",
    roomNumber: "103",
    type: "Double",
    desc: "Queen bed, crisp linens, balcony & complimentary breakfast",
    pricePerNight: 3800,
    status: "Available",
    imageUrl: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "rm-104",
    roomNumber: "104",
    type: "Double",
    desc: "Spacious double suite with wardrobe & room service",
    pricePerNight: 3800,
    status: "Available",
    imageUrl: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "rm-201",
    roomNumber: "201",
    type: "Double",
    desc: "Upper-floor double room with serene skyline view",
    pricePerNight: 4000,
    status: "Occupied",
    imageUrl: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "rm-vip1",
    roomNumber: "VIP-1",
    type: "VIP Suite",
    desc: "King executive suite, lounge seating, mini-fridge & VIP service",
    pricePerNight: 6500,
    status: "Available",
    imageUrl: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=640&q=75",
  },
];

export const DEFAULT_SERVICES = [
  {
    id: "svc-towels",
    icon: "🧺",
    label: "Fresh Towels",
    desc: "Warm, freshly laundered bath and hand towels delivered to your door.",
    eta: "10 mins",
    price: 0,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1583845112203-29329902332e?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "svc-clean",
    icon: "🧹",
    label: "Full Room Cleaning",
    desc: "Complete housekeeping refresh, bed making, and bathroom sanitization.",
    eta: "20 mins",
    price: 0,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "svc-toiletries",
    icon: "🧼",
    label: "Soap & Toiletries Refill",
    desc: "Complimentary shower gel, fresh soap, toothbrush kit, and tissues.",
    eta: "10 mins",
    price: 0,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1584305574647-0cc949a2bb9f?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "svc-bedding",
    icon: "🛏️",
    label: "Extra Pillow / Blanket",
    desc: "Plush extra pillows or a cozy blanket delivered on request.",
    eta: "10 mins",
    price: 0,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "svc-laundry",
    icon: "👔",
    label: "Express Laundry & Pressing",
    desc: "Same-day wash, dry, and steam pressing for guest outfits.",
    eta: "3 hrs",
    price: 500,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=640&q=75",
  },
  {
    id: "svc-wakeup",
    icon: "⏰",
    label: "Morning Wake-Up Call",
    desc: "Timely courtesy call or gentle door knock at your preferred hour.",
    eta: "Scheduled",
    price: 0,
    available: true,
    imageUrl: "https://images.unsplash.com/photo-1508962914676-124849a017f6?auto=format&fit=crop&w=640&q=75",
  },
];

export const HOUSEKEEPING_OPTIONS = DEFAULT_SERVICES;

export const formatKeWhatsApp = normalizeKenyanPhone;

export function mergeConfig(raw) {
  const safe = raw && typeof raw === "object" ? raw : {};
  return {
    ...DEFAULT_CONFIG,
    ...safe,
    payment: {
      ...DEFAULT_CONFIG.payment,
      ...(safe.payment && typeof safe.payment === "object" ? safe.payment : {}),
    },
  };
}

export function hydrateImages(storedList, defaults) {
  if (!Array.isArray(storedList)) return defaults;
  const defaultById = new Map(defaults.map((d) => [d.id, d]));
  return storedList.map((item) => {
    const fallback = defaultById.get(item.id);
    if (!fallback) return item;
    return {
      ...fallback,
      ...item,
      imageUrl: item.imageUrl !== undefined ? item.imageUrl : fallback.imageUrl,
    };
  });
}

export function getPaymentSummary(payment) {
  const p = { ...DEFAULT_CONFIG.payment, ...(payment || {}) };
  if (p.mpesaEnabled) {
    if (p.mpesaType === "paybill") {
      return `Paybill ${p.mpesaNumber} • Acc: ${p.mpesaAccountRef || "Room #"}`;
    }
    return `Buy Goods Till: ${p.mpesaNumber}`;
  }
  const extras = [];
  if (p.roomBillEnabled) extras.push("Room Bill");
  if (p.cashEnabled) extras.push("Cash");
  if (p.cardEnabled) extras.push("Card/PDQ");
  return extras.length > 0 ? extras.join(" / ") : "Pay at Reception";
}

export function getEnabledPaymentOptions(payment, room) {
  const p = { ...DEFAULT_CONFIG.payment, ...(payment || {}) };
  const list = [];
  if (p.mpesaEnabled) {
    list.push({
      value: p.mpesaType === "paybill" ? "M-Pesa Paybill" : "M-Pesa Till",
      label:
        p.mpesaType === "paybill"
          ? `M-Pesa Paybill (${p.mpesaNumber})`
          : `M-Pesa Buy Goods (Till ${p.mpesaNumber})`,
      isMpesa: true,
    });
  }
  if (p.roomBillEnabled) {
    list.push({
      value: "Room Bill",
      label: `Charge to Room ${room} Bill`,
      isMpesa: false,
    });
  }
  if (p.cashEnabled) {
    list.push({ value: "Cash", label: "Cash on Delivery", isMpesa: false });
  }
  if (p.cardEnabled) {
    list.push({ value: "Card / PDQ", label: "Card / PDQ Machine on Delivery", isMpesa: false });
  }
  return list;
}

export function loadStored(key, fallback) {
  return dataService.read(key, fallback);
}

export function saveStored(key, value) {
  dataService.write(key, value);
}