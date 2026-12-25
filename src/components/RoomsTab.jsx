import { useState } from "react";

export default function RoomsTab({ config, rooms, bookings, onCreateBooking }) {
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [mpesaCode, setMpesaCode] = useState("");
  const [checkIn, setCheckIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOut, setCheckOut] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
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
      mpesaCode: cleanCode,
      paymentStatus: cleanCode.length >= 6 ? "Pending Verification" : "Unpaid",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    onCreateBooking(booking);
    setSelectedRoom(null);
    setCustomerName("");
    setPhone("");
    setMpesaCode("");
    setFeedback({
      type: "ok",
      text: `Booking ${booking.id} confirmed for Room ${booking.roomNumber} (${booking.nights} night(s), KES ${booking.totalKes.toLocaleString()})!`,
    });
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Book a Room at {config.name}</h2>
            <p className="muted small">Live availability with automatic double-booking check</p>
          </div>
          <span className="pill pill-amber">Till: {config.mpesaTill}</span>
        </div>

        <div className="menu-list">
          {rooms.map((r) => (
            <div key={r.id} className="menu-item">
              <div>
                <div className="menu-title-row">
                  <h3>Room {r.roomNumber} ({r.type})</h3>
                  <span className={`pill ${r.status === "Available" ? "pill-green" : "status-pending"}`}>
                    {r.status}
                  </span>
                </div>
                <p className="meta">
                  <strong>KES {Number(r.pricePerNight).toLocaleString()}</strong> / night
                </p>
              </div>
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => {
                  setSelectedRoom(r);
                  setFeedback({ type: "", text: "" });
                }}
              >
                Book Dates
              </button>
            </div>
          ))}
        </div>
      </section>

      {feedback.text && (
        <div className={feedback.type === "ok" ? "alert-success" : "card err-text"}>
          {feedback.text}
        </div>
      )}

      {selectedRoom && (
        <form onSubmit={handleBook} className="card cart-card stack">
          <h3>Reserve Room {selectedRoom.roomNumber} ({selectedRoom.type})</h3>
          <div className="form-grid">
            <label>
              Check-In Date
              <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required />
            </label>
            <label>
              Check-Out Date
              <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
            </label>
            <label>
              Guest Full Name
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g., Peter Kamau" required />
            </label>
            <label>
              Phone Number
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712345678" required />
            </label>
          </div>

          <label>
            M-Pesa Deposit Code (Optional — or pay at reception)
            <input value={mpesaCode} onChange={(e) => setMpesaCode(e.target.value)} placeholder={`Pay to Till ${config.mpesaTill} & enter code`} />
          </label>

          <div className="cart-footer">
            <div>
              <span className="muted small">{nights} night(s) × KES {selectedRoom.pricePerNight.toLocaleString()}</span>
              <div className="total-price">KES {(nights * selectedRoom.pricePerNight).toLocaleString()}</div>
            </div>
            <div className="btn-group">
              <button type="button" className="btn btn-outline" onClick={() => setSelectedRoom(null)}>Cancel</button>
              <button type="submit" className="btn btn-green" disabled={nights < 1}>Confirm Booking</button>
            </div>
          </div>
        </form>
      )}

      {bookings.length > 0 && (
        <section className="card">
          <h3>Recent Room Reservations</h3>
          <div className="tracker-list">
            {bookings.slice(0, 5).map((b) => (
              <div key={b.id} className="tracker-row">
                <div>
                  <strong>{b.id}</strong> • Room {b.roomNumber} ({b.checkIn} → {b.checkOut})
                  <div className="muted small">
                    {b.customerName} • KES {b.totalKes.toLocaleString()}
                    {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                  </div>
                </div>
                <span className={`pill status-${b.paymentStatus.toLowerCase().replace(/\s+/g, "-")}`}>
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
