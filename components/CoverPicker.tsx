"use client";
import { useRef, useState } from "react";
import { uploadCover, type UploadResult } from "@/app/create/photoActions";
import { coverUrl, MAX_UPLOAD_BYTES } from "@/lib/photos";

// Shrinks the photo in the browser: max 1600 px wide, saved fresh as a JPEG. That keeps uploads small and drops
// hidden data such as the GPS location some phones store inside photos.
export async function shrink(file: File): Promise<Blob> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error("We couldn't read that photo. Try a JPG or PNG."); }
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.85, 0.75, 0.65, 0.5, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= MAX_UPLOAD_BYTES - 100_000) return blob;
  }
  throw new Error("That photo is too large. Try a smaller one.");
}

export default function CoverPicker({ value, onChange, name = "cover_path", upload = uploadCover }: {
  value: string; onChange: (v: string) => void; name?: string; upload?: (f: FormData) => Promise<UploadResult>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setErr(""); setBusy(true);
    try {
      const blob = await shrink(file);
      const fd = new FormData(); fd.append("photo", new File([blob], "cover.jpg", { type: "image/jpeg" }));
      const r = await upload(fd);
      if ("error" in r) setErr(r.error); else { onChange(r.path); setPreview(URL.createObjectURL(blob)); }
    } catch (e) { setErr(e instanceof Error ? e.message : "The photo couldn't be uploaded."); }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  const src = preview || (value ? coverUrl(value) : "");
  return (
    <div className="cover-picker">
      <input type="hidden" name={name} value={value} />
      {busy && <input type="hidden" name="cover_busy" value="1" />}
      {src ? <img src={src} alt="Cover photo preview" className="cover-prev" /> : <div className="cover-empty">No photo yet</div>}
      <div className="rowf" style={{ margin: "8px 0 0" }}>
        <label className="btn sm alt" style={{ cursor: "pointer" }}>
          {busy ? "Uploading…" : value ? "Change photo" : "Add a photo"}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {value && !busy && <button type="button" className="btn sm alt" onClick={() => { onChange(""); setPreview(""); }}>Remove photo</button>}
      </div>
      <p className="meta" style={{ marginTop: 6 }}>Use your own photo of the finished build. JPG, PNG or WebP. It is shrunk automatically, and the photo is public once the project is published.</p>
      {err && <p className="msg err" role="alert">{err}</p>}
    </div>
  );
}
