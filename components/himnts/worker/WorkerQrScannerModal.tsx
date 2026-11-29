"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Keyboard,
  QrCode,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";

import type { AdminBooking } from "@/lib/admin-types";

interface WorkerQrScannerModalProps {
  job: AdminBooking | null;
  submitting: boolean;
  onClose: () => void;
  onVerifyAndStart: (
    job: AdminBooking,
    scannedCode: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

function normalizeToken(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function extractCandidateCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // JSON QR label payload: e.g. {"orderId":"HMT-4821",...}
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const fromJson =
        parsed.orderId ?? parsed.order_id ?? parsed.id ?? parsed.code ?? parsed.sku;
      if (typeof fromJson === "string" && fromJson.trim()) {
        return fromJson.trim();
      }
    } catch {
      // Fall through to raw parsing
    }
  }

  // Prefixed package label format: e.g. HIMNTS:HMT-4821 or PKG:HMT-4821|...
  const orderMatch = trimmed.match(/HMT-\d+/i);
  if (orderMatch) {
    return orderMatch[0].toUpperCase();
  }

  return trimmed;
}

function matchesJobLabel(rawScanned: string, job: AdminBooking): boolean {
  const candidate = normalizeToken(extractCandidateCode(rawScanned));
  const rawNorm = normalizeToken(rawScanned);
  if (!candidate) return false;

  const expectedOrderId = normalizeToken(job.orderId);
  const expectedId = normalizeToken(job.id);
  const expectedTitleSlug = normalizeToken(
    job.packageTitle.replace(/[^a-zA-Z0-9]/g, "")
  );

  return (
    candidate === expectedOrderId ||
    candidate === expectedId ||
    rawNorm.includes(expectedOrderId) ||
    rawNorm.includes(expectedId) ||
    (expectedTitleSlug.length >= 6 && rawNorm.includes(expectedTitleSlug))
  );
}

