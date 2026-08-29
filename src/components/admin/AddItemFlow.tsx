"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { BarcodeScanner } from "@/components/staff/BarcodeScanner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Icon } from "@/components/ui/Icon";
import { compressImage } from "@/lib/compress-image";

export function AddItemFlow({
  onClose,
  onCreated,
  onAlreadyListed,
}: {
  onClose: () => void;
  onCreated: () => void;
  onAlreadyListed: (item: {
    id: string;
    barcode: string;
    name: string;
    basePrice: number;
    photoUrl: string | null;
  }) => void;
}) {
  const utils = trpc.useUtils();
  const [barcode, setBarcode] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const createItem = trpc.items.create.useMutation({
    onSuccess: () => onCreated(),
  });

  async function handleBarcode(code: string) {
    const trimmed = code.trim();
    if (!trimmed) return;
    try {
      const existing = await utils.items.getByBarcode.fetch({ barcode: trimmed });
      if (existing) {
        onAlreadyListed(existing);
        return;
      }
    } catch {
      // continue to add form
    }
    setBarcode(trimmed);
  }

  async function handlePhoto(file: File | undefined) {
    setPhotoError(null);
    if (!file) {
      setPhotoUrl(null);
      return;
    }
    try {
      setPhotoUrl(await compressImage(file));
    } catch {
      setPhotoError("Could not read that photo. Try another one.");
      setPhotoUrl(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background pt-safe">
      <header className="flex h-touch-target shrink-0 items-center justify-between border-b border-outline-variant px-4">
        <h2 className="font-headline text-lg">Scan the barcode</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-hover"
          aria-label="Close"
        >
          <Icon name="close" size={22} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        <BarcodeScanner onScan={handleBarcode} active={!barcode} className="min-h-[56dvh] flex-1" />

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (manualBarcode.trim()) handleBarcode(manualBarcode.trim());
          }}
        >
          <Input
            placeholder="Or type the barcode"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Next
          </Button>
        </form>
      </div>

      {barcode && (
        <div className="absolute inset-0 z-10 flex items-start justify-center bg-inverse-surface/50 p-4 pt-16">
          <div className="elevated w-full max-w-sm rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="font-headline text-lg">New item</h3>
                <p className="font-data text-on-surface-variant">{barcode}</p>
              </div>
              <button
                type="button"
                onClick={() => setBarcode(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-hover"
                aria-label="Scan again"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <form
              className="space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                const basePrice = parseFloat(price);
                if (!name.trim() || !Number.isFinite(basePrice) || basePrice <= 0) return;
                createItem.mutate({
                  barcode,
                  name: name.trim(),
                  basePrice,
                  photoUrl: photoUrl ?? undefined,
                });
              }}
            >
              <Input
                placeholder="Item name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Price (₱)"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />

              <label className="block">
                <span className="mb-1 block font-label-md text-on-surface">Photo (optional)</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="block w-full text-sm text-on-surface-variant file:mr-3 file:rounded-lg file:border-0 file:bg-secondary-container file:px-3 file:py-2 file:font-medium file:text-on-secondary-container"
                  onChange={(e) => handlePhoto(e.target.files?.[0])}
                />
              </label>
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className="h-24 w-full rounded-lg object-cover" />
              )}
              {photoError && <p className="text-sm text-error">{photoError}</p>}
              {createItem.error && (
                <p className="text-sm text-error">{createItem.error.message}</p>
              )}

              <div className="flex gap-2 pt-1">
                <Button type="submit" disabled={createItem.isPending} className="flex-1">
                  Save item
                </Button>
                <Button type="button" variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
