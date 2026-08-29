"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";
import { cn } from "@/lib/utils";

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

async function openRearCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException("Camera API is not available", "NotSupportedError");
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" } },
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      throw err;
    }
    return navigator.mediaDevices.getUserMedia({ audio: false, video: true });
  }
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
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const lastScan = useRef("");
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!active) {
      lastScan.current = "";
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let controls: IScannerControls | null = null;
    const reader = new BrowserMultiFormatReader();

    setError(null);

    (async () => {
      try {
        stream = await openRearCamera();
        if (cancelled) {
          stopCamera(stream, video);
          return;
        }

        prepareVideo(video, stream);
        await waitForVideoReady(video);
        if (cancelled) {
          stopCamera(stream, video);
          return;
        }

        controls = await reader.decodeFromVideoElement(video, (result) => {
          if (cancelled || !result) return;
          const text = result.getText();
          if (!text || text === lastScan.current) return;
          lastScan.current = text;
          onScanRef.current(text);
          window.setTimeout(() => {
            lastScan.current = "";
          }, 2000);
        });

        if (cancelled) {
          controls.stop();
          stopCamera(stream, video);
        }
      } catch (err) {
        stopCamera(stream, video);
        if (!cancelled) setError(cameraErrorMessage(err));
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
      stopCamera(stream, video);
    };
  }, [active, retry]);

  return (
    <div className={cn("relative aspect-[16/10] max-h-56 w-full overflow-hidden rounded-2xl border border-outline-variant bg-inverse-surface", className)}>
      <video
        ref={videoRef}
        className={cn("h-full w-full object-cover", error && "opacity-30")}
        autoPlay
        muted
        playsInline
      />
      {!error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative h-[55%] w-[72%] rounded-lg border-2 border-primary/80">
            <div className="absolute -left-[2px] -top-[2px] h-4 w-4 rounded-tl-lg border-l-4 border-t-4 border-primary" />
            <div className="absolute -right-[2px] -top-[2px] h-4 w-4 rounded-tr-lg border-r-4 border-t-4 border-primary" />
            <div className="absolute -bottom-[2px] -left-[2px] h-4 w-4 rounded-bl-lg border-b-4 border-l-4 border-primary" />
            <div className="absolute -bottom-[2px] -right-[2px] h-4 w-4 rounded-br-lg border-b-4 border-r-4 border-primary" />
            <div className="scan-line absolute left-0 top-0 h-[2px] w-full bg-primary shadow-[0_0_8px_2px_rgba(217,119,6,0.45)]" />
          </div>
        </div>
      )}
      <div className="absolute bottom-3 left-0 flex w-full flex-col items-center gap-2 px-3">
        <span className="rounded-full bg-surface/90 px-3 py-1 text-sm font-medium backdrop-blur">
          {error ?? "Scan the barcode"}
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
