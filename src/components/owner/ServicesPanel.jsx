import { useState } from "react";
import ImagePickerField from "./ImagePickerField";

const EMPTY_FORM = {
  label: "",
  icon: "🛎️",
  desc: "",
  eta: "15 mins",
  price: "0",
  imageUrl: "",
};

export default function ServicesPanel({
  isOwner,
  services,
  onAddService,
  onUpdateService,
  onDeleteService,
  onLogOwnerAction,
  onNotify,
}) {
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [editDraft, setEditDraft] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState("");

  function handleAdd(e) {
    e.preventDefault();
    if (!isOwner || !addForm.label.trim()) return;
    const fee = Math.max(0, Number(addForm.price || 0));
    onAddService({
      id: "svc-" + Date.now(),
      icon: addForm.icon.trim() || "🛎️",
      label: addForm.label.trim(),
      desc: addForm.desc.trim(),
      eta: addForm.eta.trim() || "15 mins",
      price: Number.isNaN(fee) ? 0 : fee,
      available: true,
      imageUrl: addForm.imageUrl.trim(),
    });
    onLogOwnerAction(
      "Service Added",
      `${addForm.label.trim()} (${fee > 0 ? `KES ${fee.toLocaleString()}` : "Complimentary"})`
    );
    onNotify(`Added service "${addForm.label.trim()}"`);
    setAddForm(EMPTY_FORM);
  }

  function startEdit(svc) {
    setEditingId(svc.id);
    setConfirmDeleteId("");
    setEditDraft({
      label: svc.label || "",
      icon: svc.icon || "🛎️",
      desc: svc.desc || "",
      eta: svc.eta || "15 mins",
      price: String(svc.price ?? 0),
      available: svc.available !== false,
      imageUrl: svc.imageUrl || "",
    });
  }

  function saveEdit(e) {
    e.preventDefault();
    if (!isOwner || !editingId || !editDraft?.label.trim()) return;
    const fee = Math.max(0, Number(editDraft.price || 0));
    onUpdateService(editingId, {
      label: editDraft.label.trim(),
      icon: editDraft.icon.trim() || "🛎️",
      desc: editDraft.desc.trim(),
      eta: editDraft.eta.trim() || "15 mins",
      price: Number.isNaN(fee) ? 0 : fee,
      available: Boolean(editDraft.available),
      imageUrl: editDraft.imageUrl.trim(),
    });
    onLogOwnerAction("Service Edited", editDraft.label.trim());
    onNotify(`Updated service "${editDraft.label.trim()}"`);
    setEditingId("");
    setEditDraft(null);
  }

  return (
    <div className="no-print space-y-6">
      {isOwner && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-ink">Add Guest Service with Photo (Owner Only)</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Add complimentary housekeeping or paid VIP add-ons (Laundry, Airport Transfer, Late Check-Out, Spa).
          </p>

          <form onSubmit={handleAdd} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                value={addForm.label}
                onChange={(e) => setAddForm({ ...addForm, label: e.target.value })}
                placeholder="Service name (e.g., Airport Pickup)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-5"
              />
              <input
                value={addForm.icon}
                onChange={(e) => setAddForm({ ...addForm, icon: e.target.value })}
                placeholder="Icon (e.g., 🚗)"
                maxLength={4}
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-center text-sm text-ink sm:col-span-2"
              />
              <input
                value={addForm.eta}
                onChange={(e) => setAddForm({ ...addForm, eta: e.target.value })}
                placeholder="ETA (e.g., 20 mins)"
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
              />
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={addForm.price}
                onChange={(e) => setAddForm({ ...addForm, price: e.target.value })}
                placeholder="Fee KES (0 = Free)"
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
              />
            </div>

            <input
              value={addForm.desc}
              onChange={(e) => setAddForm({ ...addForm, desc: e.target.value })}
              placeholder="Short guest description (e.g., Private driver pickup to/from JKIA or Wilson Airport)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />

            <ImagePickerField
              value={addForm.imageUrl}
              onChange={(url) => setAddForm({ ...addForm, imageUrl: url })}
              label="Service Photo (Upload from phone/PC or paste URL)"
            />

            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-xs transition hover:opacity-90"
            >
              + Add Service
            </button>
          </form>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div>
          <h3 className="text-lg font-bold text-ink">
            {isOwner ? `Manage Guest Services (${services.length})` : `Guest Services (Read-Only)`}
          </h3>
          <p className="text-xs text-ink-muted">
            {isOwner
              ? "Edit any existing service's photo, description, ETA, fee, or availability."
              : "View-only list. Only the Owner can add or edit services."}
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {services.map((svc) => {
            const isEditing = isOwner && editingId === svc.id && editDraft;
            const fee = Number(svc.price || 0);

            if (isEditing) {
              return (
                <form
                  key={svc.id}
                  onSubmit={saveEdit}
                  className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-ink">Editing: {svc.label}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId("");
                        setEditDraft(null);
                      }}
                      className="cursor-pointer text-xs font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-5">
                      Service Name
                      <input
                        value={editDraft.label}
                        onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-2">
                      Icon
                      <input
                        value={editDraft.icon}
                        maxLength={4}
                        onChange={(e) => setEditDraft({ ...editDraft, icon: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-center text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-3">
                      ETA
                      <input
                        value={editDraft.eta}
                        onChange={(e) => setEditDraft({ ...editDraft, eta: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-2">
                      Fee (KES)
                      <input
                        type="number"
                        min="0"
                        value={editDraft.price}
                        onChange={(e) => setEditDraft({ ...editDraft, price: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-semibold text-ink-muted">
                    Description
                    <input
                      value={editDraft.desc}
                      onChange={(e) => setEditDraft({ ...editDraft, desc: e.target.value })}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                    />
                  </label>

                  <ImagePickerField
                    value={editDraft.imageUrl}
                    onChange={(url) => setEditDraft({ ...editDraft, imageUrl: url })}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={editDraft.available}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, available: e.target.checked })
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                      Visible to Guests
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId("");
                          setEditDraft(null);
                        }}
                        className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[38px] cursor-pointer rounded-xl bg-mpesa px-4 text-xs font-bold text-white"
                      >
                        Save Service
                      </button>
                    </div>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={svc.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-3.5 ${
                  svc.available === false ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  {svc.imageUrl ? (
                    <img
                      src={svc.imageUrl}
                      alt={svc.label}
                      loading="lazy"
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-surface text-2xl">
                      {svc.icon || "🛎️"}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-ink">
                        {svc.icon} {svc.label}
                      </strong>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink-muted">
                        {fee > 0 ? `KES ${fee.toLocaleString()}` : "Complimentary"} • {svc.eta}
                      </span>
                    </div>
                    {svc.desc && <p className="mt-0.5 text-xs text-ink-muted">{svc.desc}</p>}
                  </div>
                </div>

                {isOwner ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(svc)}
                      className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = svc.available === false;
                        onUpdateService(svc.id, { available: next });
                        onLogOwnerAction("Service Visibility", `${svc.label} → ${next ? "Active" : "Hidden"}`);
                        onNotify(`${svc.label}: ${next ? "Active" : "Hidden"}`);
                      }}
                      className={`min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-bold ${
                        svc.available !== false
                          ? "bg-mpesa/15 text-mpesa"
                          : "bg-red-500/15 text-red-600"
                      }`}
                    >
                      {svc.available !== false ? "● Active" : "○ Hidden"}
                    </button>

                    {confirmDeleteId === svc.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteService(svc.id);
                            setConfirmDeleteId("");
                            onLogOwnerAction("Service Removed", svc.label);
                            onNotify(`Removed "${svc.label}"`);
                          }}
                          className="min-h-[36px] cursor-pointer rounded-xl bg-red-600 px-3 text-xs font-bold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId("")}
                          className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs text-ink"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(svc.id)}
                        className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      svc.available !== false
                        ? "bg-mpesa/15 text-mpesa"
                        : "bg-red-500/15 text-red-600"
                    }`}
                  >
                    {svc.available !== false ? "● Active" : "○ Hidden"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}