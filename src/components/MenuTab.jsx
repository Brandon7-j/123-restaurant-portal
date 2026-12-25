import { useEffect, useState } from "react";
import { getEnabledPaymentOptions, getPaymentSummary } from "../data/demoStore";

const CATEGORIES = ["All", "Breakfast", "Grill & Mains", "Drinks"];

export default function MenuTab({ config, menu, room, onPlaceOrder, roomOrders }) {
  const payment = config.payment || {};
  const paymentOptions = getEnabledPaymentOptions(payment, room);
  const paymentSummary = getPaymentSummary(payment);

  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    paymentOptions[0]?.value || "Room Bill"
  );
  const [mpesaCode, setMpesaCode] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [payErr, setPayErr] = useState("");

  useEffect(() => {
    if (!paymentOptions.length) return;
    if (!paymentOptions.some((o) => o.value === paymentMethod)) {
      setPaymentMethod(paymentOptions[0].value);
    }
  }, [paymentOptions, paymentMethod]);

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

  const itemCount = cartLines.reduce((s, l) => s + l.qty, 0);
  const totalKes = cartLines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const selectedIsMpesa =
    paymentMethod === "M-Pesa Till" || paymentMethod === "M-Pesa Paybill";

  function submitOrder(e, openWhatsApp = false) {
    if (e) e.preventDefault();
    if (!cartLines.length || !paymentOptions.length) return;
    setPayErr("");

    const cleanCode = mpesaCode.trim().toUpperCase();
    if (selectedIsMpesa && payment.requireMpesaCode && cleanCode.length < 6) {
      setPayErr("Please enter your M-Pesa confirmation code to complete this order.");
      return;
    }

    const order = {
      id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
      room,
      customerName: customerName.trim() || `Room ${room} Guest`,
      phone: phone.trim() || "Room Guest",
      items: cartLines.map((l) => ({ name: l.name, qty: l.qty, price: l.price })),
      totalKes,
      paymentMethod,
      mpesaCode: selectedIsMpesa ? cleanCode : "",
      paymentStatus:
        selectedIsMpesa && cleanCode.length >= 6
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="space-y-5 lg:col-span-8">
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ink sm:text-2xl">
                {config.name} Menu
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Freshly prepared & delivered hot to Room / Table <strong>{room}</strong>
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-mpesa/15 px-3.5 py-1.5 text-xs font-bold text-mpesa">
              {paymentSummary}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  category === cat
                    ? "bg-brand text-brand-ink shadow-sm"
                    : "border border-line bg-surface-soft text-ink hover:opacity-85"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {visible.map((item) => {
              const qty = cart[item.id] || 0;
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-xs transition hover:shadow-md ${
                    !item.available ? "opacity-55" : ""
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        {item.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.popular && (
                          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                            Chef's Favorite
                          </span>
                        )}
                        {!item.available && (
                          <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-600">
                            Sold Out
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-ink">{item.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <div>
                      <div className="text-base font-extrabold tabular-nums text-ink">
                        KES {Number(item.price).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-ink-muted">~{item.prepMins} mins</div>
                    </div>

                    {!item.available ? null : qty > 0 ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, -1)}
                          className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-line bg-surface-soft text-lg font-bold text-ink"
                        >
                          −
                        </button>
                        <span className="min-w-[22px] text-center text-sm font-bold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl bg-accent text-lg font-bold text-accent-ink"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => changeQty(item.id, 1)}
                        className="min-h-[38px] cursor-pointer rounded-xl bg-accent px-4 py-1.5 text-sm font-bold text-accent-ink shadow-xs transition hover:opacity-90 active:scale-95"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {roomOrders.length > 0 && (
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-bold text-ink">Active Orders — Room {room}</h3>
            <div className="mt-3 space-y-3">
              {roomOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft p-3.5"
                >
                  <div>
                    <div className="text-sm font-bold text-ink">
                      {o.id} • {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-muted tabular-nums">
                      KES {o.totalKes.toLocaleString()} • {o.paymentMethod} ({o.paymentStatus}) •{" "}
                      {o.createdAt}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      o.orderStatus === "Delivered"
                        ? "bg-mpesa/15 text-mpesa"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {o.orderStatus}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4">
        {notice && (
          <div className="rounded-2xl bg-mpesa px-4 py-3 text-sm font-semibold text-white shadow-md">
            ✓ {notice}
          </div>
        )}

        <form
          onSubmit={(e) => submitOrder(e, false)}
          className="rounded-3xl border-2 border-accent/60 bg-surface p-5 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-ink">Room {room} Tray</h3>
            <span className="rounded-full bg-surface-soft px-3 py-1 text-xs font-bold text-ink">
              {itemCount} item{itemCount === 1 ? "" : "s"}
            </span>
          </div>

          {cartLines.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface-soft/60 px-4 py-8 text-center">
              <p className="text-sm font-medium text-ink-muted">Your order tray is empty.</p>
              <p className="mt-1 text-xs text-ink-muted">
                Tap <strong>+ Add</strong> on any breakfast, grill, or drink item to begin.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <ul className="space-y-2 border-b border-line pb-3 text-sm">
                {cartLines.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2">
                    <span className="text-ink">
                      <strong>{l.qty}×</strong> {l.name}
                    </span>
                    <strong className="tabular-nums text-ink">
                      KES {(l.qty * l.price).toLocaleString()}
                    </strong>
                  </li>
                ))}
              </ul>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-ink-muted">
                  Guest Name
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Mary Wanjiku"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-ink-muted">
                  Phone Number
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-ink-muted">
                  Payment Method
                  <select
                    value={paymentMethod}
                    onChange={(e) => {
                      setPaymentMethod(e.target.value);
                      setPayErr("");
                    }}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    {paymentOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedIsMpesa && (
                  <div className="space-y-2 rounded-xl border border-mpesa/30 bg-mpesa/10 p-3 text-xs text-ink">
                    {payment.mpesaType === "paybill" ? (
                      <div>
                        <strong>M-Pesa Paybill:</strong> {payment.mpesaNumber}
                        <br />
                        <strong>Account No:</strong> {payment.mpesaAccountRef || `Room ${room}`}
                        {payment.mpesaAccountName && (
                          <>
                            <br />
                            <strong>Name:</strong> {payment.mpesaAccountName}
                          </>
                        )}
                      </div>
                    ) : (
                      <div>
                        <strong>Buy Goods Till:</strong> {payment.mpesaNumber}
                        {payment.mpesaAccountName && (
                          <>
                            <br />
                            <strong>Name:</strong> {payment.mpesaAccountName}
                          </>
                        )}
                      </div>
                    )}

                    <label className="block font-semibold text-ink-muted">
                      M-Pesa Code ({payment.requireMpesaCode ? "Required" : "Optional"})
                      <input
                        value={mpesaCode}
                        onChange={(e) => {
                          setMpesaCode(e.target.value);
                          setPayErr("");
                        }}
                        placeholder="e.g., SLK8X291QA"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-line bg-surface px-3 text-sm uppercase text-ink focus:border-mpesa focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                <label className="block text-xs font-semibold text-ink-muted">
                  Kitchen Note (Optional)
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g., Less spice, deliver at 7:30 AM"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </label>
              </div>

              {payErr && <p className="text-xs font-semibold text-red-600">{payErr}</p>}

              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="text-xs font-semibold text-ink-muted">Total Payable</span>
                <span className="font-display text-2xl font-extrabold tabular-nums text-accent">
                  KES {totalKes.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="submit"
                  className="min-h-[46px] w-full cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-accent-ink shadow-sm transition hover:opacity-90 active:scale-[0.99]"
                >
                  Order Now (Send to Kitchen)
                </button>
                <button
                  type="button"
                  onClick={() => submitOrder(null, true)}
                  className="min-h-[46px] w-full cursor-pointer rounded-xl bg-mpesa px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 active:scale-[0.99]"
                >
                  Send Order via WhatsApp
                </button>
              </div>
            </div>
          )}
        </form>
      </aside>
    </div>
  );
}