import { useState } from "react";
import ImagePickerField from "./ImagePickerField";

const EMPTY_DISH = {
  name: "",
  category: "Grill & Mains",
  desc: "",
  price: "",
  prepMins: "15",
  popular: false,
  imageUrl: "",
};

export default function MenuPanel({
  isOwner,
  menu,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onLogOwnerAction,
  onNotify,
}) {
  const [addForm, setAddForm] = useState(EMPTY_DISH);
  const [editingId, setEditingId] = useState("");
  const [editDraft, setEditDraft] = useState(null);
  const [menuSearch, setMenuSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");

  function handleAddDish(e) {
    e.preventDefault();
    if (!isOwner) return;
    const priceNum = Number(addForm.price);
    const mins = Math.max(1, Number(addForm.prepMins || 15));
    if (!addForm.name.trim() || !priceNum || priceNum <= 0) return;
    onAddMenuItem({
      id: "custom-" + Date.now(),
      category: addForm.category,
      name: addForm.name.trim(),
      desc: addForm.desc.trim() || "Freshly prepared by our kitchen",
      price: priceNum,
      prepMins: mins,
      available: true,
      popular: Boolean(addForm.popular),
      imageUrl: addForm.imageUrl.trim(),
    });
    onLogOwnerAction("Menu Added", `${addForm.name.trim()} (KES ${priceNum.toLocaleString()})`);
    onNotify(`Added "${addForm.name.trim()}"`);
    setAddForm(EMPTY_DISH);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setConfirmDeleteId("");
    setEditDraft({
      name: item.name || "",
      category: item.category || "Grill & Mains",
      desc: item.desc || "",
      price: String(item.price || 0),
      prepMins: String(item.prepMins || 15),
      available: item.available !== false,
      popular: Boolean(item.popular),
      imageUrl: item.imageUrl || "",
    });
  }

  function saveEdit(e) {
    e.preventDefault();
    if (!isOwner || !editingId || !editDraft?.name.trim()) return;
    const priceNum = Number(editDraft.price);
    const mins = Math.max(1, Number(editDraft.prepMins || 15));
    if (!priceNum || priceNum <= 0) return;
    onUpdateMenuItem(editingId, {
      name: editDraft.name.trim(),
      category: editDraft.category,
      desc: editDraft.desc.trim(),
      price: priceNum,
      prepMins: mins,
      available: Boolean(editDraft.available),
      popular: Boolean(editDraft.popular),
      imageUrl: editDraft.imageUrl.trim(),
    });
    onLogOwnerAction("Menu Edited", `${editDraft.name.trim()} (KES ${priceNum.toLocaleString()})`);
    onNotify(`Saved changes to "${editDraft.name.trim()}"`);
    setEditingId("");
    setEditDraft(null);
  }

  const filteredMenu = menu.filter(
    (m) =>
      m.name.toLowerCase().includes(menuSearch.trim().toLowerCase()) ||
      m.category.toLowerCase().includes(menuSearch.trim().toLowerCase())
  );

  return (
    <div className="no-print space-y-6">
      {isOwner && (
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-ink">Add Menu Dish with Photo (Owner Only)</h3>
          <form onSubmit={handleAddDish} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="Dish name (e.g., Whole Tilapia Fry)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-5"
              />
              <select
                value={addForm.category}
                onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Grill & Mains">Grill & Mains</option>
                <option value="Drinks">Drinks</option>
              </select>
              <input
                type="number"
                inputMode="numeric"
                min="50"
                value={addForm.price}
                onChange={(e) => setAddForm({ ...addForm, price: e.target.value })}
                placeholder="Price (KES)"
                required
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
              />
              <input
                type="number"
                inputMode="numeric"
                min="1"
                value={addForm.prepMins}
                onChange={(e) => setAddForm({ ...addForm, prepMins: e.target.value })}
                placeholder="Prep mins"
                className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
              />
            </div>

            <input
              value={addForm.desc}
              onChange={(e) => setAddForm({ ...addForm, desc: e.target.value })}
              placeholder="Ingredients / description (e.g., Crispy Lake Victoria tilapia with ugali & kachumbari)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink"
            />

            <ImagePickerField
              value={addForm.imageUrl}
              onChange={(url) => setAddForm({ ...addForm, imageUrl: url })}
              label="Dish Photo (Upload or paste URL)"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={addForm.popular}
                  onChange={(e) => setAddForm({ ...addForm, popular: e.target.checked })}
                  className="h-4 w-4 accent-emerald-600"
                />
                Mark as Chef's Favorite
              </label>
              <button
                type="submit"
                className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink"
              >
                + Add Dish
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-ink">
              {isOwner ? "Menu Items, Photos & Prices" : "Menu & Stock (Read-Only)"}
            </h3>
            {!isOwner && (
              <p className="text-xs text-ink-muted">
                View-only list. Only the Owner can toggle stock or edit menu items.
              </p>
            )}
          </div>
          <input
            type="search"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder="Search dishes..."
            className="min-h-[40px] w-full rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:w-64"
          />
        </div>

        <div className="mt-4 space-y-3">
          {filteredMenu.map((item) => {
            const isEditing = isOwner && editingId === item.id && editDraft;

            if (isEditing) {
              return (
                <form
                  key={item.id}
                  onSubmit={saveEdit}
                  className="space-y-3 rounded-2xl border-2 border-accent bg-surface-soft p-4"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-ink">Editing: {item.name}</strong>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId("");
                        setEditDraft(null);
                      }}
                      className="cursor-pointer text-xs font-semibold text-ink-muted"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-5">
                      Dish Name
                      <input
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-3">
                      Category
                      <select
                        value={editDraft.category}
                        onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      >
                        <option value="Breakfast">Breakfast</option>
                        <option value="Grill & Mains">Grill & Mains</option>
                        <option value="Drinks">Drinks</option>
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-2">
                      Price (KES)
                      <input
                        type="number"
                        min="50"
                        value={editDraft.price}
                        onChange={(e) => setEditDraft({ ...editDraft, price: e.target.value })}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-ink-muted sm:col-span-2">
                      Prep Mins
                      <input
                        type="number"
                        min="1"
                        value={editDraft.prepMins}
                        onChange={(e) => setEditDraft({ ...editDraft, prepMins: e.target.value })}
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
                    <div className="flex flex-wrap gap-4">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                        <input
                          type="checkbox"
                          checked={editDraft.popular}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, popular: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        Chef's Favorite
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                        <input
                          type="checkbox"
                          checked={editDraft.available}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, available: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-600"
                        />
                        In Stock
                      </label>
                    </div>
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
                        Save Dish
                      </button>
                    </div>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-3.5 ${
                  !item.available ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      className="h-14 w-20 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <div className="text-sm font-bold text-ink">{item.name}</div>
                    <div className="text-xs text-ink-muted">
                      {item.category} • KES {item.price.toLocaleString()} • ~{item.prepMins} mins
                    </div>
                  </div>
                </div>

                {isOwner ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink"
                    >
                      Edit
                    </button>

                    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} price by 50`}
                        onClick={() => {
                          const next = Math.max(50, item.price - 50);
                          onUpdateMenuItem(item.id, { price: next });
                          onLogOwnerAction("Menu Price", `${item.name} → KES ${next.toLocaleString()}`);
                        }}
                        className="h-7 w-7 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                      >
                        −
                      </button>
                      <span className="min-w-[78px] text-center text-xs font-bold tabular-nums text-ink">
                        KES {item.price.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} price by 50`}
                        onClick={() => {
                          const next = item.price + 50;
                          onUpdateMenuItem(item.id, { price: next });
                          onLogOwnerAction("Menu Price", `${item.name} → KES ${next.toLocaleString()}`);
                        }}
                        className="h-7 w-7 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onUpdateMenuItem(item.id, { available: !item.available });
                        onLogOwnerAction(
                          "Menu Stock",
                          `${item.name} → ${item.available ? "Sold Out" : "In Stock"}`
                        );
                        onNotify(`${item.name}: ${item.available ? "Sold Out" : "In Stock"}`);
                      }}
                      className={`min-h-[38px] cursor-pointer rounded-full px-3 text-xs font-bold ${
                        item.available
                          ? "bg-mpesa/15 text-mpesa"
                          : "bg-red-500/15 text-red-600"
                      }`}
                    >
                      {item.available ? "● In Stock" : "○ Sold Out"}
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMenuItem(item.id);
                            setConfirmDeleteId("");
                            onLogOwnerAction("Menu Removed", item.name);
                            onNotify(`Removed "${item.name}"`);
                          }}
                          className="min-h-[38px] cursor-pointer rounded-xl bg-red-600 px-3 text-xs font-bold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId("")}
                          className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="min-h-[38px] cursor-pointer rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      item.available
                        ? "bg-mpesa/15 text-mpesa"
                        : "bg-red-500/15 text-red-600"
                    }`}
                  >
                    {item.available ? "● In Stock" : "○ Sold Out"}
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