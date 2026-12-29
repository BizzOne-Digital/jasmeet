"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import AdminHeader from "@/components/admin/AdminHeader";
import { useAdminShell } from "@/components/admin/AdminShell";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import {
  adminCardClass,
  adminCardInnerClass,
  adminFieldClass,
  adminLabelClass,
  adminPageClass,
  adminPrimaryBtnClass,
  adminSectionTitleClass,
} from "@/components/admin/admin-ui";
import { adminFetch } from "@/lib/admin-fetch";
import { useToast } from "@/components/admin/ToastProvider";

type CouponType = "percentage" | "fixed" | "free_shipping";

interface CouponItem {
  _id: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minSubtotal: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  usageLimit: number;
  perCustomerLimit: number;
  usedCount: number;
  allowedEmails: string[];
  creatorName?: string;
  creatorEmail?: string;
  commissionPercent?: number;
  isActive: boolean;
}

interface FormState {
  code: string;
  description: string;
  type: CouponType;
  value: string;
  minSubtotal: string;
  startsAt: string;
  expiresAt: string;
  usageLimit: string;
  perCustomerLimit: string;
  allowedEmails: string;
  creatorName: string;
  creatorEmail: string;
  commissionPercent: string;
  isActive: boolean;
}

const EMPTY: FormState = {
  code: "",
  description: "",
  type: "percentage",
  value: "10",
  minSubtotal: "0",
  startsAt: "",
  expiresAt: "",
  usageLimit: "0",
  perCustomerLimit: "0",
  allowedEmails: "",
  creatorName: "",
  creatorEmail: "",
  commissionPercent: "0",
  isActive: true,
};

const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");

function describe(c: CouponItem) {
  if (c.type === "percentage") return `${c.value}% off`;
  if (c.type === "fixed") return `$${c.value.toFixed(2)} off`;
  return "Free shipping";
}

function status(c: CouponItem): { label: string; cls: string } {
  const now = Date.now();
  if (!c.isActive) return { label: "Inactive", cls: "text-zinc-500" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now)
    return { label: "Expired", cls: "text-red-400" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now)
    return { label: "Scheduled", cls: "text-sky-400" };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit)
    return { label: "Limit reached", cls: "text-amber-400" };
  return { label: "Active", cls: "text-emerald-400" };
}

