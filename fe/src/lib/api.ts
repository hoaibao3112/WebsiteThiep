// Trên browser: luôn dùng "/api" (proxy qua Next.js rewrites — không expose backend URL)
// Trên server (SSR/SSG): dùng internal URL trực tiếp đến backend
export const API_BASE_URL =
  typeof window !== "undefined"
    ? "/api"
    : `${process.env.BACKEND_INTERNAL_URL || process.env.BACKEND_ORIGIN || "http://localhost:5000"}/api`;

let memoryCsrfToken: string | null = null;

export function setApiClientTokens(tokens: { csrfToken?: string | null }) {
  if (tokens.csrfToken !== undefined) memoryCsrfToken = tokens.csrfToken;
}

interface ApiPayload<T> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
  code?: string;
  details?: unknown;
  currentVersion?: number;
  fieldErrors?: Record<string, string[]>;
}

export interface ApiResult<T> extends ApiPayload<T> {
  success: boolean;
  status?: number;
}

export function getCsrfToken(): string | null {
  if (memoryCsrfToken) return memoryCsrfToken;
  if (typeof document !== "undefined" && document.cookie) {
    const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
    if (match) {
      try {
        const decoded = decodeURIComponent(match[1]);
        memoryCsrfToken = decoded;
        return decoded;
      } catch {
        // ignore malformed cookie
      }
    }
  }
  return null;
}

