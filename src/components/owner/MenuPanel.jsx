import { useState } from "react";

export default function MenuPanel({
  isOwner,
  menu,
  onAddMenuItem,
  onUpdateMenuPrice,
  onToggleMenuStock,
  onDeleteMenuItem,
  onLogOwnerAction,
  onNotify,
}) {
  const [dishName, setDishName] = useState("");
  const [dishCat, setDishCat] = useState("Grill & Mains");
  const [dishPrice, setDishPrice] = useState("");
  const [dishImg, setDishImg] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");

  function handleAddDish(e) {
    e.preventDefault();
    if (!isOwner) return;
    const priceNum = Number(dishPrice);
    if (!dishName.trim() || !priceNum || priceNum <= 0) return;
    onAddMenuItem({
      id: "custom-" + Date.now(),
      category: dishCat,
      name: dishName.trim(),
      desc: "Chef's special added by Owner",
      price: priceNum,
      prepMins: 15,
      available: true,
      popular: false,
      imageUrl: dishImg.trim(),
    });
    onLogOwnerAction("Menu Added", `${dishName.trim()} (KES ${priceNum.toLocaleString()})`);
    onNotify(`Added "${dishName.trim()}"`);
    setDishName("");
    setDishPrice("");
    setDishImg("");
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
          <h3 className="text-lg font-bold text-ink">
            Add Daily Special / Menu Item (Owner Only)
          </h3>
          <form onSubmit={handleAddDish} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Dish name (e.g., Whole Tilapia Fry)"
              required
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
            />
            <select
              value={dishCat}
              onChange={(e) => setDishCat(e.target.value)}
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Grill & Mains">Grill & Mains</option>
              <option value="Drinks">Drinks</option>
            </select>
            <input
              type="number"
              inputMode="numeric"
              min="50"
              value={dishPrice}
              onChange={(e) => setDishPrice(e.target.value)}
              placeholder="Price (KES)"
              required
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-2"
            />
            <input
              type="url"
              value={dishImg}
              onChange={(e) => setDishImg(e.target.value)}
              placeholder="Photo URL (optional)"
              className="min-h-[44px] rounded-xl border border-line bg-surface-soft px-3 text-sm text-ink sm:col-span-3"
            />
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink sm:col-span-2"
            >
              + Add Dish
            </button>
          </form>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-ink">
              {isOwner ? "Menu Stock & Live Prices" : "Menu & Stock (Read-Only)"}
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

        <div className="mt-4 space-y-2.5">
          {filteredMenu.map((item) => (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-soft/60 p-3.5 ${
                !item.available ? "opacity-60" : ""
              }`}
            >
              <div>
                <div className="text-sm font-bold text-ink">{item.name}</div>
                <div className="text-xs text-ink-muted">
                  {item.category} • KES {item.price.toLocaleString()}
                </div>
              </div>

              {isOwner ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} price by 50`}
                      onClick={() => {
                        const next = Math.max(50, item.price - 50);
                        onUpdateMenuPrice(item.id, next);
                        onLogOwnerAction(
                          "Menu Price",
                          `${item.name} → KES ${next.toLocaleString()}`
                        );
                      }}
                      className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                    >
                      −
                    </button>
                    <span className="min-w-[82px] text-center text-xs font-bold tabular-nums text-ink">
                      KES {item.price.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name} price by 50`}
                      onClick={() => {
                        const next = item.price + 50;
                        onUpdateMenuPrice(item.id, next);
                        onLogOwnerAction(
                          "Menu Price",
                          `${item.name} → KES ${next.toLocaleString()}`
                        );
                      }}
                      className="h-8 w-8 cursor-pointer rounded-lg bg-surface-soft font-bold text-ink"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleMenuStock(item.id);
                      onLogOwnerAction(
                        "Menu Stock",
                        `${item.name} → ${item.available ? "Sold Out" : "In Stock"}`
                      );
                      onNotify(`${item.name}: ${item.available ? "Sold Out" : "In Stock"}`);
                    }}
                    className={`min-h-[38px] cursor-pointer rounded-full px-3.5 text-xs font-bold ${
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
          ))}
        </div>
      </section>
    </div>
  );
}