"use client";

import { useState } from "react";

// Shrinks a picked photo to at most 1200px and JPEG, so uploads stay small and the server only stores JPEGs.
async function toJpeg(file: File) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function PhotoField({ current, original, label, hint }: { current?: string; /** Shown when there is no uploaded photo. */ original?: string; label: string; hint: string }) {
  const [data, setData] = useState("");
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState("");
  const shown = data || (remove ? "" : current) || original;
  return (
    <div className="grid content-start gap-1.5 text-sm font-semibold sm:col-span-2">
      {label}
      <div className="flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of an unsaved data URL */}
        {shown ? <img src={shown} alt={`${label} preview`} className="h-20 w-28 rounded-lg object-cover ring-1 ring-rule" /> : <span className="flex h-20 w-28 items-center justify-center rounded-lg bg-rule/40 text-xs text-muted">No photo</span>}
        <div className="grid gap-2">
          <input
            type="file"
            accept="image/*"
            aria-label={`Upload ${label.toLowerCase()}`}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setError("");
              if (!f) return setData("");
              try { setData(await toJpeg(f)); setRemove(false); } catch { setError("That file couldn't be read as an image."); }
            }}
            className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-mint file:px-3 file:py-2 file:text-sm file:font-bold file:text-green"
          />
          {current && !data && (
            <label className="flex items-center gap-2 text-sm text-navy"><input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} className="h-4 w-4 accent-red" /> Remove current photo</label>
          )}
          {error && <p role="alert" className="text-sm font-semibold text-red">{error}</p>}
        </div>
      </div>
      <input type="hidden" name="photoData" value={data} />
      <input type="hidden" name="removePhoto" value={remove ? "on" : ""} />
      <span className="text-xs font-normal text-muted">{hint}</span>
    </div>
  );
}
