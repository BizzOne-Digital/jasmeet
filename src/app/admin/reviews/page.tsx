"use client";

import { useCallback, useEffect, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import AdminHeader from "@/components/admin/AdminHeader";
import { useAdminShell } from "@/components/admin/AdminShell";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { adminCardClass, adminPageClass } from "@/components/admin/admin-ui";
import { adminFetch } from "@/lib/admin-fetch";
import { useToast } from "@/components/admin/ToastProvider";

interface ReviewItem {
  _id: string;
  productName: string;
  name: string;
  email: string;
  rating: number;
  title?: string;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export default function AdminReviewsPage() {
  const { openSidebar } = useAdminShell();
  const { success, error: toastError } = useToast();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const result = await adminFetch<ReviewItem[]>("/api/reviews?all=true");
    if (!result.success) toastError(result.error);
    else setReviews(result.data);
    setLoading(false);
  }, [toastError]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (r: ReviewItem) => {
    const result = await adminFetch(`/api/reviews/${r._id}`, {
      method: "PUT",
      body: JSON.stringify({ isVisible: !r.isVisible }),
    });
    if (!result.success) toastError(result.error);
    else await load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    const result = await adminFetch(`/api/reviews/${deleteId}`, {
      method: "DELETE",
    });
    setDeleting(false);
    setDeleteId(null);
    if (!result.success) {
      toastError(result.error);
      return;
    }
    success("Review deleted");
    await load();
  };

  return (
    <>
      <AdminHeader
        title="Reviews"
        subtitle="Customer reviews are published immediately. Hide or delete any that break your rules."
        onMenuClick={openSidebar}
      />
      <main className={`${adminPageClass} space-y-3`}>
        {loading ? (
          <div className="h-32 animate-pulse rounded-xl bg-zinc-900/60" />
        ) : reviews.length === 0 ? (
          <div className={`${adminCardClass} px-6 py-16 text-center text-sm text-zinc-500`}>
            No reviews yet
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r._id} className={`${adminCardClass} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span className="inline-flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${n <= r.rating ? "fill-[#D4AF37] text-[#D4AF37]" : "text-zinc-700"}`}
                        />
                      ))}
                    </span>
                    <span className="text-zinc-300">{r.productName}</span>
                    <span>
                      {r.name} · {r.email}
                    </span>
                    <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                    {!r.isVisible ? (
                      <span className="uppercase text-amber-400">Hidden</span>
                    ) : null}
                  </div>
                  {r.title ? (
                    <p className="mt-2 font-medium text-zinc-100">{r.title}</p>
                  ) : null}
                  <p className="mt-1 whitespace-pre-line text-sm text-zinc-400">
                    {r.comment}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void toggle(r)}
                    className="rounded px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
                  >
                    {r.isVisible ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(r._id)}
                    className="rounded p-1.5 text-zinc-400 hover:bg-red-950/50 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </main>
      <ConfirmDialog
        open={!!deleteId}
        title="Delete review?"
        description="This review will be permanently removed."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
