"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import type { DbMenuCategory, DbMenuItem } from "@/types/database";
import { cn, formatCurrencyINR } from "@/lib/utils";

interface AdminMenuManagerProps {
  restaurantId: string;
  categories: DbMenuCategory[];
  initialItems: DbMenuItem[];
  canFullEdit: boolean;
  canDelete: boolean;
}

interface ItemDraft {
  id?: string;
  name: string;
  category_id: string;
  description: string;
  long_description: string;
  price_inr: string;
  dietary: "veg" | "non-veg";
  availability: "available" | "limited" | "unavailable";
  spice_level: "" | "1" | "2" | "3";
  portion_size: string;
  serving_note: string;
  image_url: string;
  is_published: boolean;
  is_active: boolean;
  is_signature: boolean;
  is_popular: boolean;
}

function createEmptyDraft(defaultCategoryId: string): ItemDraft {
  return {
    name: "",
    category_id: defaultCategoryId,
    description: "",
    long_description: "",
    price_inr: "250",
    dietary: "veg",
    availability: "available",
    spice_level: "",
    portion_size: "",
    serving_note: "",
    image_url: "",
    is_published: false,
    is_active: true,
    is_signature: false,
    is_popular: false,
  };
}

export function AdminMenuManager({
  restaurantId,
  categories,
  initialItems,
  canFullEdit,
  canDelete,
}: AdminMenuManagerProps) {
  const [items, setItems] = useState<DbMenuItem[]>(initialItems);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const openEdit = (item: DbMenuItem) => {
    setNotice(null);
    setDraft({
      id: item.id,
      name: item.name,
      category_id: item.category_id,
      description: item.description,
      long_description: item.long_description,
      price_inr: String(item.price_inr),
      dietary: item.dietary,
      availability: item.availability,
      spice_level: item.spice_level ? (String(item.spice_level) as "1" | "2" | "3") : "",
      portion_size: item.portion_size,
      serving_note: item.serving_note,
      image_url: item.image_url,
      is_published: item.is_published,
      is_active: item.is_active,
      is_signature: item.is_signature,
      is_popular: item.is_popular,
    });
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !draft) return;

    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("bucket", "food-images");
      fd.append("restaurantId", restaurantId);
      fd.append("file", file);

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { publicUrl?: string; error?: string };
      if (!res.ok || !data.publicUrl) {
        setNotice({ type: "err", text: data.error ?? "Image upload failed." });
        return;
      }

      setDraft((prev) => (prev ? { ...prev, image_url: data.publicUrl! } : prev));
      setNotice({ type: "ok", text: "Image uploaded to Supabase Storage." });
    } catch {
      setNotice({ type: "err", text: "Network error during image upload." });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;

    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        restaurant_id: restaurantId,
        name: draft.name,
        category_id: draft.category_id,
        description: draft.description,
        long_description: draft.long_description,
        price_inr: Number(draft.price_inr),
        dietary: draft.dietary,
        availability: draft.availability,
        spice_level: draft.spice_level ? Number(draft.spice_level) : null,
        portion_size: draft.portion_size,
        serving_note: draft.serving_note,
        image_url: draft.image_url,
        is_published: draft.is_published,
        is_active: draft.is_active,
        is_signature: draft.is_signature,
        is_popular: draft.is_popular,
      };

      const url = draft.id
        ? `/api/admin/menu-items/${draft.id}`
        : "/api/admin/menu-items";
      const method = draft.id ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { item?: DbMenuItem; error?: string };
      if (!res.ok || !data.item) {
        setNotice({ type: "err", text: data.error ?? "Failed to save item." });
        return;
      }

      setItems((prev) =>
        draft.id
          ? prev.map((entry) => (entry.id === data.item!.id ? data.item! : entry))
          : [...prev, data.item!]
      );
      setDraft(null);
      setNotice({
        type: "ok",
        text: draft.id
          ? "Menu item updated. Published changes are live on /menu."
          : "Menu item created.",
      });
    } catch {
      setNotice({ type: "err", text: "Network error while saving menu item." });
    } finally {
      setSaving(false);
    }
  };

  const quickPatch = async (id: string, patch: Record<string, unknown>, okText: string) => {
    setNotice(null);
    const res = await fetch(`/api/admin/menu-items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: restaurantId, ...patch }),
    });
    const data = (await res.json()) as { item?: DbMenuItem; error?: string };
    if (!res.ok || !data.item) {
      setNotice({ type: "err", text: data.error ?? "Update failed." });
      return;
    }
    setItems((prev) => prev.map((entry) => (entry.id === id ? data.item! : entry)));
    setNotice({ type: "ok", text: okText });
  };

  const handleDelete = async (item: DbMenuItem) => {
    if (!window.confirm(`Delete "${item.name}" permanently?`)) return;
    setNotice(null);
    const res = await fetch(
      `/api/admin/menu-items/${item.id}?restaurantId=${encodeURIComponent(restaurantId)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setNotice({ type: "err", text: data.error ?? "Delete failed." });
      return;
    }
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    setNotice({ type: "ok", text: `Deleted "${item.name}".` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-maroon-900">
            Menu Items ({items.length})
          </h2>
          <p className="text-xs text-ink-muted">
            Only published &amp; active items appear on the customer-facing menu.
          </p>
        </div>

        {canFullEdit && (
          <button
            type="button"
            onClick={() => setDraft(createEmptyDraft(categories[0]?.id ?? ""))}
            disabled={categories.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-gold-300" aria-hidden="true" />
            Add Menu Item
          </button>
        )}
      </div>

      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-maroon-600/40 bg-maroon-100 text-maroon-900"
          )}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {notice.text}
        </div>
      )}

      {/* Editor Form */}
      {draft && canFullEdit && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-gold-400/50 bg-cream-50 p-6 shadow-md"
        >
          <div className="mb-5 flex items-center justify-between border-b border-cream-200 pb-3">
            <h3 className="font-serif text-2xl font-semibold text-maroon-900">
              {draft.id ? "Edit Menu Item" : "New Menu Item"}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted hover:text-maroon-900"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Item Name *
              </label>
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Category *
              </label>
              <select
                required
                value={draft.category_id}
                onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Price (INR) *
              </label>
              <input
                required
                type="number"
                min={0}
                max={100000}
                value={draft.price_inr}
                onChange={(e) => setDraft({ ...draft, price_inr: e.target.value })}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                  Dietary
                </label>
                <select
                  value={draft.dietary}
                  onChange={(e) =>
                    setDraft({ ...draft, dietary: e.target.value as "veg" | "non-veg" })
                  }
                  className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                >
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                  Availability
                </label>
                <select
                  value={draft.availability}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      availability: e.target.value as "available" | "limited" | "unavailable",
                    })
                  }
                  className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                >
                  <option value="available">Available</option>
                  <option value="limited">Limited</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Short Description
              </label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Portion Size
              </label>
              <input
                value={draft.portion_size}
                onChange={(e) => setDraft({ ...draft, portion_size: e.target.value })}
                placeholder="e.g. Regular (Serves 1–2)"
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Food Image (Upload or URL)
              </label>
              <div className="flex gap-2">
                <input
                  value={draft.image_url}
                  onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
                  placeholder="/images/menu/... or https://..."
                  className="min-w-0 flex-1 rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon-800/35 bg-cream-100 px-3 py-2 text-xs font-semibold text-maroon-900 hover:bg-cream-200">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Upload
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-5 border-t border-cream-200 pt-4 text-xs font-medium text-maroon-900">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.is_published}
                onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })}
              />
              Published on Menu
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
              />
              Active
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.is_signature}
                onChange={(e) => setDraft({ ...draft, is_signature: e.target.checked })}
              />
              Signature Badge
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {draft.id ? "Save Changes" : "Create Item"}
            </button>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="rounded-full border border-cream-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted hover:bg-cream-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Responsive Table */}
      <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-cream-50 shadow-sm">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-cream-200 bg-cream-100/80 text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon-900">
            <tr>
              <th className="px-4 py-3.5">Dish</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Availability</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">
                  No menu items found. Run <code className="rounded bg-cream-200 px-1.5 py-0.5 text-xs">supabase/seed.sql</code> or add your first item above.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-cream-100/50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-maroon-900">{item.name}</div>
                    <div className="text-xs uppercase tracking-wide text-ink-muted">
                      {item.dietary}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {categoryNameById.get(item.category_id) ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-maroon-800">
                    {formatCurrencyINR(item.price_inr)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Availability for ${item.name}`}
                      value={item.availability}
                      onChange={(e) =>
                        quickPatch(
                          item.id,
                          { availability: e.target.value },
                          `Updated availability for ${item.name}.`
                        )
                      }
                      className="rounded-md border border-cream-300 bg-cream-50 px-2 py-1 text-xs"
                    >
                      <option value="available">Available</option>
                      <option value="limited">Limited</option>
                      <option value="unavailable">Unavailable</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        item.is_published && item.is_active
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-stone-200 text-stone-700"
                      )}
                    >
                      {item.is_published && item.is_active ? "Published" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {canFullEdit && (
                        <>
                          <button
                            type="button"
                            title={item.is_published ? "Unpublish" : "Publish"}
                            onClick={() =>
                              quickPatch(
                                item.id,
                                { is_published: !item.is_published },
                                item.is_published
                                  ? `Unpublished "${item.name}".`
                                  : `Published "${item.name}" to /menu.`
                              )
                            }
                            className="rounded-md border border-cream-300 p-1.5 text-maroon-900 hover:bg-cream-200"
                          >
                            {item.is_published ? (
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Edit item"
                            onClick={() => openEdit(item)}
                            className="rounded-md border border-cream-300 p-1.5 text-maroon-900 hover:bg-cream-200"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          title="Delete item"
                          onClick={() => handleDelete(item)}
                          className="rounded-md border border-maroon-600/30 p-1.5 text-maroon-700 hover:bg-maroon-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
