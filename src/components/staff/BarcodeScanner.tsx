"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

const RETAIL_FORMATS = ["EAN13", "EAN8", "UPCA", "UPCE", "Code128", "Code39", "ITF"] as const;

const FRAME = { width: 0.86, height: 0.28 };
const DECODE_WIDTH = 1280;

type DetectedCode = { text: string };
type Detector = { detect: (image: ImageData) => Promise<DetectedCode[]> };

type TrackCaps = MediaTrackCapabilities & {
  zoom?: { min: number; max: number };
  torch?: boolean;
  focusMode?: string[];
};

function cameraErrorMessage(err: unknown): string {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "Camera needs HTTPS. Open this page over a secure connection.";
  }
  if (typeof navigator !== "undefined" && !navigator.mediaDevices?.getUserMedia) {
    return "This browser cannot use the camera.";
  }

  const name = err instanceof Error ? err.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Allow camera access to scan";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera found on this device";
  }
  if (name === "OverconstrainedError") {
    return "Could not start the camera";
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "Camera is in use by another app";
  }
  return "Could not start the camera";
}

async function getCameraStream(constraints: MediaTrackConstraints): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({ audio: false, video: constraints });
}

async function openRearCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException("Camera API is not available", "NotSupportedError");
  }

  const hd = {
    width: { min: 640, ideal: 1920 },
    height: { min: 480, ideal: 1080 },
    frameRate: { ideal: 30 },
  };

  let stream: MediaStream;
  try {
    stream = await getCameraStream({ facingMode: { ideal: "environment" }, ...hd });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") throw err;
    try {
      stream = await getCameraStream({ facingMode: { ideal: "environment" } });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const rear = devices.find(
      (d) => d.kind === "videoinput" && /back|rear|environment|world/i.test(d.label),
    );
    const currentId = stream.getVideoTracks()[0]?.getSettings().deviceId;
    if (rear && rear.deviceId && rear.deviceId !== currentId) {
      const next = await getCameraStream({ deviceId: { exact: rear.deviceId }, ...hd });
      stream.getTracks().forEach((t) => t.stop());
      stream = next;
    }
  } catch {
    // Keep the stream we already have.
  }

  return stream;
}

async function enhanceCamera(track: MediaStreamTrack): Promise<boolean> {
  const caps = (typeof track.getCapabilities === "function" ? track.getCapabilities() : {}) as TrackCaps;
  const advanced: Array<Record<string, unknown>> = [];

  if (caps.focusMode?.includes("continuous")) {
    advanced.push({ focusMode: "continuous" });
  }
  if (caps.zoom) {
    const target = Math.min(caps.zoom.max, Math.max(caps.zoom.min, 2));
    advanced.push({ zoom: target });
  }
  if (advanced.length) {
    try {
      await track.applyConstraints({ advanced } as unknown as MediaTrackConstraints);
    } catch {
      // Not all browsers accept zoom/focus together.
    }
  }
  return Boolean(caps.torch);
}

function prepareVideo(video: HTMLVideoElement, stream: MediaStream) {
  video.setAttribute("autoplay", "true");
  video.setAttribute("muted", "true");
  video.setAttribute("playsinline", "true");
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
}

function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (video.readyState >= 1 && video.videoWidth > 0) {
      resolve();
      return;
    }

    let settled = false;
    const finish = (ok: boolean, err?: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      video.removeEventListener("loadedmetadata", onReady);
      video.removeEventListener("playing", onReady);
      if (ok) resolve();
      else reject(err);
    };

    const timeout = window.setTimeout(() => {
      if (video.videoWidth > 0) finish(true);
      else finish(false, new Error("Timed out waiting for the camera preview"));
    }, 8000);

    const onReady = () => {
      if (video.videoWidth > 0) finish(true);
    };

    video.addEventListener("loadedmetadata", onReady);
    video.addEventListener("playing", onReady);
    video.play().then(onReady).catch((err) => finish(false, err));
  });
}

function stopCamera(stream: MediaStream | null, video: HTMLVideoElement | null) {
  stream?.getTracks().forEach((track) => track.stop());
  if (video) {
    video.pause();
    video.srcObject = null;
  }
}

function coverSourceRect(videoW: number, videoH: number, elW: number, elH: number) {
  const videoRatio = videoW / videoH;
  const elRatio = elW / Math.max(elH, 1);
  if (videoRatio > elRatio) {
    const sw = videoH * elRatio;
    return { sx: (videoW - sw) / 2, sy: 0, sw, sh: videoH };
  }
  const sh = videoW / elRatio;
  return { sx: 0, sy: (videoH - sh) / 2, sw: videoW, sh };
}

function grabScanRegion(video: HTMLVideoElement, canvas: HTMLCanvasElement): ImageData | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (vw < 8 || vh < 8) return null;

  const { sx, sy, sw, sh } = coverSourceRect(vw, vh, video.clientWidth || vw, video.clientHeight || vh);
  const cropW = sw * FRAME.width;
  const cropH = sh * FRAME.height;
  const cropX = sx + (sw - cropW) / 2;
  const cropY = sy + (sh - cropH) / 2;

  const scale = Math.max(1, Math.min(2.4, DECODE_WIDTH / cropW));
  canvas.width = Math.max(2, Math.round(cropW * scale));
  canvas.height = Math.max(2, Math.round(cropH * scale));

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

