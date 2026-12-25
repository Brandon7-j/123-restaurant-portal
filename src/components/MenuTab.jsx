import { useState } from "react";

const CATEGORIES = ["All", "Breakfast", "Grill & Mains", "Drinks"];

export default function MenuTab({ config, menu, room, onPlaceOrder, roomOrders }) {
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("M-Pesa Till");
  const [mpesaCode, setMpesaCode] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");

  function changeQty(id, delta) {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  }

  const cartLines = Object.entries(cart)
    .map(([id, qty]) => {
      const item = menu.find((m) => m.id === id && m.available);
      return item ? { ...item, qty } : null;
    })
    .filter(Boolean);

  const totalKes = cartLines.reduce((sum, l) => sum + l.price * l.qty, 0);

  function submitOrder(e, openWhatsApp = false) {
    if (e) e.preventDefault();
    if (!cartLines.length) return;

    const cleanCode = mpesaCode.trim().toUpperCase();
    const order = {
      id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
      room,
      customerName: customerName.trim() || `Room ${room} Guest`,
      phone: phone.trim() || "Walk-in / Room",
      items: cartLines.map((l) => ({ name: l.name, qty: l.qty, price: l.price })),
      totalKes,
      paymentMethod,
      mpesaCode: paymentMethod === "M-Pesa Till" ? cleanCode : "",
      paymentStatus:
        paymentMethod === "M-Pesa Till" && cleanCode.length >= 6
          ? "Pending Verification"
          : "Unpaid",
      orderStatus: "Pending",
      note: note.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onPlaceOrder(order);
    setCart({});
    setMpesaCode("");
    setNote("");
    setNotice(`Order ${order.id} sent to ${config.name} Kitchen for Room ${room}!`);
    setTimeout(() => setNotice(""), 4500);

    if (openWhatsApp) {
      const summary = order.items.map((i) => `${i.qty}x ${i.name}`).join(", ");
      const msg = `Hello ${config.name}! Room/Table ${room} Order (${order.id}): ${summary}. Total: KES ${totalKes.toLocaleString()} via ${paymentMethod}.${order.mpesaCode ? ` M-Pesa: ${order.mpesaCode}.` : ""}${order.note ? ` Note: ${order.note}` : ""}`;
      window.open(
        `https://wa.me/${config.whatsappPhone}?text=${encodeURIComponent(msg)}`,
        "_blank"
      );
    }
  }

  const visible = category === "All" ? menu : menu.filter((m) => m.category === category);

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{config.name} Room-Service Menu</h2>
            <p className="muted small">Freshly prepared and delivered to Room / Table {room}</p>
          </div>
          <span className="pill pill-amber">M-Pesa Till: {config.mpesaTill}</span>
        </div>

        <div className="chip-row">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? "chip-active" : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="menu-list">
          {visible.map((item) => {
            const qty = cart[item.id] || 0;
            return (
              <article key={item.id} className="menu-item" style={{ opacity: item.available ? 1 : 0.55 }}>
                <div>
                  <div className="menu-title-row">
                    <h3>{item.name}</h3>
                    {item.popular && <span className="badge-hot">House Favorite</span>}
                    {!item.available && <span className="pill status-pending">Out of Stock</span>}
                  </div>
                  <p className="muted small">{item.desc}</p>
                  <p className="meta">
                    <strong>KES {Number(item.price).toLocaleString()}</strong> • ~{item.prepMins} mins
                  </p>
                </div>

                <div className="qty-box">
                  {!item.available ? null : qty > 0 ? (
                    <>
                      <button type="button" className="qty-btn" onClick={() => changeQty(item.id, -1)}>−</button>
                      <span className="qty-num">{qty}</span>
                      <button type="button" className="qty-btn" onClick={() => changeQty(item.id, 1)}>+</button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-outline" onClick={() => changeQty(item.id, 1)}>
                      + Add
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {notice && <div className="alert-success">{notice}</div>}

      {cartLines.length > 0 && (
        <form onSubmit={(e) => submitOrder(e, false)} className="card cart-card stack">
          <h3>Your Tray — Room {room} ({cartLines.reduce((s, l) => s + l.qty, 0)} items)</h3>
          <ul className="cart-lines">
            {cartLines.map((l) => (
              <li key={l.id}>
                <span>{l.qty} × {l.name}</span>
                <strong>KES {(l.qty * l.price).toLocaleString()}</strong>
              </li>
            ))}
          </ul>

          <div className="form-grid">
            <label>
              Guest Name
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g., Mary Wanjiku" />
            </label>
            <label>
              Phone Number
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712345678" />
            </label>
            <label>
              Payment Method
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="M-Pesa Till">M-Pesa Buy Goods (Till {config.mpesaTill})</option>
                <option value="Room Bill">Charge to Room {room} Bill</option>
                <option value="Cash">Cash on Delivery</option>
              </select>
            </label>
            {paymentMethod === "M-Pesa Till" ? (
              <label>
                M-Pesa Code (Optional)
                <input value={mpesaCode} onChange={(e) => setMpesaCode(e.target.value)} placeholder="e.g., SLK8X291QA" />
              </label>
            ) : (
              <label>
                Kitchen Note (Optional)
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Less spice, extra gravy" />
              </label>
            )}
          </div>

          {paymentMethod === "M-Pesa Till" && (
            <label>
              Kitchen Note (Optional)
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Deliver at 7:30 AM" />
            </label>
          )}

          <div className="cart-footer">
            <div>
              <span className="muted small">Total Payable</span>
              <div className="total-price">KES {totalKes.toLocaleString()}</div>
            </div>
            <div className="btn-group">
              <button type="submit" className="btn btn-amber">Place Order</button>
              <button type="button" className="btn btn-green" onClick={() => submitOrder(null, true)}>
                Order + WhatsApp
              </button>
            </div>
          </div>
        </form>
      )}

      {roomOrders.length > 0 && (
        <section className="card">
          <h3>Active Orders — Room {room}</h3>
          <div className="tracker-list">
            {roomOrders.map((o) => (
              <div key={o.id} className="tracker-row">
                <div>
                  <strong>{o.id}</strong> • {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                  <div className="muted small">
                    KES {o.totalKes.toLocaleString()} • {o.paymentMethod} ({o.paymentStatus}) • {o.createdAt}
                  </div>
                </div>
                <span className={`pill status-${o.orderStatus.toLowerCase()}`}>{o.orderStatus}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
