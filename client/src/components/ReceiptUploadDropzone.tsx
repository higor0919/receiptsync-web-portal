import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import ReceiptConfirmDialog, {
  type ScanResult,
} from "@/components/ReceiptConfirmDialog";

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 90_000;

type Stage = "idle" | "uploading" | "scanning";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read file."));
        return;
      }
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Read error."));
    reader.readAsDataURL(file);
  });
}

interface ReceiptUploadDropzoneProps {
  /** Fired after the confirmation dialog saves a receipt, with the new
   *  MerchantMaster id.  Parent typically sets selectedId to open the
   *  detail panel automatically. */
  onReceiptSaved?: (merchantId: number) => void;
}

export default function ReceiptUploadDropzone({
  onReceiptSaved,
}: ReceiptUploadDropzoneProps = {}) {
  const { t } = useTranslation();
  const utils = trpc.useUtils();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const uploadMutation = trpc.receipts.upload.useMutation();

  const pollUntilDone = useCallback(
    async (scanJobId: number) => {
      const deadline = Date.now() + POLL_TIMEOUT_MS;
      while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        try {
          const status = await utils.client.receipts.uploadStatus.query({
            scanJobId,
          });
          if (status.status === "completed") {
            return { ok: true, status } as const;
          }
          if (status.status === "failed") {
            return { ok: false, status } as const;
          }
        } catch {
          // Transient errors during polling are non-fatal; we'll retry.
        }
      }
      return { ok: false, status: null } as const;
    },
    [utils]
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!ALLOWED_MIMES.has(file.type)) {
        toast.error(
          t(
            "upload.error.invalidType",
            "Unsupported file type. Use JPG, PNG, WebP, or HEIC."
          )
        );
        return;
      }
      if (file.size === 0) {
        toast.error(t("upload.error.empty", "File is empty."));
        return;
      }
      if (file.size > MAX_BYTES) {
        toast.error(t("upload.error.tooBig", "File too large (max 10 MB)."));
        return;
      }

      setStage("uploading");
      const uploadingToastId = toast.loading(
        t("upload.toast.uploading", "Uploading receipt…")
      );

      try {
        const fileBase64 = await fileToBase64(file);
        const { scanJobId } = await uploadMutation.mutateAsync({
          fileBase64,
          mime: file.type as
            | "image/jpeg"
            | "image/png"
            | "image/webp"
            | "image/heic"
            | "image/heif",
          filename: file.name,
        });

        setStage("scanning");
        toast.loading(
          t("upload.toast.scanning", "Scanning receipt with OCR…"),
          { id: uploadingToastId }
        );

        const result = await pollUntilDone(scanJobId);
        if (result.ok && result.status?.data) {
          // OCR succeeded — dismiss the loading toast and open the
          // confirmation dialog so the user can review/edit/save.
          toast.dismiss(uploadingToastId);
          setScanResult(result.status.data as ScanResult);
          setConfirmOpen(true);
        } else if (result.status?.status === "failed") {
          toast.error(
            t(
              "upload.toast.failed",
              "Could not extract data from this receipt. Try a clearer photo."
            ),
            { id: uploadingToastId }
          );
        } else {
          toast.error(
            t(
              "upload.toast.timeout",
              "Scanning is taking longer than expected. Check your receipts list shortly."
            ),
            { id: uploadingToastId }
          );
          // Even if we timed out polling, the Celery job may still complete.
          await utils.receipts.list.invalidate();
        }
      } catch (err: unknown) {
        const message =
          (err as { message?: string })?.message ?? "Upload failed.";
        toast.error(message, { id: uploadingToastId });
      } finally {
        setStage("idle");
        if (inputRef.current) {
          inputRef.current.value = "";
        }
      }
    },
    [pollUntilDone, t, uploadMutation, utils]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile]
  );

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile]
  );

  const busy = stage !== "idle";

  return (
    <>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !busy && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-disabled={busy}
        aria-label={t("upload.aria", "Upload a receipt")}
        className={[
          "rounded-2xl border-2 border-dashed transition-colors",
          "px-6 py-8 flex flex-col items-center justify-center gap-2",
          busy ? "cursor-wait" : "cursor-pointer",
          isDragging
            ? "border-violet-500 bg-violet-50"
            : "border-violet-200 bg-white hover:border-violet-300 hover:bg-violet-50/30",
        ].join(" ")}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="hidden"
          onChange={onInputChange}
          disabled={busy}
        />
        {busy ? (
          <>
            <Loader2 className="w-6 h-6 text-violet-600 animate-spin" />
            <p className="text-sm text-violet-800 font-medium">
              {stage === "uploading"
                ? t("upload.label.uploading", "Uploading…")
                : t("upload.label.scanning", "Scanning…")}
            </p>
          </>
        ) : (
          <>
            <Upload className="w-6 h-6 text-violet-600" />
            <p className="text-sm text-gray-800 font-medium">
              {t(
                "upload.label.idle",
                "Drop a receipt here, or click to choose a file"
              )}
            </p>
            <p className="text-xs text-gray-500">
              {t("upload.label.formats", "JPG · PNG · WebP · HEIC · up to 10 MB")}
            </p>
          </>
        )}
      </div>

      <ReceiptConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        scanData={scanResult}
        onSaved={(merchantId) => {
          setScanResult(null);
          onReceiptSaved?.(merchantId);
        }}
      />
    </>
  );
}
