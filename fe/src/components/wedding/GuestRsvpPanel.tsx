"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Loader2, LogIn, RefreshCw, Users } from "lucide-react";
import { ApiClient } from "@/lib/api";

type RsvpStatus = "ATTENDING" | "DECLINED" | "UNDECIDED";
type PartySide = "GROOM_SIDE" | "BRIDE_SIDE" | "MUTUAL";
type StatusFilter = "ALL" | RsvpStatus;

interface RsvpResponseItem {
  id: string;
  fullName: string;
  phone: string | null;
  status: RsvpStatus;
  guestCount: number;
  side: PartySide;
  note: string | null;
  createdAt: string;
}

interface RsvpStatsPayload {
  responses: RsvpResponseItem[];
}

interface CardLookupPayload {
  card: { id: string };
}

const NEEDS_LOGIN = "needs-login";

const SIDE_LABEL: Record<PartySide, string> = {
  GROOM_SIDE: "Nhà trai",
  BRIDE_SIDE: "Nhà gái",
  MUTUAL: "Cả hai bên",
};

const STATUS_LABEL: Record<RsvpStatus, string> = {
  ATTENDING: "Sẽ đến",
  DECLINED: "Không đến",
  UNDECIDED: "Chưa quyết định",
};

const STATUS_CLASS: Record<RsvpStatus, string> = {
  ATTENDING: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DECLINED: "bg-rose-50 text-rose-700 border-rose-200",
  UNDECIDED: "bg-amber-50 text-amber-700 border-amber-200",
};

const FILTERS: Array<{ key: StatusFilter; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "ATTENDING", label: "Sẽ đến" },
  { key: "DECLINED", label: "Không đến" },
  { key: "UNDECIDED", label: "Chưa quyết định" },
];

/**
 * Khách vãng lai (link ?moi=) không có guestId nên mỗi lần gửi tạo một dòng mới.
 * Giữ lại lượt gửi mới nhất của mỗi người (theo tên + số điện thoại) để không đếm trùng.
 */