export function WorkerQrScannerModal({
  job,
  submitting,
  onClose,
  onVerifyAndStart,
}: WorkerQrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handledScanRef = useRef(false);

  const [cameraState, setCameraState] = useState<
    "starting" | "active" | "unavailable"
  >("starting");
  const [cameraMessage, setCameraMessage] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [scanFeedback, setScanFeedback] = useState<{
    type: "idle" | "error" | "success";
    message: string;
    scannedRaw?: string;
  }>({ type: "idle", message: "" });

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const processScannedPayload = useCallback(
    async (rawPayload: string) => {
      if (!job || handledScanRef.current) return;
      const cleaned = rawPayload.trim();
      if (!cleaned) return;

      if (!matchesJobLabel(cleaned, job)) {
        const parsed = extractCandidateCode(cleaned);
        setScanFeedback({
          type: "error",
          message: `LABEL MISMATCH: SCANNED "${parsed}" — EXPECTED "${job.orderId}".`,
          scannedRaw: cleaned,
        });
        return;
      }

      handledScanRef.current = true;
      stopCamera();
      const displayCode = extractCandidateCode(cleaned);
      setScanFeedback({
        type: "success",
        message: `LABEL VERIFIED (${displayCode}) — MARKING JOB IN PROGRESS...`,
        scannedRaw: cleaned,
      });

      const result = await onVerifyAndStart(job, displayCode);
      if (!result.ok) {
        handledScanRef.current = false;
        setScanFeedback({
          type: "error",
          message: result.error || "Failed to update job status.",
        });
      }
    },
    [job, onVerifyAndStart, stopCamera]
  );

  const startCamera = useCallback(async () => {
    if (!job) return;
    stopCamera();
    handledScanRef.current = false;
    setCameraState("starting");
    setCameraMessage("");
    setScanFeedback({ type: "idle", message: "" });

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState("unavailable");
      setCameraMessage(
        "Live camera API is unavailable in this browser. Upload a label photo or enter the package label code below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }

      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      await video.play();
      setCameraState("active");

      const tick = () => {
        if (handledScanRef.current || !videoRef.current || !canvasRef.current) {
          return;
        }
        const vid = videoRef.current;
        if (vid.readyState === vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0) {
          const canvas = canvasRef.current;
          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            const decoded = jsQR(
              imageData.data,
              imageData.width,
              imageData.height,
              { inversionAttempts: "dontInvert" }
            );
            if (decoded?.data) {
              void processScannedPayload(decoded.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraState("unavailable");
      setCameraMessage(
        "Camera permission was blocked or no camera was detected. Use Photo Upload or Manual Label Code below."
      );
    }
  }, [job, processScannedPayload, stopCamera]);

  useEffect(() => {
    if (!job) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) {
        void startCamera();
      }
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      stopCamera();
    };
  }, [job, onClose, startCamera, stopCamera]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !job) return;

    setScanFeedback({ type: "idle", message: "" });
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(
          imageData.data,
          imageData.width,
          imageData.height,
          { inversionAttempts: "attemptBoth" }
        );
        if (decoded?.data) {
          void processScannedPayload(decoded.data);
        } else {
          setScanFeedback({
            type: "error",
            message:
              "NO QR CODE DETECTED IN IMAGE. ENSURE THE PACKAGE LABEL IS WELL-LIT AND CENTERED.",
          });
        }
      };
      img.onerror = () => {
        setScanFeedback({
          type: "error",
          message: "UNABLE TO READ IMAGE FILE. TRY ANOTHER PHOTO.",
        });
      };
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    void processScannedPayload(manualCode);
  };

  if (!job) return null;

  return (
    <div
      aria-labelledby="qr-scanner-modal-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/80 p-4"
      role="dialog"
    >
      <div className="w-full max-w-xl border-2 border-[#111111] bg-white text-[#111111] max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="bg-[#111111] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b border-[#111111]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center bg-[#FF4D00] text-white shrink-0">
              <QrCode className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF4D00]">
                PACKAGE LABEL VERIFICATION {"//"} START JOB
              </p>
              <h2
                className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider"
                id="qr-scanner-modal-title"
              >
                SCAN QR FOR {job.orderId}
              </h2>
            </div>
          </div>

          <button
            aria-label="Close QR scanner"
            className="flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:border-[#FF4D00] hover:bg-[#FF4D00] transition-colors cursor-pointer"
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Target Job Telemetry Strip */}
        <div className="grid grid-cols-2 border-b border-[#111111] bg-[#F9F9F8] divide-x divide-[#111111] font-mono text-[11px] uppercase">
          <div className="px-4 py-2.5">
            <span className="text-zinc-500 block">EXPECTED LABEL ID</span>
            <span className="font-bold text-[#111111]">{job.orderId}</span>
          </div>
          <div className="px-4 py-2.5">
            <span className="text-zinc-500 block">TARGET STATUS</span>
            <span className="font-bold text-[#FF4D00]">IN PROGRESS</span>
          </div>
        </div>

        {/* Camera Viewfinder */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#111111] bg-[#111111]">
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${
                cameraState === "active" ? "opacity-100" : "opacity-0"
              }`}
              muted
              playsInline
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Architectural Targeting Reticle */}
            {cameraState === "active" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-44 w-44 sm:h-52 sm:w-52">
                  <span className="absolute left-0 top-0 h-6 w-6 border-l-4 border-t-4 border-[#FF4D00]" />
                  <span className="absolute right-0 top-0 h-6 w-6 border-r-4 border-t-4 border-[#FF4D00]" />
                  <span className="absolute bottom-0 left-0 h-6 w-6 border-b-4 border-l-4 border-[#FF4D00]" />
                  <span className="absolute bottom-0 right-0 h-6 w-6 border-b-4 border-r-4 border-[#FF4D00]" />
                  <span className="absolute inset-x-2 top-1/2 h-[2px] -translate-y-1/2 bg-[#FF4D00]/80 animate-pulse" />
                </div>
                <span className="absolute bottom-3 left-3 bg-[#111111]/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  ALIGN PACKAGE QR LABEL INSIDE FRAME
                </span>
              </div>
            )}

            {cameraState === "starting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
                <Camera className="h-6 w-6 text-[#FF4D00] animate-pulse" />
                <p className="font-mono text-xs font-bold uppercase tracking-wider">
                  INITIALIZING REAR CAMERA...
                </p>
              </div>
            )}

            {cameraState === "unavailable" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <Camera className="h-7 w-7 text-[#FF4D00]" />
                <p className="font-mono text-xs font-bold uppercase tracking-wider">
                  LIVE CAMERA STANDBY
                </p>
                <p className="max-w-sm text-xs text-zinc-300 leading-relaxed">
                  {cameraMessage}
                </p>
                <button
                  className="inline-flex items-center gap-1.5 border border-white px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => void startCamera()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>RETRY CAMERA</span>
                </button>
              </div>
            )}
          </div>

          {/* Feedback Alert */}
          {scanFeedback.type !== "idle" && (
            <div
              className={`border px-4 py-3 font-mono text-xs font-bold uppercase flex items-start gap-2.5 ${
                scanFeedback.type === "success"
                  ? "border-[#111111] bg-[#F9F9F8] text-[#111111]"
                  : "border-[#FF4D00] bg-[#FF4D00]/10 text-[#FF4D00]"
              }`}
              role="alert"
            >
              {scanFeedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-[#FF4D00] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-[#FF4D00] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-1">
                <p>{scanFeedback.message}</p>
                {scanFeedback.type === "error" && (
                  <button
                    className="underline underline-offset-4 text-[#111111] hover:text-[#FF4D00] cursor-pointer"
                    type="button"
                    onClick={() => {
                      handledScanRef.current = false;
                      setScanFeedback({ type: "idle", message: "" });
                      if (cameraState !== "active") {
                        void startCamera();
                      }
                    }}
                  >
                    CLEAR &amp; RESCAN
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Upload Photo of QR Label */}
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
            <button
              className="flex items-center justify-center gap-2 bg-[#F9F9F8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              disabled={submitting}
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>SCAN FROM LABEL PHOTO</span>
            </button>
            <input
              ref={fileInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              type="file"
              onChange={handleImageUpload}
            />
            <div className="flex items-center justify-center px-4 py-3 bg-white font-mono text-[11px] uppercase text-zinc-600">
              PACKAGE: {job.packageTitle.slice(0, 26)}
            </div>
          </div>

          {/* Manual Label Fallback */}
          <form
            className="border border-[#111111] bg-[#F9F9F8] p-4 space-y-2.5"
            onSubmit={handleManualSubmit}
          >
            <label
              className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
              htmlFor="manual-qr-code"
            >
              <Keyboard className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>MANUAL PACKAGE LABEL FALLBACK (E.G. {job.orderId})</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                className="h-10 flex-1 rounded-none border border-[#111111] bg-white px-3 font-mono text-xs uppercase text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                id="manual-qr-code"
                placeholder={`Enter ${job.orderId} or label text`}
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
              <button
                className="h-10 px-4 rounded-none bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                disabled={submitting || !manualCode.trim()}
                type="submit"
              >
                {submitting ? "UPDATING..." : "VERIFY & START →"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
