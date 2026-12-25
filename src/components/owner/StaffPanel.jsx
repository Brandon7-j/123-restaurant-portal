import { useState } from "react";

function StaffAccountRow({ account, onUpdateAccount, onToggleActive, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(account.name);
  const [draftShift, setDraftShift] = useState(account.shift);
  const [draftPin, setDraftPin] = useState(account.pin);
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const ok = onUpdateAccount(account.id, {
            name: draftName,
            shift: draftShift,
            pin: draftPin,
          });
          if (ok) setEditing(false);
        }}
        className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Name"
            required
            className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
          />
          <input
            value={draftShift}
            onChange={(e) => setDraftShift(e.target.value)}
            placeholder="Shift / Label"
            className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={draftPin}
            onChange={(e) => setDraftPin(e.target.value)}
            placeholder="4–6 digit PIN"
            required
            className="min-h-[38px] rounded-xl border border-line bg-surface px-3 text-xs text-ink"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-[36px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[36px] cursor-pointer rounded-xl bg-mpesa px-4 text-xs font-bold text-white"
          >
            Save Account
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-4 ${
        !account.active ? "opacity-60" : ""
      }`}
    >
      <div>
        <div className="flex items-center gap-2">
          <strong className="text-sm text-ink">{account.name}</strong>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              account.role === "owner"
                ? "bg-brand text-brand-ink"
                : "border border-line bg-surface text-ink-muted"
            }`}
          >
            {account.role === "owner" ? "Owner • Write" : "Staff • Read-Only"}
          </span>
          {!account.active && (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-600">
              Disabled
            </span>
          )}
        </div>
        <div className="text-xs text-ink-muted">{account.shift}</div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDraftName(account.name);
            setDraftShift(account.shift);
            setDraftPin(account.pin);
            setEditing(true);
          }}
          className="min-h-[36px] cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink"
        >
          Edit / PIN
        </button>

        {account.role !== "owner" && (
          <>
            <button
              type="button"
              onClick={() => onToggleActive(account.id)}
              className="min-h-[36px] cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink"
            >
              {account.active ? "Disable" : "Enable"}
            </button>
            {confirmRemove ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onRemove(account.id);
                    setConfirmRemove(false);
                  }}
                  className="min-h-[36px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="min-h-[36px] cursor-pointer rounded-lg border border-line px-2.5 text-xs text-ink"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                className="min-h-[36px] cursor-pointer rounded-lg border border-red-500/30 px-3 text-xs font-semibold text-red-600"
              >
                Remove
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function StaffPanel({
  staffAccounts,
  onUpdateStaffAccounts,
  onLogOwnerAction,
  onNotify,
}) {
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffShift, setNewStaffShift] = useState("Front Desk (Read-Only)");
  const [newStaffPin, setNewStaffPin] = useState("");

  const activeStaff = staffAccounts.filter((s) => s.active);

  function handleAddStaff(e) {
    e.preventDefault();
    const name = newStaffName.trim();
    const pinVal = newStaffPin.trim();
    if (!name || pinVal.length < 4) {
      onNotify("Enter a staff name and a 4–6 digit PIN.");
      return;
    }
    if (activeStaff.some((s) => s.pin === pinVal)) {
      onNotify("Another active account already uses that PIN.");
      return;
    }
    onUpdateStaffAccounts([
      ...staffAccounts,
      {
        id: "st-" + Date.now(),
        name,
        role: "reception",
        shift: newStaffShift.trim() || "Front Desk (Read-Only)",
        pin: pinVal,
        active: true,
      },
    ]);
    onLogOwnerAction("Staff Added", `${name} (Read-Only)`);
    onNotify(`Added Read-Only Reception Staff: ${name}`);
    setNewStaffName("");
    setNewStaffPin("");
  }

  function handleUpdateAccount(id, patch) {
    const cleanName = String(patch.name || "").trim();
    const cleanPin = String(patch.pin || "").trim();
    if (!cleanName || cleanPin.length < 4 || cleanPin.length > 6) {
      onNotify("Name is required and PIN must be 4–6 characters.");
      return false;
    }
    if (activeStaff.some((s) => s.id !== id && s.pin === cleanPin)) {
      onNotify("That PIN is already assigned to another active account.");
      return false;
    }
    onUpdateStaffAccounts(
      staffAccounts.map((s) =>
        s.id === id
          ? {
              ...s,
              name: cleanName,
              shift: String(patch.shift || "").trim() || s.shift,
              pin: cleanPin,
            }
          : s
      )
    );
    onLogOwnerAction("Staff Updated", cleanName);
    onNotify(`Saved ${cleanName}`);
    return true;
  }

  function handleToggleActive(id) {
    const target = staffAccounts.find((s) => s.id === id);
    if (!target || target.role === "owner") return;
    onUpdateStaffAccounts(
      staffAccounts.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
    onLogOwnerAction(target.active ? "Staff Disabled" : "Staff Enabled", target.name);
    onNotify(`${target.name}: ${target.active ? "Disabled" : "Enabled"}`);
  }

  function handleRemove(id) {
    const target = staffAccounts.find((s) => s.id === id);
    if (!target || target.role === "owner") return;
    onUpdateStaffAccounts(staffAccounts.filter((s) => s.id !== id));
    onLogOwnerAction("Staff Removed", target.name);
    onNotify(`Removed ${target.name}`);
  }

  return (
    <div className="no-print space-y-6">
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Role Access Policy</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-brand/30 bg-surface-soft p-4 text-xs">
            <strong className="text-sm text-ink">Owner / Manager (All Write Roles)</strong>
            <p className="mt-1 text-ink-muted">
              Full write access to everything: add/edit/delete services with photos, menu items,
              rooms, bookings, orders, business/payment settings, themes, presets, staff accounts,
              and demo reset.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-soft p-4 text-xs">
            <strong className="text-sm text-ink">Reception Staff (Strictly Read-Only)</strong>
            <p className="mt-1 text-ink-muted">
              Zero write access: view live queue, rooms, menu, services, hear chimes, open WhatsApp
              links, and print KOT receipts or QR tent cards.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Add Read-Only Reception Staff Account</h3>
        <form onSubmit={handleAddStaff} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            placeholder="Name (e.g., Mary — Night Desk)"
            required
            className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
          />
          <input
            value={newStaffShift}
            onChange={(e) => setNewStaffShift(e.target.value)}
            placeholder="Shift label"
            className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-4"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={newStaffPin}
            onChange={(e) => setNewStaffPin(e.target.value)}
            placeholder="4–6 digit PIN"
            required
            className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
          />
          <button
            type="submit"
            className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
          >
            + Add Staff
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-ink">Active & Disabled Accounts</h3>
        <div className="mt-4 space-y-3">
          {staffAccounts.map((s) => (
            <StaffAccountRow
              key={s.id}
              account={s}
              onUpdateAccount={handleUpdateAccount}
              onToggleActive={handleToggleActive}
              onRemove={handleRemove}
            />
          ))}
        </div>
      </section>
    </div>
  );
}