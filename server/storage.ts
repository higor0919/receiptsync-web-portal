// Storage helpers — receipt images are stored by Django at /home/receiptsync/media/
// The portal reads image_paths from MerchantMaster (JSON array of relative paths)
// and serves them via the Django media URL.

const MEDIA_BASE_URL = process.env.MEDIA_BASE_URL ?? "https://receiptsync.net/media";

export function getReceiptImageUrl(relativePath: string): string {
  return `${MEDIA_BASE_URL}/${relativePath.replace(/^\/+/, "")}`;
}
