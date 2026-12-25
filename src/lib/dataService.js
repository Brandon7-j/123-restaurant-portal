const NAIROBI_TZ = "Africa/Nairobi";

export function getNairobiDate(offsetDays = 0) {
  const now = new Date();
  if (offsetDays !== 0) {
    now.setTime(now.getTime() + offsetDays * 86400000);
  }
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: NAIROBI_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

export function getNairobiTime() {
  try {
    return new Intl.DateTimeFormat("en-KE", {
      timeZone: NAIROBI_TZ,
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

export function normalizeKenyanPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

export function validateKenyanPhone(raw) {
  const normalized = normalizeKenyanPhone(raw);
  if (!normalized) {
    return {
      ok: false,
      normalized: "",
      error: "Enter a valid Kenyan phone number (e.g. 0712345678, 0112345678, or 254712345678).",
    };
  }
  return { ok: true, normalized, error: "" };
}

export function validateMpesaCode(raw, { required = false, usedCodes = [] } = {}) {
  const clean = String(raw || "").trim().toUpperCase();
  if (!clean) {
    if (required) {
      return { ok: false, code: "", error: "Enter your 10-character M-Pesa confirmation code." };
    }
    return { ok: true, code: "", error: "" };
  }
  if (!/^[A-Z0-9]{10}$/.test(clean)) {
    return {
      ok: false,
      code: clean,
      error: "M-Pesa codes must be exactly 10 letters/numbers (e.g. SLK8X291QA).",
    };
  }
  const isDuplicate = usedCodes.some(
    (c) => String(c || "").trim().toUpperCase() === clean
  );
  if (isDuplicate) {
    return {
      ok: false,
      code: clean,
      error: `M-Pesa code ${clean} has already been used on another order or booking.`,
    };
  }
  return { ok: true, code: clean, error: "" };
}

export function diffNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [y1, m1, d1] = checkIn.split("-").map(Number);
  const [y2, m2, d2] = checkOut.split("-").map(Number);
  if (!y1 || !y2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(0, Math.round((t2 - t1) / 86400000));
}

// Adapter layer — swap internals to Supabase / Firebase later without changing components
export const dataService = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage quota or private browsing
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
  clearKeys(keys) {
    keys.forEach((k) => this.remove(k));
  },
  readCart(room) {
    return this.read(`r123_cart_${room}`, {});
  },
  writeCart(room, cart) {
    this.write(`r123_cart_${room}`, cart);
  },
};