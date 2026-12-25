import { useState } from "react";
import { getPaymentSummary } from "../data/demoStore";

export default function RoomsTab({ config, rooms, bookings, onCreateBooking }) {
  const payment = config.payment || {};
  const paymentSummary = getPaymentSummary(payment);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [mpesaCode, setMpesaCode] = useState("");
  const [checkIn, setCheckIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOut, setCheckOut] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const nights = Math.max(
    0,
    Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000)
  );

  function handleBook(e) {
    e.preventDefault();
    if (!selectedRoom || nights < 1) {
      setFeedback({ type: "err", text: "Check-out date must be after check-in date." });
      return;
    }

    const overlap = bookings.some(
      (b) =>
        b.roomId === selectedRoom.id &&
        b.paymentStatus !== "Cancelled" &&
        b.checkIn < checkOut &&
        b.checkOut > checkIn
    );
    if (overlap) {
      setFeedback({
        type: "err",
        text: `Room ${selectedRoom.roomNumber} is already booked for those dates. Pick another room or dates.`,
      });
      return;
    }

    const cleanCode = mpesaCode.trim().toUpperCase();
    const booking = {
      id: "BK-" + Math.floor(1000 + Math.random() * 9000),
      roomId: selectedRoom.id,
      roomNumber: selectedRoom.roomNumber,
      roomType: selectedRoom.type,
      customerName: customerName.trim(),
      phone: phone.trim(),
      checkIn,
      checkOut,
      nights,
      totalKes: nights * selectedRoom.pricePerNight,
      paymentMethod: payment.mpesaEnabled
        ? payment.mpesaType === "paybill"
          ? "M-Pesa Paybill"
          : "M-Pesa Till"
        : "Reception",
      mpesaCode: payment.mpesaEnabled ? cleanCode : "",
      paymentStatus:
        payment.mpesaEnabled && cleanCode.length >= 6
          ? "Pending Verification"
          : "Unpaid",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onCreateBooking(booking);
    setSelectedRoom(null);
    setCustomerName("");
    setPhone("");
    setMpesaCode("");
    setFeedback({
      type: "ok",
      text: `Booking ${booking.id} saved for Room ${booking.roomNumber} (${booking.nights} night(s), KES ${booking.totalKes.toLocaleString()})!`,
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-ink sm:text-2xl">
              Executive Suites & Guest Rooms
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Instant availability with built-in date-overlap protection
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-mpesa/15 px-3.5 py-1.5 text-xs font-bold text-mpesa">
            {paymentSummary}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface-soft/50 p-4 transition hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">Room {r.roomNumber}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      r.status === "Available"
                        ? "bg-mpesa/15 text-mpesa"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-ink-muted">{r.type} Suite</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <div>
                  <span className="text-base font-extrabold tabular-nums text-ink">
                    KES {Number(r.pricePerNight).toLocaleString()}
                  </span>
                  <span className="text-xs text-ink-muted"> / night</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoom(r);
                    setFeedback({ type: "", text: "" });
                  }}
                  className="min-h-[38px] cursor-pointer rounded-xl bg-accent px-4 py-1.5 text-sm font-bold text-accent-ink transition hover:opacity-90"
                >
                  Book Room
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {feedback.text && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
            feedback.type === "ok"
              ? "bg-mpesa/15 text-mpesa"
              : "bg-red-500/15 text-red-600"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {selectedRoom && (
        <form
          onSubmit={handleBook}
          className="space-y-4 rounded-3xl border-2 border-accent bg-surface p-5 shadow-md sm:p-6"
        >
          <h3 className="text-lg font-bold text-ink">
            Reserve Room {selectedRoom.roomNumber} ({selectedRoom.type})
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-ink-muted">
              Check-In Date
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-muted">
              Check-Out Date
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-muted">
              Guest Full Name
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Peter Kamau"
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </label>
            <label className="block text-xs font-semibold text-ink-muted">
              Phone Number
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712345678"
                required
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
              />
            </label>
          </div>

          {payment.mpesaEnabled ? (
            <label className="block text-xs font-semibold text-ink-muted">
              M-Pesa Deposit Code (Optional — {paymentSummary})
              <input
                value={mpesaCode}
                onChange={(e) => setMpesaCode(e.target.value)}
                placeholder={
                  payment.mpesaType === "paybill"
                    ? `Paybill ${payment.mpesaNumber}, Acc ${payment.mpesaAccountRef || selectedRoom.roomNumber}`
                    : `Till ${payment.mpesaNumber} — enter confirmation code`
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm uppercase text-ink"
              />
            </label>
          ) : (
            <p className="rounded-xl bg-surface-soft px-3.5 py-2.5 text-xs text-ink-muted">
              Payment accepted at reception ({paymentSummary}).
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <div className="text-xs text-ink-muted">
                {nights} night(s) × KES {selectedRoom.pricePerNight.toLocaleString()}
              </div>
              <div className="font-display text-2xl font-extrabold tabular-nums text-accent">
                KES {(nights * selectedRoom.pricePerNight).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-line px-4 text-sm font-semibold text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={nights < 1}
                className="min-h-[44px] cursor-pointer rounded-xl bg-mpesa px-5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-40"
              >
                Confirm Booking
              </button>
            </div>
          </div>
        </form>
      )}

      {bookings.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-ink">Recent Room Reservations</h3>
          <div className="mt-3 space-y-2.5">
            {bookings.slice(0, 5).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft p-3.5"
              >
                <div>
                  <div className="text-sm font-bold text-ink">
                    {b.id} • Room {b.roomNumber} ({b.checkIn} → {b.checkOut})
                  </div>
                  <div className="text-xs text-ink-muted tabular-nums">
                    {b.customerName} • KES {b.totalKes.toLocaleString()}
                    {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    b.paymentStatus === "Paid"
                      ? "bg-mpesa/15 text-mpesa"
                      : "bg-accent/15 text-accent"
                  }`}
                >
                  {b.paymentStatus}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}