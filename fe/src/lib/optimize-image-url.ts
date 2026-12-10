const CLOUDINARY_TRANSFORM_SEGMENT = /\/image\/upload\/[^/]*(?:f_|w_|c_|q_)/;

/** Thêm tham số tối ưu của Cloudinary (định dạng, chất lượng, bề rộng). URL khác hoặc đã có transform giữ nguyên. */
export function optimizeImageUrl(url: string, width = 800): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  if (CLOUDINARY_TRANSFORM_SEGMENT.test(url)) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto:good,w_${width},c_limit/`);
}
