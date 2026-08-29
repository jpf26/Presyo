"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";
import { cn } from "@/lib/utils";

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
  const lastScan = useRef("");
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!active || !videoRef.current) {
      lastScan.current = "";
      return;
    }

    const reader = new BrowserMultiFormatReader();
    let controls: IScannerControls | null = null;
    let cancelled = false;

    reader
      .decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
        if (cancelled) return;
        if (result) {
          const text = result.getText();
          if (text !== lastScan.current) {
            lastScan.current = text;
            onScanRef.current(text);
            setTimeout(() => {
              lastScan.current = "";
            }, 2000);
          }
        }
        if (err && err.name !== "NotFoundException") {
          setError("Camera is not available");
        }
      })
      .then((c) => {
        controls = c;
      })
      .catch(() => setError("Allow camera access to scan"));

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [active]);

  return (
    <div className={cn("relative aspect-[16/10] max-h-56 w-full overflow-hidden rounded-2xl border border-outline-variant bg-inverse-surface", className)}>
      <video
        ref={videoRef}
        className={cn("h-full w-full object-cover", error && "opacity-30")}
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
      <div className="absolute bottom-3 left-0 w-full text-center">
        <span className="rounded-full bg-surface/90 px-3 py-1 text-sm font-medium backdrop-blur">
          {error ?? "Scan the barcode"}
        </span>
      </div>
    </div>
  );
}