let detectorPromise: Promise<Detector> | null = null;

async function createDetector(): Promise<Detector> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
      await prepareZXingModule({
        overrides: {
          locateFile: (path, prefix) => (path.endsWith(".wasm") ? "/zxing_reader.wasm" : `${prefix}${path}`),
        },
        fireImmediately: true,
      });
      return {
        detect: async (image: ImageData) => {
          const codes = await readBarcodes(image, {
            formats: [...RETAIL_FORMATS],
            tryHarder: true,
            tryRotate: true,
            tryInvert: true,
            maxNumberOfSymbols: 1,
          });
          return codes.filter((code) => code.isValid).map((code) => ({ text: code.text }));
        },
      };
    })().catch((err) => {
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

export function BarcodeScanner({
  onScan,
  active = true,
  className,
}: {
  onScan: (barcode: string) => void;
  active?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const lastScan = useRef("");
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!active) {
      lastScan.current = "";
      setTorchOn(false);
      setTorchAvailable(false);
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    let scanning = false;
    const canvas = canvasRef.current ?? document.createElement("canvas");
    canvasRef.current = canvas;

    setError(null);
    setTorchOn(false);
    setTorchAvailable(false);

    (async () => {
      try {
        const detector = await createDetector();
        if (cancelled) return;

        stream = await openRearCamera();
        if (cancelled) {
          stopCamera(stream, video);
          return;
        }

        const track = stream.getVideoTracks()[0] ?? null;
        trackRef.current = track;
        if (track) {
          const hasTorch = await enhanceCamera(track);
          if (!cancelled) setTorchAvailable(hasTorch);
        }

        prepareVideo(video, stream);
        await waitForVideoReady(video);
        if (cancelled) {
          stopCamera(stream, video);
          return;
        }

        const tick = async () => {
          if (cancelled) return;
          if (!scanning && video.readyState >= 2) {
            scanning = true;
            try {
              const frame = grabScanRegion(video, canvas);
              if (frame) {
                const codes = await detector.detect(frame);
                const text = codes[0]?.text?.trim();
                if (text && text !== lastScan.current) {
                  lastScan.current = text;
                  onScanRef.current(text);
                  window.setTimeout(() => {
                    lastScan.current = "";
                  }, 1600);
                }
              }
            } catch {
              // Frame miss — keep scanning.
            } finally {
              scanning = false;
            }
          }
          if (!cancelled) raf = window.setTimeout(() => void tick(), 80);
        };

        void tick();
      } catch (err) {
        stopCamera(stream, video);
        if (!cancelled) setError(cameraErrorMessage(err));
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(raf);
      trackRef.current = null;
      stopCamera(stream, video);
    };
  }, [active, retry]);

  async function toggleTorch() {
    const track = trackRef.current;
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch {
      setTorchAvailable(false);
    }
  }

  const frameLeft = ((1 - FRAME.width) / 2) * 100;
  const frameTop = ((1 - FRAME.height) / 2) * 100;

  return (
    <div
      className={cn(
        "relative min-h-[52dvh] w-full overflow-hidden rounded-2xl border border-outline-variant bg-inverse-surface",
        className,
      )}
    >
      <video
        ref={videoRef}
        className={cn("absolute inset-0 h-full w-full object-cover", error && "opacity-30")}
        autoPlay
        muted
        playsInline
      />
      {!error && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute overflow-hidden rounded-lg border-2 border-secondary-container"
            style={{
              left: `${frameLeft}%`,
              top: `${frameTop}%`,
              width: `${FRAME.width * 100}%`,
              height: `${FRAME.height * 100}%`,
              boxShadow: "0 0 0 9999px rgba(0, 23, 54, 0.45)",
            }}
          >
            <div className="absolute -left-[2px] -top-[2px] h-4 w-4 rounded-tl-lg border-l-4 border-t-4 border-secondary-container" />
            <div className="absolute -right-[2px] -top-[2px] h-4 w-4 rounded-tr-lg border-r-4 border-t-4 border-secondary-container" />
            <div className="absolute -bottom-[2px] -left-[2px] h-4 w-4 rounded-bl-lg border-b-4 border-l-4 border-secondary-container" />
            <div className="absolute -bottom-[2px] -right-[2px] h-4 w-4 rounded-br-lg border-b-4 border-r-4 border-secondary-container" />
            <div className="scan-line absolute left-0 h-[2px] w-full bg-secondary-container shadow-[0_0_8px_2px_rgba(255,173,47,0.55)]" />
          </div>
        </div>
      )}
      {torchAvailable && !error && (
        <button
          type="button"
          onClick={toggleTorch}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-on-surface backdrop-blur"
          aria-label={torchOn ? "Turn light off" : "Turn light on"}
        >
          <Icon name={torchOn ? "flashlight_on" : "flashlight_off"} size={20} />
        </button>
      )}
      <div className="absolute bottom-3 left-0 z-10 flex w-full flex-col items-center gap-2 px-3">
        <span className="rounded-full bg-surface/90 px-3 py-1 text-sm font-medium backdrop-blur">
          {error ?? "Line up the barcode"}
        </span>
        {error && (
          <button
            type="button"
            onClick={() => setRetry((n) => n + 1)}
            className="rounded-full bg-primary px-3 py-1 text-sm font-medium text-on-primary"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