export class ApiClient {
  static async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<ApiResult<T>> {
    const isFormData = options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers as Record<string, string>),
    };
    const method = (options.method || "GET").toUpperCase();
    const token = getCsrfToken();
    if (!["GET", "HEAD", "OPTIONS"].includes(method) && token && !headers["X-CSRF-Token"]) {
      headers["X-CSRF-Token"] = token;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    const signal = options.signal || controller.signal;

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        signal,
        headers,
        credentials: "include",
      });
      clearTimeout(timeoutId);
      const responseCsrf =
        response.headers?.get?.("X-CSRF-Token") ??
        response.headers?.get?.("x-csrf-token") ??
        null;
      if (responseCsrf) setApiClientTokens({ csrfToken: responseCsrf });

      if (response.status === 401) {
        setApiClientTokens({ csrfToken: null });
      }

      let payload: ApiPayload<T>;
      try {
        payload = await response.json();
      } catch {
        return { success: false, status: response.status, error: "Máy chủ trả về dữ liệu không hợp lệ" };
      }
      if (response.ok === false || payload.success === false) {
        if (typeof console !== "undefined" && response.status >= 400) {
          console.error(
            `[API ${response.status}] ${method} ${endpoint}:`,
            JSON.stringify({
              error: payload.error || payload.message,
              code: payload.code,
              details: payload.details,
              fieldErrors: payload.fieldErrors,
            })
          );
        }
        return {
          ...payload,
          success: false,
          status: response.status,
          error: payload.error || payload.message || "Yêu cầu không thể hoàn tất",
          fieldErrors: payload.fieldErrors,
        };
      }
      return { ...payload, success: true, status: response.status };
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
        return {
          success: false,
          error: "Yêu cầu phản hồi quá lâu (hết thời gian chờ). Vui lòng thử lại!",
        };
      }
      return { success: false, error: error instanceof Error ? error.message : "Lỗi kết nối máy chủ" };
    }
  }

  /**
   * PATCH 1 canvas element cụ thể (Phương án C)
   * Nhanh gọn (< 1KB), tiết kiệm bandwidth, auto-save realtime
   */
  static async patchCardElement<T = unknown>(
    cardId: string,
    elementId: string,
    patch: Record<string, unknown>
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/elements/${encodeURIComponent(elementId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  }

  /**
   * Lấy chi tiết 1 canvas element
   */
  static async getCardElement<T = unknown>(
    cardId: string,
    elementId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/elements/${encodeURIComponent(elementId)}`);
  }

  /**
   * Lấy danh sách toàn bộ kiểu phong bì mở đầu từ Backend (không hardcode FE)
   */
  static async getEnvelopeStyles<T = import("@/types/card.types").EnvelopeStyle[]>(): Promise<ApiResult<T>> {
    return ApiClient.request<T>("/envelope-styles");
  }

  /**
   * Lấy cấu hình phong bì của thiệp cụ thể
   */
  static async getCardEnvelopeConfig<T = import("@/types/card.types").EnvelopeConfig>(
    cardId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/envelope-config`);
  }

  /**
   * Lưu cấu hình phong bì mở đầu vào Backend PostgreSQL
   */
  static async updateCardEnvelopeConfig<T = unknown>(
    cardId: string,
    config: import("@/types/card.types").EnvelopeConfig
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/envelope-config`, {
      method: "PATCH",
      body: JSON.stringify(config),
    });
  }

  /**
   * Gửi ảnh kỷ niệm & lời chúc Photobooth từ khách
   */
  static async createWeddingMemory<T = import("@/types/wedding-memory.types").WeddingMemory>(
    slug: string,
    data: FormData | import("@/types/wedding-memory.types").CreateMemoryPayload
  ): Promise<ApiResult<T>> {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    return ApiClient.request<T>(`/cards/${encodeURIComponent(slug)}/memories`, {
      method: "POST",
      body: isFormData ? data : JSON.stringify(data),
    });
  }

  /**
   * Lấy danh sách ảnh kỷ niệm công khai đã duyệt
   */
  static async getWeddingMemories<T = import("@/types/wedding-memory.types").WeddingMemory[]>(
    slug: string,
    limit = 50
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(slug)}/memories?limit=${limit}`);
  }

  /**
   * Lấy danh sách ảnh kỷ niệm cho Host quản lý
   */
  static async getAdminWeddingMemories<T = import("@/types/wedding-memory.types").WeddingMemory[]>(
    cardId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/memories/admin`);
  }

  /**
   * Ẩn/hiện hoặc ghim ảnh (Host)
   */
  static async toggleWeddingMemory<T = import("@/types/wedding-memory.types").WeddingMemory>(
    cardId: string,
    memoryId: string,
    patch: { isApproved?: boolean; isPinned?: boolean }
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/memories/${encodeURIComponent(memoryId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  }

  /**
   * Xóa ảnh kỷ niệm (Host)
   */
  static async deleteWeddingMemory<T = { success: boolean }>(
    cardId: string,
    memoryId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/cards/${encodeURIComponent(cardId)}/memories/${encodeURIComponent(memoryId)}`, {
      method: "DELETE",
    });
  }

  /**
   * URL endpoint Server-Sent Events (SSE) cho Màn hình LED (gọi thẳng backend tránh đệm proxy)
   */
  static getMemoryStreamUrl(slug: string): string {
    const backendOrigin =
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      (API_BASE_URL.startsWith("http") ? API_BASE_URL : "http://localhost:5000/api");
    return `${backendOrigin}/cards/${encodeURIComponent(slug)}/memories/stream`;
  }

  /**
   * Lấy danh sách chữ ký tổng hợp across all cards của account (Dashboard)
   */
  static async getAccountSignatures<T = unknown>(
    params?: { page?: number; limit?: number; cardId?: string }
  ): Promise<ApiResult<T>> {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.cardId) qs.set("cardId", params.cardId);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return ApiClient.request<T>(`/signatures${query}`);
  }

  /**
   * Xóa chữ ký (Host)
   */
  static async deleteSignature<T = { success: boolean }>(
    cardId: string,
    elementId: string,
    signatureId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(
      `/cards/${encodeURIComponent(cardId)}/signature/${encodeURIComponent(elementId)}/${encodeURIComponent(signatureId)}`,
      { method: "DELETE" }
    );
  }

  /**
   * Ẩn/Hiện chữ ký (Host)
   */
  static async toggleSignatureApprove<T = { success: boolean; isApproved: boolean }>(
    cardId: string,
    elementId: string,
    signatureId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(
      `/cards/${encodeURIComponent(cardId)}/signature/${encodeURIComponent(elementId)}/${encodeURIComponent(signatureId)}/approve`,
      { method: "PATCH" }
    );
  }

  /**
   * Lấy danh sách chữ ký theo từng widget (Host)
   */
  static async getCardSignatures<T = unknown>(
    cardId: string,
    elementId: string
  ): Promise<ApiResult<T>> {
    return ApiClient.request<T>(
      `/cards/${encodeURIComponent(cardId)}/signature/${encodeURIComponent(elementId)}/list`
    );
  }

  /**
   * Lấy danh mục tiện ích Addon (Store) kèm quota tài khoản
   */
  static async getAddonsCatalog<T = unknown>(): Promise<ApiResult<T>> {
    return ApiClient.request<T>("/addons");
  }

  /**
   * Tạo đơn hàng mua Addon (VietQR)
   */
  static async createAddonOrder<T = unknown>(
    addonCode: string,
    idempotencyKey?: string
  ): Promise<ApiResult<T>> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    return ApiClient.request<T>("/addons/orders", {
      method: "POST",
      headers,
      body: JSON.stringify({ addonCode }),
    });
  }

  /**
   * Xác nhận đã chuyển khoản ngân hàng cho đơn hàng
   */
  static async submitOrderTransfer<T = unknown>(orderId: string): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/orders/${encodeURIComponent(orderId)}/submit-transfer`, {
      method: "POST",
    });
  }

  /**
   * Lấy chi tiết đơn hàng (polling trạng thái thanh toán)
   */
  static async getOrderDetail<T = unknown>(orderId: string): Promise<ApiResult<T>> {
    return ApiClient.request<T>(`/orders/${encodeURIComponent(orderId)}`);
  }
}