export default function AdminCouponsPage() {
  const { openSidebar } = useAdminShell();
  const { success, error: toastError } = useToast();

  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<CouponItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const result = await adminFetch<CouponItem[]>("/api/coupons");
    if (!result.success) toastError(result.error);
    else setCoupons(result.data);
    setLoading(false);
  }, [toastError]);

  useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setShowForm(true);
  };

  const openEdit = (c: CouponItem) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description || "",
      type: c.type,
      value: String(c.value),
      minSubtotal: String(c.minSubtotal),
      startsAt: toDateInput(c.startsAt),
      expiresAt: toDateInput(c.expiresAt),
      usageLimit: String(c.usageLimit),
      perCustomerLimit: String(c.perCustomerLimit),
      allowedEmails: c.allowedEmails.join("\n"),
      creatorName: c.creatorName || "",
      creatorEmail: c.creatorEmail || "",
      commissionPercent: String(c.commissionPercent ?? 0),
      isActive: c.isActive,
    });
    setShowForm(true);
  };

  const generateCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    set("code", s);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emails = form.allowedEmails
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const payload = {
      code: form.code.trim(),
      description: form.description,
      type: form.type,
      value: form.type === "free_shipping" ? 0 : Number(form.value),
      minSubtotal: Number(form.minSubtotal) || 0,
      startsAt: form.startsAt || null,
      expiresAt: form.expiresAt || null,
      usageLimit: Number(form.usageLimit) || 0,
      perCustomerLimit: Number(form.perCustomerLimit) || 0,
      allowedEmails: emails,
      creatorName: form.creatorName,
      creatorEmail: form.creatorEmail,
      commissionPercent: Number(form.commissionPercent) || 0,
      isActive: form.isActive,
    };
    setSaving(true);
    const result = editing
      ? await adminFetch(`/api/coupons/${editing._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        })
      : await adminFetch("/api/coupons", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    setSaving(false);
    if (!result.success) {
      toastError(result.error);
      return;
    }
    success(editing ? "Coupon updated" : "Coupon created");
    setShowForm(false);
    await load();
  };

  const toggleActive = async (c: CouponItem) => {
    const result = await adminFetch(`/api/coupons/${c._id}`, {
      method: "PUT",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (!result.success) {
      toastError(result.error);
      return;
    }
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    const result = await adminFetch(`/api/coupons/${deleteId}`, {
      method: "DELETE",
    });
    setDeleting(false);
    setDeleteId(null);
    if (!result.success) {
      toastError(result.error);
      return;
    }
    success("Coupon deleted");
    await load();
  };

  return (
    <>
      <AdminHeader
        title="Coupons"
        subtitle="Create and manage discount codes"
        onMenuClick={openSidebar}
        actions={
          <button type="button" onClick={openCreate} className={adminPrimaryBtnClass}>
            <Plus className="h-4 w-4" />
            New coupon
          </button>
        }
      />
      <main className={`${adminPageClass} space-y-6`}>
        {showForm ? (
          <form
            onSubmit={onSubmit}
            className={`${adminCardClass} ${adminCardInnerClass}`}
          >
            <h2 className={`${adminSectionTitleClass} mb-4`}>
              {editing ? `Edit ${editing.code}` : "New coupon"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={adminLabelClass}>Code</label>
                <div className="flex gap-2">
                  <input
                    required
                    className={`${adminFieldClass} uppercase`}
                    value={form.code}
                    onChange={(e) => set("code", e.target.value.toUpperCase())}
                    placeholder="WELCOME10"
                  />
                  <button
                    type="button"
                    onClick={generateCode}
                    className="shrink-0 rounded-md border border-white/15 px-3 text-xs text-zinc-300 hover:bg-white/5"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <div>
                <label className={adminLabelClass}>Discount type</label>
                <select
                  className={adminFieldClass}
                  value={form.type}
                  onChange={(e) => set("type", e.target.value as CouponType)}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed amount ($)</option>
                  <option value="free_shipping">Free shipping</option>
                </select>
              </div>
              {form.type !== "free_shipping" ? (
                <div>
                  <label className={adminLabelClass}>
                    {form.type === "percentage" ? "Percent off" : "Amount off (CAD)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.type === "percentage" ? 100 : undefined}
                    step="0.01"
                    required
                    className={adminFieldClass}
                    value={form.value}
                    onChange={(e) => set("value", e.target.value)}
                  />
                </div>
              ) : null}
              <div>
                <label className={adminLabelClass}>Minimum order (CAD)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={adminFieldClass}
                  value={form.minSubtotal}
                  onChange={(e) => set("minSubtotal", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Starts (optional)</label>
                <input
                  type="date"
                  className={adminFieldClass}
                  value={form.startsAt}
                  onChange={(e) => set("startsAt", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Expires (optional)</label>
                <input
                  type="date"
                  className={adminFieldClass}
                  value={form.expiresAt}
                  onChange={(e) => set("expiresAt", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Total usage limit (0 = unlimited)</label>
                <input
                  type="number"
                  min={0}
                  className={adminFieldClass}
                  value={form.usageLimit}
                  onChange={(e) => set("usageLimit", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Uses per customer (0 = unlimited)</label>
                <input
                  type="number"
                  min={0}
                  className={adminFieldClass}
                  value={form.perCustomerLimit}
                  onChange={(e) => set("perCustomerLimit", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Note (e.g. influencer name)</label>
                <input
                  className={adminFieldClass}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className={adminLabelClass}>
                  Exclusive to these emails (optional, one per line). Leave empty
                  for everyone.
                </label>
                <textarea
                  rows={3}
                  className={adminFieldClass}
                  value={form.allowedEmails}
                  onChange={(e) => set("allowedEmails", e.target.value)}
                  placeholder="influencer@example.com"
                />
              </div>
              <div>
                <label className={adminLabelClass}>Creator name (optional)</label>
                <input
                  className={adminFieldClass}
                  value={form.creatorName}
                  onChange={(e) => set("creatorName", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>
                  Creator email (gets code and sale emails)
                </label>
                <input
                  type="email"
                  className={adminFieldClass}
                  value={form.creatorEmail}
                  onChange={(e) => set("creatorEmail", e.target.value)}
                />
              </div>
              <div>
                <label className={adminLabelClass}>Creator commission (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  className={adminFieldClass}
                  value={form.commissionPercent}
                  onChange={(e) => set("commissionPercent", e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                Active
              </label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={adminPrimaryBtnClass}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save
              </button>
            </div>
          </form>
        ) : null}

        {loading ? (
          <div className="h-32 animate-pulse rounded-xl bg-zinc-900/60" />
        ) : coupons.length === 0 ? (
          <div className={`${adminCardClass} px-6 py-16 text-center text-sm text-zinc-500`}>
            No coupons yet. Click &quot;New coupon&quot; to create one.
          </div>
        ) : (
          <div className="space-y-3">
            {coupons.map((c) => {
              const st = status(c);
              return (
                <div key={c._id} className={`${adminCardClass} p-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-base text-zinc-100">
                          {c.code}
                        </span>
                        <span className="text-sm text-[#D4AF37]">{describe(c)}</span>
                        <span className={`text-[11px] uppercase tracking-wide ${st.cls}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-500">
                        Used {c.usedCount}
                        {c.usageLimit > 0 ? ` / ${c.usageLimit}` : ""}
                        {c.perCustomerLimit > 0
                          ? ` · ${c.perCustomerLimit} per customer`
                          : ""}
                        {c.minSubtotal > 0 ? ` · min $${c.minSubtotal}` : ""}
                        {c.expiresAt
                          ? ` · expires ${toDateInput(c.expiresAt)}`
                          : ""}
                        {c.allowedEmails.length
                          ? ` · exclusive (${c.allowedEmails.length} email${c.allowedEmails.length > 1 ? "s" : ""})`
                          : ""}
                        {c.description ? ` · ${c.description}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void toggleActive(c)}
                        className="rounded px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
                      >
                        {c.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="rounded p-1.5 text-zinc-400 hover:bg-white/[0.04]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(c._id)}
                        className="rounded p-1.5 text-zinc-400 hover:bg-red-950/50 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete coupon?"
        description="Customers will no longer be able to use this code. Past orders are not affected."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
