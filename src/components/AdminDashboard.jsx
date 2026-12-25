import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { HOTEL_CONFIG } from "../data/hotelData";
import { playOrderChime, unlockOrderChime } from "../lib/sound";
import QrBox from "./QrBox";

export default function AdminDashboard() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [chimeReady, setChimeReady] = useState(false);

  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [menu, setMenu] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [qrRoom, setQrRoom] = useState("104");

  useEffect(() => {
    if (!supabase) return;
    async function verify(sess) {
      setSession(sess);
      if (!sess) {
        setIsAdmin(false);
        setCheckingAuth(false);
        return;
      }
      const { data } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", sess.user.id)
        .maybeSingle();
      setIsAdmin(Boolean(data));
      setCheckingAuth(false);
    }

    supabase.auth.getSession().then(({ data }) => verify(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_ev, sess) => verify(sess));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadAllData() {
    if (!supabase) return;
    const [o, b, h, m, r] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("room_bookings").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("housekeeping_requests").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("menu_items").select("*").order("category"),
      supabase.from("rooms").select("*").order("room_number"),
    ]);
    setOrders(o.data || []);
    setBookings(b.data || []);
    setRequests(h.data || []);
    setMenu(m.data || []);
    setRooms(r.data || []);
  }

  useEffect(() => {
    if (!supabase || !isAdmin) return;
    loadAllData();

    const channel = supabase
      .channel("owner-live-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        if (payload.eventType === "INSERT") playOrderChime();
        loadAllData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "room_bookings" }, (payload) => {
        if (payload.eventType === "INSERT") playOrderChime();
        loadAllData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "housekeeping_requests" }, (payload) => {
        if (payload.eventType === "INSERT") playOrderChime();
        loadAllData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function updateOrder(id, patch) {
    await supabase.from("orders").update(patch).eq("id", id);
    loadAllData();
  }

  async function updateBookingPayment(id, payment_status) {
    await supabase.from("room_bookings").update({ payment_status }).eq("id", id);
    loadAllData();
  }

  async function updateHkStatus(id, status) {
    await supabase.from("housekeeping_requests").update({ status }).eq("id", id);
    loadAllData();
  }

  async function toggleMenuItem(item) {
    await supabase.from("menu_items").update({ is_available: !item.is_available }).eq("id", item.id);
    loadAllData();
  }

  async function updateRoomStatus(id, status) {
    await supabase.from("rooms").update({ status }).eq("id", id);
    loadAllData();
  }

  if (checkingAuth) return <section className="card">Checking owner session...</section>;

  if (!session) {
    return (
      <section className="card stack">
        <h2>{HOTEL_CONFIG.name} — Owner Sign In</h2>
        <p className="muted small">Secured by Supabase Auth & strict admin RLS.</p>
        <form onSubmit={handleLogin} className="stack">
          <label>
            Owner Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button type="submit" className="btn btn-amber">Sign In to Dashboard</button>
          {authError && <p className="err-text">{authError}</p>}
        </form>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="card stack">
        <h2>Access Denied</h2>
        <p className="muted small">
          Signed in as <strong>{session.user.email}</strong>, but this User UID is not in <code>public.admin_users</code>.
        </p>
        <button type="button" className="btn btn-outline" onClick={() => supabase.auth.signOut()}>
          Sign Out
        </button>
      </section>
    );
  }

  const paidSales =
    orders.filter((o) => o.payment_status === "Paid").reduce((s, o) => s + o.total_amount, 0) +
    bookings.filter((b) => b.payment_status === "Paid").reduce((s, b) => s + b.total_amount, 0);

  const guestBaseUrl = `${window.location.origin}${window.location.pathname}`;
  const roomQrUrl = `${guestBaseUrl}?room=${encodeURIComponent(qrRoom.trim() || "101")}`;

  return (
    <div className="stack">
      <section className="card no-print">
        <div className="card-head">
          <div>
            <h2>{HOTEL_CONFIG.name} — Owner Dashboard</h2>
            <p className="muted small">Live Realtime sync • {session.user.email}</p>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className={`btn ${chimeReady ? "btn-green" : "btn-amber"}`}
              onClick={() => setChimeReady(unlockOrderChime())}
            >
              {chimeReady ? "🔔 Order Chime Active" : "🔇 Enable Order Chime"}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => supabase.auth.signOut()}>
              Sign Out
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-box">
            <span className="muted small">Food Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Room Bookings</span>
            <strong>{bookings.length}</strong>
          </div>
          <div className="kpi-box">
            <span className="muted small">Confirmed Paid Sales</span>
            <strong>KES {paidSales.toLocaleString()}</strong>
          </div>
        </div>
      </section>

      <section className="card no-print">
        <h3>Live Food Orders</h3>
        {orders.length === 0 ? (
          <p className="muted small">No orders yet.</p>
        ) : (
          <div className="tracker-list">
            {orders.map((o) => (
              <div key={o.id} className="tracker-row">
                <div>
                  <strong>{o.order_code}</strong> • Room/Table {o.room_or_table} ({o.customer_name} • {o.phone})
                  <div>{(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
                  <div className="muted small">
                    KES {o.total_amount.toLocaleString()} • {o.payment_method} ({o.payment_status})
                    {o.mpesa_code ? ` • Code: ${o.mpesa_code}` : ""}
                  </div>
                </div>
                <div className="stack" style={{ gap: 6, alignItems: "flex-end" }}>
                  <div className="btn-group">
                    {["Pending", "Preparing", "Delivered"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`chip ${o.order_status === st ? "chip-active" : ""}`}
                        onClick={() => updateOrder(o.id, { order_status: st })}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`btn ${o.payment_status === "Paid" ? "btn-green" : "btn-outline"}`}
                    onClick={() =>
                      updateOrder(o.id, {
                        payment_status: o.payment_status === "Paid" ? "Unpaid" : "Paid",
                      })
                    }
                  >
                    {o.payment_status === "Paid" ? "✓ Paid" : "Mark as Paid"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card no-print">
        <h3>Live Room Bookings</h3>
        {bookings.length === 0 ? (
          <p className="muted small">No room bookings yet.</p>
        ) : (
          <div className="tracker-list">
            {bookings.map((b) => (
              <div key={b.id} className="tracker-row">
                <div>
                  <strong>{b.booking_code}</strong> • Room {b.room_number} ({b.customer_name} • {b.phone})
                  <div className="muted small">
                    {b.check_in} → {b.check_out} ({b.nights} nights) • KES {b.total_amount.toLocaleString()}
                    {b.mpesa_code ? ` • Code: ${b.mpesa_code}` : ""}
                  </div>
                </div>
                <div className="btn-group">
                  {["Unpaid", "Paid", "Cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${b.payment_status === st ? "chip-active" : ""}`}
                      onClick={() => updateBookingPayment(b.id, st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card no-print">
        <h3>Housekeeping Queue</h3>
        <div className="tracker-list">
          {requests.map((r) => (
            <div key={r.id} className="tracker-row">
              <div>
                <strong>Room {r.room_number}</strong> • {r.service}
                {r.details && <div className="muted small">{r.details}</div>}
              </div>
              <div className="btn-group">
                {["Pending", "In Progress", "Done"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`chip ${r.status === st ? "chip-active" : ""}`}
                    onClick={() => updateHkStatus(r.id, st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card no-print">
        <h3>Menu Stock Controls</h3>
        <div className="tracker-list">
          {menu.map((item) => (
            <div key={item.id} className="tracker-row">
              <div><strong>{item.name}</strong> • KES {item.price.toLocaleString()}</div>
              <button
                type="button"
                className={`btn ${item.is_available ? "btn-green" : "btn-red"}`}
                onClick={() => toggleMenuItem(item)}
              >
                {item.is_available ? "In Stock" : "Out of Stock"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card no-print">
        <h3>Room Status Controls</h3>
        <div className="tracker-list">
          {rooms.map((r) => (
            <div key={r.id} className="tracker-row">
              <strong>Room {r.room_number} ({r.type})</strong>
              <div className="btn-group">
                {["Available", "Occupied", "Cleaning"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`chip ${r.status === st ? "chip-active" : ""}`}
                    onClick={() => updateRoomStatus(r.id, st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card printable-qr-section">
        <div className="card-head no-print">
          <div>
            <h3>Printable Bedside QR Tent Card</h3>
            <p className="muted small">Prints directly to the live GitHub Pages room URL</p>
          </div>
          <div className="inline-copy">
            <input value={qrRoom} onChange={(e) => setQrRoom(e.target.value)} style={{ width: 90 }} />
            <button type="button" className="btn btn-amber" onClick={() => window.print()}>
              Print QR Card
            </button>
          </div>
        </div>

        <div className="tent-card">
          <div className="tent-brand">🍽️ {HOTEL_CONFIG.name.toUpperCase()}</div>
          <div className="tent-room">ROOM {qrRoom || "101"}</div>
          <p className="tent-sub">Scan for Free Wi-Fi, Room Service, Bookings & Housekeeping</p>
          <QrBox value={roomQrUrl} size={190} />
          <div className="tent-footer">
            Wi-Fi: <strong>{HOTEL_CONFIG.wifiSsid}</strong> • Pass: <strong>{HOTEL_CONFIG.wifiPass}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
