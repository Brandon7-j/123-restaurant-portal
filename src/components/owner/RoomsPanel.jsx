import { useState } from "react";
import ImagePickerField from "./ImagePickerField";

const EMPTY_ROOM = {
  roomNumber: "",
  type: "Single",
  desc: "",
  pricePerNight: "",
  imageUrl: "",
};

export default function RoomsPanel({
  isOwner,
  rooms,
  bookings,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  onUpdateBooking,
  onDeleteBooking,
  onLogOwnerAction,
  onNotify,
}) {
  const [addForm, setAddForm] = useState(EMPTY_ROOM);
  const [editingRoomId, setEditingRoomId] = useState("");
  const [roomDraft, setRoomDraft] = useState(null);
  const [confirmRoomDelId, setConfirmRoomDelId] = useState("");

  const [editingBkId, setEditingBkId] = useState("");
  const [bkDraft, setBkDraft] = useState(null);
  const [confirmBkDelId, setConfirmBkDelId] = useState("");

  function handleAddRoom(e) {
    e.preventDefault();
    if (!isOwner) return;
    const num = addForm.roomNumber.trim();
    const rate = Number(addForm.pricePerNight);
    if (!num || !rate || rate <= 0) return;
    if (rooms.some((r) => r.roomNumber.toLowerCase() === num.toLowerCase())) {
      onNotify(`Room ${num} already exists`);
      return;
    }
    onAddRoom({
      id: "rm-" + Date.now(),
      roomNumber: num,
      type: addForm.type,
      desc: addForm.desc.trim(),
      pricePerNight: rate,
      status: "Available",
      imageUrl: addForm.imageUrl.trim(),
    });
    onLogOwnerAction("Room Added", `Room ${num} (${addForm.type}, KES ${rate.toLocaleString()}/night)`);
    onNotify(`Added Room ${num}`);
    setAddForm(EMPTY_ROOM);
  }

  function startEditRoom(r) {
    setEditingRoomId(r.id);
    setConfirmRoomDelId("");
    setRoomDraft({
      roomNumber: r.roomNumber || "",
      type: r.type || "Single",
      desc: r.desc || "",
      pricePerNight: String(r.pricePerNight || 2500),
      status: r.status || "Available",
      imageUrl: r.imageUrl || "",
    });
  }

  function saveEditRoom(e) {
    e.preventDefault();
    if (!isOwner || !editingRoomId || !roomDraft?.roomNumber.trim()) return;
    const rate = Number(roomDraft.pricePerNight);
    if (!rate || rate <= 0) return;
    onUpdateRoom(editingRoomId, {
      roomNumber: roomDraft.roomNumber.trim(),
      type: roomDraft.type,
      desc: roomDraft.desc.trim(),
      pricePerNight: rate,
      status: roomDraft.status,
      imageUrl: roomDraft.imageUrl.trim(),
    });
    onLogOwnerAction("Room Edited", `Room ${roomDraft.roomNumber.trim()} (KES ${rate.toLocaleString()})`);
    onNotify(`Saved Room ${roomDraft.roomNumber.trim()}`);
    setEditingRoomId("");
    setRoomDraft(null);
  }

  function startEditBooking(b) {
    setEditingBkId(b.id);
    setConfirmBkDelId("");
    setBkDraft({
      customerName: b.customerName || "",
      phone: b.phone || "",
      mpesaCode: b.mpesaCode || "",
      paymentStatus: b.paymentStatus || "Unpaid",
    });
  }

  function saveEditBooking(e) {
    e.preventDefault();
    if (!isOwner || !editingBkId || !bkDraft) return;
    onUpdateBooking(editingBkId, {
      customerName: bkDraft.customerName.trim() || "Guest",
      phone: bkDraft.phone.trim(),
      mpesaCode: bkDraft.mpesaCode.trim().toUpperCase(),
      paymentStatus: bkDraft.paymentStatus,
    });
    onLogOwnerAction("Booking Edited", editingBkId);
    onNotify(`Updated booking ${editingBkId}`);
    setEditingBkId("");
    setBkDraft(null);
  }

  return (
    <div className="no-print space-y-6">
      {isOwner && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-ink">Add Room / Suite with Photo (Owner Only)</h3>
          <form onSubmit={handleAddRoom} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                value={addForm.roomNumber}
                onChange={(e) => setAddForm({ ...addForm, roomNumber: e.target.value })}
                placeholder="Room # (e.g., 202)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
              />
              <select
                value={addForm.type}
                onChange={(e) => setAddForm({ ...addForm, type: e.target.value })}
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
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
                value={addForm.pricePerNight}
                onChange={(e) => setAddForm({ ...addForm, pricePerNight: e.target.value })}
                placeholder="Rate / Night (KES)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
              />
            </div>

            <input
              value={addForm.desc}
              onChange={(e) => setAddForm({ ...addForm, desc: e.target.value })}
              placeholder="Room amenities / description (e.g., King bed, balcony, hot shower & smart TV)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />

            <ImagePickerField
              value={addForm.imageUrl}
              onChange={(url) => setAddForm({ ...addForm, imageUrl: url })}
              label="Room Photo (Upload or paste URL)"
            />

            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink"
            >
              + Add Room
            </button>
          </form>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">
          {isOwner ? "Live Room Status & Full Editor" : "Room Status Board (Read-Only)"}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r) => {
            const isEditing = isOwner && editingRoomId === r.id && roomDraft;
            if (isEditing) {
              return (
                <form
                  key={r.id}
                  onSubmit={saveEditRoom}
                  className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4 sm:col-span-2 lg:col-span-3"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-ink">Editing Room {r.roomNumber}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoomId("");
                        setRoomDraft(null);
                      }}
                      className="cursor-pointer text-xs font-semibold text-ink-muted"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <label className="block text-xs font-semibold text-ink-muted">
                      Room #
                      <input
                        value={roomDraft.roomNumber}
                        onChange={(e) => setRoomDraft({ ...roomDraft, roomNumber: e.target.value })}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted">
                      Type
                      <select
                        value={roomDraft.type}
                        onChange={(e) => setRoomDraft({ ...roomDraft, type: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      >
                        <option value="Single">Single</option>
                        <option value="Double">Double</option>
                        <option value="VIP Suite">VIP Suite</option>
                        <option value="Executive">Executive</option>
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted">
                      Nightly Rate (KES)
                      <input
                        type="number"
                        min="500"
                        value={roomDraft.pricePerNight}
                        onChange={(e) =>
                          setRoomDraft({ ...roomDraft, pricePerNight: e.target.value })
                        }
                        required
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted">
                      Status
                      <select
                        value={roomDraft.status}
                        onChange={(e) => setRoomDraft({ ...roomDraft, status: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      >
                        <option value="Available">Available</option>
                        <option value="Occupied">Occupied</option>
                        <option value="Cleaning">Cleaning</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs font-semibold text-ink-muted">
                    Amenities / Description
                    <input
                      value={roomDraft.desc}
                      onChange={(e) => setRoomDraft({ ...roomDraft, desc: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                    />
                  </label>
                  <ImagePickerField
                    value={roomDraft.imageUrl}
                    onChange={(url) => setRoomDraft({ ...roomDraft, imageUrl: url })}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoomId("");
                        setRoomDraft(null);
                      }}
                      className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="min-h-[38px] cursor-pointer rounded-xl bg-mpesa px-4 text-xs font-bold text-white"
                    >
                      Save Room
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={r.id}
                className="flex flex-col justify-between space-y-3 rounded-2xl border border-line bg-surface-soft/60 p-4"
              >
                <div className="space-y-2">
                  {r.imageUrl && (
                    <img
                      src={r.imageUrl}
                      alt={`Room ${r.roomNumber}`}
                      loading="lazy"
                      className="aspect-[16/9] w-full rounded-xl object-cover"
                    />
                  )}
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
                  {r.desc && <p className="text-xs text-ink-muted">{r.desc}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>{r.type}</span>
                    <strong className="tabular-nums text-ink">
                      KES {r.pricePerNight.toLocaleString()}/night
                    </strong>
                  </div>
                </div>

                {isOwner && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-3 gap-1.5">
                      {["Available", "Occupied", "Cleaning"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            onUpdateRoom(r.id, { status: st });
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

                    {confirmRoomDelId === r.id ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRoom(r.id);
                            setConfirmRoomDelId("");
                            onLogOwnerAction("Room Removed", `Room ${r.roomNumber}`);
                            onNotify(`Removed Room ${r.roomNumber}`);
                          }}
                          className="flex-1 cursor-pointer rounded-lg bg-red-600 py-1.5 text-[11px] font-bold text-white"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRoomDelId("")}
                          className="flex-1 cursor-pointer rounded-lg border border-line bg-surface py-1.5 text-[11px] font-semibold text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditRoom(r)}
                          className="flex-1 cursor-pointer rounded-lg border border-line bg-surface py-1.5 text-[11px] font-bold text-ink"
                        >
                          Edit Room
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRoomDelId(r.id)}
                          className="flex-1 cursor-pointer rounded-lg border border-red-500/30 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-500/10"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Room Reservations ({bookings.length})</h3>
        {bookings.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No reservations yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {bookings.map((b) => {
              const isEditingBk = isOwner && editingBkId === b.id && bkDraft;
              if (isEditingBk) {
                return (
                  <form
                    key={b.id}
                    onSubmit={saveEditBooking}
                    className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4"
                  >
                    <strong className="text-sm text-ink">
                      Editing Booking {b.id} (Room {b.roomNumber})
                    </strong>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <input
                        value={bkDraft.customerName}
                        onChange={(e) => setBkDraft({ ...bkDraft, customerName: e.target.value })}
                        placeholder="Guest Name"
                        className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      />
                      <input
                        value={bkDraft.phone}
                        onChange={(e) => setBkDraft({ ...bkDraft, phone: e.target.value })}
                        placeholder="Phone"
                        className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      />
                      <input
                        value={bkDraft.mpesaCode}
                        maxLength={10}
                        onChange={(e) =>
                          setBkDraft({ ...bkDraft, mpesaCode: e.target.value.toUpperCase() })
                        }
                        placeholder="M-Pesa Code"
                        className="min-h-[40px] rounded-xl border border-line bg-surface px-3 font-mono text-xs uppercase text-ink"
                      />
                      <select
                        value={bkDraft.paymentStatus}
                        onChange={(e) => setBkDraft({ ...bkDraft, paymentStatus: e.target.value })}
                        className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      >
                        <option value="Unpaid">Unpaid</option>
                        <option value="Pending Verification">Pending Verification</option>
                        <option value="Paid">Paid</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBkId("");
                          setBkDraft(null);
                        }}
                        className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[36px] cursor-pointer rounded-xl bg-mpesa px-4 text-xs font-bold text-white"
                      >
                        Save Booking
                      </button>
                    </div>
                  </form>
                );
              }

              return (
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
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEditBooking(b)}
                        className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = b.paymentStatus === "Paid" ? "Unpaid" : "Paid";
                          onUpdateBooking(b.id, { paymentStatus: next });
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
                      {confirmBkDelId === b.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteBooking(b.id);
                              setConfirmBkDelId("");
                              onLogOwnerAction("Booking Deleted", b.id);
                              onNotify(`Deleted booking ${b.id}`);
                            }}
                            className="min-h-[38px] cursor-pointer rounded-xl bg-red-600 px-3 text-xs font-bold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBkDelId("")}
                            className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs text-ink"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmBkDelId(b.id)}
                          className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-red-600"
                        >
                          Delete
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
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}