function keepLatestPerPerson(items: RsvpResponseItem[]): RsvpResponseItem[] {
  const sorted = [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const seen = new Set<string>();
  const result: RsvpResponseItem[] = [];
  for (const item of sorted) {
    const key = `${item.fullName.normalize("NFC").trim().toLocaleLowerCase("vi")}|${(item.phone ?? "").replace(/\D/g, "")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

interface GuestRsvpPanelProps {
  slug: string;
}

export function GuestRsvpPanel({ slug }: GuestRsvpPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawResponses, setRawResponses] = useState<RsvpResponseItem[] | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [copied, setCopied] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    if (!slug) {
      setError("Chưa cấu hình slug thiệp (NEXT_PUBLIC_T13_CARD_SLUG).");
      return;
    }
    const requestId = ++requestRef.current;
    const isStale = () => requestId !== requestRef.current;

    setLoading(true);
    setError(null);

    const lookup = await ApiClient.request<CardLookupPayload>(`/cards/by-slug/${encodeURIComponent(slug)}`);
    if (isStale()) return;
    const cardId = lookup.success ? lookup.data?.card?.id : undefined;
    if (!cardId) {
      setRawResponses(null);
      setError(lookup.success ? "Không tìm thấy thiệp theo slug này." : lookup.error || "Không thể tải thiệp.");
      setLoading(false);
      return;
    }

    const res = await ApiClient.request<RsvpStatsPayload>(`/rsvp/${encodeURIComponent(cardId)}/stats`);
    if (isStale()) return;
    if (!res.success || !res.data) {
      setRawResponses(null);
      if (res.status === 401) {
        setError(NEEDS_LOGIN);
      } else if (res.status === 403 || res.status === 404) {
        setError("Tài khoản đang đăng nhập không phải chủ của thiệp này.");
      } else {
        setError(res.error || "Không thể tải danh sách xác nhận.");
      }
      setLoading(false);
      return;
    }

    setRawResponses(res.data.responses ?? []);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const responses = useMemo(() => (rawResponses ? keepLatestPerPerson(rawResponses) : []), [rawResponses]);
  const mergedCount = rawResponses ? rawResponses.length - responses.length : 0;

  const summary = useMemo(() => {
    const attending = responses.filter((r) => r.status === "ATTENDING");
    return {
      attendingCount: attending.length,
      totalAttendingGuests: attending.reduce((sum, r) => sum + r.guestCount, 0),
      declinedCount: responses.filter((r) => r.status === "DECLINED").length,
      undecidedCount: responses.filter((r) => r.status === "UNDECIDED").length,
    };
  }, [responses]);

  const visibleResponses = useMemo(
    () => (filter === "ALL" ? responses : responses.filter((r) => r.status === filter)),
    [responses, filter]
  );

  const copyAttendingNames = async () => {
    const names = responses
      .filter((r) => r.status === "ATTENDING")
      .map((r, idx) => `${idx + 1}. ${r.fullName}${r.guestCount > 1 ? ` (+${r.guestCount - 1})` : ""}`)
      .join("\n");
    if (!names) return;
    try {
      await navigator.clipboard.writeText(names);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Bỏ qua lỗi clipboard
    }
  };

  if (error === NEEDS_LOGIN) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-[#F2DCE3] shadow-sm text-center space-y-3">
        <div className="mx-auto size-12 rounded-2xl bg-[#FDF4F6] border border-[#F2DCE3] flex items-center justify-center text-[#B67283]">
          <LogIn className="size-5" />
        </div>
        <p className="text-sm text-[#4A3339] font-semibold">Cần đăng nhập tài khoản chủ thiệp để xem danh sách</p>
        <p className="text-xs text-[#755860]">Danh sách xác nhận tham dự chỉ hiển thị cho chủ thiệp đã đăng nhập.</p>
        <a
          href="/?auth=login&redirect=%2Fgui-thiep"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D494A3] text-white text-xs font-bold"
        >
          Đăng nhập
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F2DCE3] shadow-[0_14px_38px_rgba(168,98,116,0.1)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#4A3339] flex items-center gap-1.5">
            <Users className="size-4 text-[#B67283]" />
            Danh sách xác nhận tham dự
          </h2>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-[#FDF4F6] border border-[#F2DCE3] text-[#A36172] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            <span>Tải lại</span>
          </button>
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        {rawResponses && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <SummaryTile label="Sẽ đến" value={summary.attendingCount} />
              <SummaryTile label="Tổng số người đến" value={summary.totalAttendingGuests} />
              <SummaryTile label="Không đến" value={summary.declinedCount} />
              <SummaryTile label="Chưa quyết định" value={summary.undecidedCount} />
            </div>

            {mergedCount > 0 && (
              <p className="text-[11px] text-[#967880]">
                Đã gộp {mergedCount} lượt gửi trùng (cùng tên và số điện thoại), chỉ giữ lượt mới nhất.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      filter === f.key
                        ? "bg-[#D494A3] border-[#D494A3] text-white"
                        : "bg-white border-[#EFE0E5] text-[#755860] hover:border-[#D494A3]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void copyAttendingNames()}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#EFE0E5] text-[#755860] text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                <span>{copied ? "Đã copy" : "Copy danh sách sẽ đến"}</span>
              </button>
            </div>

            {visibleResponses.length === 0 ? (
              <p className="text-xs text-[#967880] text-center py-6">Chưa có ai trong mục này.</p>
            ) : (
              <ul className="divide-y divide-[#F5E9ED]">
                {visibleResponses.map((r) => (
                  <li key={r.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-[#4A3339] truncate">{r.fullName}</p>
                      <p className="text-[11px] text-[#755860]">
                        {SIDE_LABEL[r.side]} · {r.guestCount} người
                        {r.phone ? ` · ${r.phone}` : ""}
                      </p>
                      {r.note && <p className="text-[11px] text-[#967880] italic">“{r.note}”</p>}
                      <p className="text-[10px] text-[#B9A3AA]">{new Date(r.createdAt).toLocaleString("vi-VN")}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_CLASS[r.status]}`}
                    >
                      {STATUS_LABEL[r.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-[#FDF4F6] border border-[#F2DCE3] p-3 text-center">
      <p className="text-lg font-bold text-[#4A3339]">{value}</p>
      <p className="text-[10px] font-semibold text-[#755860] uppercase tracking-wide">{label}</p>
    </div>
  );
}