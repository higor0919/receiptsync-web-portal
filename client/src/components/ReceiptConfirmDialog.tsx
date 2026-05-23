import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, Check, X } from "lucide-react";

const MEDIA_BASE_URL = "https://receiptsync.net";

// Shape of the OCR result returned by /api/portal/scan_status/ when scan completes.
// Matches user_app/scan_utils.py:call_openai_and_parse output.
export type ScanResult = {
  merchant_name?: string | null;
  category?: string | null;
  purchase_date?: string | null;
  total_amount?: number | string | null;
  total_tax?: number | string | null;
  tax_rate?: number | null;
  currency?: string | null;
  payment_method?: string | null;
  card_details?: string | null;
  registration_number?: string | null;
  image_paths?: string[];
  items?: Array<{
    item_name?: string;
    quantity?: number;
    total_price?: number;
    tax_rate?: number;
    tax_amount?: number;
  }>;
};

interface ReceiptConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scanData: ScanResult | null;
  /** Called after a successful save with the new MerchantMaster id. */
  onSaved: (merchantId: number) => void;
}

const CATEGORIES = [
  "Groceries",
  "Dining",
  "Convenience",
  "Transport",
  "Shopping",
  "Entertainment",
  "Utilities",
  "Health",
  "Other",
];

function toNumber(v: unknown, fallback = 0): number {
  if (typeof v === "number" && isFinite(v)) return v;
  if (typeof v === "string") {
    const n = parseFloat(v.replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : fallback;
  }
  return fallback;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ReceiptConfirmDialog({
  open,
  onOpenChange,
  scanData,
  onSaved,
}: ReceiptConfirmDialogProps) {
  const { t } = useTranslation();
  const utils = trpc.useUtils();
  const createMutation = trpc.receipts.createFromScan.useMutation();

  const [merchantName, setMerchantName] = useState("");
  const [category, setCategory] = useState("Other");
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [totalAmount, setTotalAmount] = useState("0");
  const [totalTax, setTotalTax] = useState("0");
  const [currency, setCurrency] = useState("USD");
  const [paymentMethod, setPaymentMethod] = useState("");

  // Populate the form when scanData changes.
  useEffect(() => {
    if (!scanData) return;
    setMerchantName(scanData.merchant_name ?? "");
    setCategory(scanData.category ?? "Other");
    setPurchaseDate(scanData.purchase_date ?? todayISO());
    setTotalAmount(String(toNumber(scanData.total_amount, 0)));
    setTotalTax(String(toNumber(scanData.total_tax, 0)));
    setCurrency(scanData.currency ?? "USD");
    setPaymentMethod(scanData.payment_method ?? "");
  }, [scanData]);

  const imagePath = scanData?.image_paths?.[0];
  const thumbnailUrl = imagePath
    ? `${MEDIA_BASE_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`
    : null;

  const items = scanData?.items ?? [];

  const isSaving = createMutation.isPending;

  async function handleSave() {
    if (!scanData) return;

    const amount = toNumber(totalAmount, 0);
    if (!merchantName.trim()) {
      toast.error(t("upload.confirm.error.noMerchant", "Merchant name is required."));
      return;
    }
    if (amount <= 0) {
      toast.error(t("upload.confirm.error.noAmount", "Total amount must be greater than 0."));
      return;
    }

    try {
      const result = await createMutation.mutateAsync({
        merchantName: merchantName.trim().slice(0, 200),
        category: (category || "Other").slice(0, 200),
        purchaseDate,
        totalAmount: amount,
        totalTax: toNumber(totalTax, 0),
        taxRate: scanData.tax_rate ?? null,
        currency: (currency || "USD").slice(0, 200),
        paymentMethod: paymentMethod.slice(0, 200),
        cardDetails: (scanData.card_details ?? "").slice(0, 200),
        registrationNumber: (scanData.registration_number ?? "").slice(0, 20),
        imagePaths: scanData.image_paths ?? [],
        items: items.map((it) => ({
          itemName: (it.item_name ?? "").slice(0, 200),
          quantity: Math.max(0, Math.floor(toNumber(it.quantity, 1))),
          totalPrice: toNumber(it.total_price, 0),
        })),
      });

      toast.success(t("upload.confirm.success", "Receipt saved successfully."));
      // Invalidate FIRST so the parent's receipts.list query has the new row
      // in its cache by the time onSaved fires.  onSaved typically sets the
      // selectedId to result.merchantId, which derives `selected` from the
      // list — without the invalidate-first ordering the detail panel would
      // briefly render null.
      await utils.receipts.list.invalidate();
      await utils.receipts.stats.invalidate();
      onSaved(result.merchantId);
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message ??
        t("upload.confirm.error.saveFailed", "Could not save receipt. Please try again.");
      toast.error(message);
    }
  }

  function handleDiscard() {
    if (isSaving) return;
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !isSaving && onOpenChange(o)}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="w-5 h-5 text-emerald-600" />
            {t("upload.confirm.title", "Confirm Receipt Details")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "upload.confirm.subtitle",
              "Review the details below and save to add this receipt to your list."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-5">
          {thumbnailUrl ? (
            <div className="flex flex-col gap-2">
              <img
                src={thumbnailUrl}
                alt={t("upload.confirm.thumbnailAlt", "Receipt")}
                className="rounded-lg border border-violet-100 w-full object-cover aspect-[3/4]"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-lg border border-dashed border-violet-200 aspect-[3/4]">
              <span className="text-xs text-muted-foreground">
                {t("upload.confirm.noThumb", "No preview")}
              </span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {t("upload.confirm.field.merchant", "Merchant")}
              </label>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                disabled={isSaving}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                maxLength={200}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.amount", "Total Amount")}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.currency", "Currency")}
                </label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                  maxLength={10}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.date", "Purchase Date")}
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.category", "Category")}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm bg-white focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.tax", "Tax")}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalTax}
                  onChange={(e) => setTotalTax(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t("upload.confirm.field.payment", "Payment Method")}
                </label>
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none"
                  maxLength={200}
                />
              </div>
            </div>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="mt-4">
            <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
              {t("upload.confirm.items", "Line items")} ({items.length})
            </h4>
            <div className="rounded-lg border border-gray-100 max-h-40 overflow-y-auto">
              <table className="w-full text-sm">
                <tbody>
                  {items.map((item, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-gray-50 last:border-b-0"
                    >
                      <td className="px-3 py-2 text-gray-800">
                        {item.item_name ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-500 w-12">
                        {item.quantity ?? 1}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-800 font-mono text-xs w-24">
                        {toNumber(item.total_price, 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <div className="flex flex-row-reverse gap-3 mt-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "linear-gradient(135deg, #7B5EA7, #4A3570)" }}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {isSaving
              ? t("upload.confirm.saving", "Saving…")
              : t("upload.confirm.save", "Save Receipt")}
          </button>
          <button
            type="button"
            onClick={handleDiscard}
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <X className="w-4 h-4" />
            {t("upload.confirm.discard", "Discard")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
