import { useState } from "react";

export default function RoomsPanel({
  isOwner,
  rooms,
  bookings,
  onAddRoom,
  onUpdateRoomPrice,
  onDeleteRoom,
  onUpdateRoomStatus,
  onUpdateBookingPayment,
  onLogOwnerAction,
  onNotify,
}) {
  const [newRoomNum, setNewRoomNum] = useState("");
  const [newRoomType, setNewRoomType] = useState("Single");
  const [newRoomRate, setNewRoomRate] = useState("");
  const [newRoomImg, setNewRoomImg] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");

  function handleAddRoom(e) {
    e.preventDefault();
    if (!isOwner) return;
    const num = newRoomNum.trim();
    const rate = Number(newRoomRate);
    if (!num || !rate || rate <= 0) return;
    if (rooms.some((r) => r.roomNumber.toLowerCase() === num.toLowerCase())) {
      onNotify(`Room ${num} already exists`);
      return;
    }
    onAddRoom({
      id: "rm-" + Date.now(),
      roomNumber: num,
      type: newRoomType,
      pricePerNight: rate,
      status: "Available",
      imageUrl: newRoomImg.trim(),
    });
    onLogOwnerAction("Room Added", `Room ${num} (${newRoomType}, KES ${rate.toLocaleString()}/night)`);
    onNotify(`Added Room ${num}`);
    setNewRoomNum("");
    setNewRoomRate("");
    setNewRoomImg("");
  }

  return (
    <div className="no-print space-y-6">
      {isOwner && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-ink">Add Room / Suite (Owner Only)</h3>
          <form onSubmit={handleAddRoom} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              value={newRoomNum}
              onChange={(e) => setNewRoomNum(e.target.value)}
              placeholder="Room # (e.g., 202)"
              required
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
            />
            <select
              value={newRoomType}
              onChange={(e) => setNewRoomType(e.target.value)}
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
            >
              <option value="Single">Single</option>
              <option value="Double">Double</option>
              <option value="VIP Suite">VIP Suite</option>
              <option value="Executive">Executive</option>
            </select>
            <input
              type="number"
              inputMode="numeric"
              min="500"
              value={newRoomRate}
              onChange={(e) => setNewRoomRate(e.target.value)}
              placeholder="Rate / Night (KES)"
              required
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
            />
            <input
              type="url"
              value={newRoomImg}
              onChange={(e) => setNewRoomImg(e.target.value)}
              placeholder="Photo URL (optional)"
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
            />
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
            >
              + Add Room
            </button>
          </form>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">
          {isOwner ? "Live Room Status Board" : "Room Status Board (Read-Only)"}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r) => (
            <div
              key={r.id}
              className="space-y-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-base text-ink">Room {r.roomNumber}</strong>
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

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>{r.type}</span>
                {isOwner ? (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
                    <button
                      type="button"
                      aria-label={`Decrease Room ${r.roomNumber} rate by 200`}
                      onClick={() => {
                        const next = Math.max(500, r.pricePerNight - 200);
                        onUpdateRoomPrice(r.id, next);
                        onLogOwnerAction(
                          "Room Rate",
                          `Room ${r.roomNumber} → KES ${next.toLocaleString()}`
                        );
                      }}
                      className="h-6 w-6 cursor-pointer rounded bg-surface-soft font-bold text-ink"
                    >
                      −
                    </button>
                    <strong className="px-1 tabular-nums text-ink">
                      KES {r.pricePerNight.toLocaleString()}
                    </strong>
                    <button
                      type="button"
                      aria-label={`Increase Room ${r.roomNumber} rate by 200`}
                      onClick={() => {
                        const next = r.pricePerNight + 200;
                        onUpdateRoomPrice(r.id, next);
                        onLogOwnerAction(
                          "Room Rate",
                          `Room ${r.roomNumber} → KES ${next.toLocaleString()}`
                        );
                      }}
                      className="h-6 w-6 cursor-pointer rounded bg-surface-soft font-bold text-ink"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <strong className="tabular-nums text-ink">
                    KES {r.pricePerNight.toLocaleString()}/night
                  </strong>
                )}
              </div>

              {isOwner && (
                <>
                  <div className="grid grid-cols-3 gap-1.5">
                    {["Available", "Occupied", "Cleaning"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          onUpdateRoomStatus(r.id, st);
                          onLogOwnerAction("Room Status", `Room ${r.roomNumber} → ${st}`);
                          onNotify(`Room ${r.roomNumber} → ${st}`);
                        }}
                        className={`min-h-[34px] cursor-pointer rounded-lg text-[11px] font-bold transition ${
                          r.status === st
                            ? "bg-brand text-brand-ink"
                            : "border border-line bg-surface text-ink-muted"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {confirmDeleteId === r.id ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRoom(r.id);
                          setConfirmDeleteId("");
                          onLogOwnerAction("Room Removed", `Room ${r.roomNumber}`);
                          onNotify(`Removed Room ${r.roomNumber}`);
                        }}
                        className="flex-1 cursor-pointer rounded-lg bg-red-600 py-1.5 text-[11px] font-bold text-white"
                      >
                        Confirm Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId("")}
                        className="flex-1 cursor-pointer rounded-lg border border-line bg-surface py-1.5 text-[11px] font-semibold text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(r.id)}
                      className="w-full cursor-pointer rounded-lg border border-red-500/30 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-500/10"
                    >
                      Remove Room
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Room Reservations ({bookings.length})</h3>
        {bookings.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No reservations yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
              >
                <div>
                  <div className="text-sm font-bold text-ink">
                    {b.id} • Room {b.roomNumber} ({b.customerName} • {b.phone})
                  </div>
                  <div className="text-xs text-ink-muted tabular-nums">
                    {b.checkIn} → {b.checkOut} ({b.nights} night(s)) • KES{" "}
                    {b.totalKes.toLocaleString()}
                    {b.mpesaCode ? ` • Code: ${b.mpesaCode}` : ""}
                  </div>
                </div>

                {isOwner ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = b.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                        onUpdateBookingPayment(b.id, next);
                        onLogOwnerAction("Booking Payment", `${b.id} → ${next}`);
                        onNotify(`Booking ${b.id} marked ${next}`);
                      }}
                      className={`min-h-[38px] cursor-pointer rounded-xl px-3.5 text-xs font-bold ${
                        b.paymentStatus === "Paid"
                          ? "bg-mpesa text-white"
                          : "bg-accent text-accent-ink"
                      }`}
                    >
                      {b.paymentStatus === "Paid" ? "Undo Paid" : "Mark Paid"}
                    </button>
                    {b.paymentStatus !== "Cancelled" && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBookingPayment(b.id, "Cancelled");
                          onLogOwnerAction("Booking Cancelled", `${b.id} (Room ${b.roomNumber})`);
                          onNotify(`Booking ${b.id} cancelled`);
                        }}
                        className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      b.paymentStatus === "Paid"
                        ? "bg-mpesa/15 text-mpesa"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {b.paymentStatus}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}