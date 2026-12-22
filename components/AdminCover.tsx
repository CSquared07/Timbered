"use client";
import { useState } from "react";
import CoverPicker from "./CoverPicker";
import { setProjectCover } from "@/app/admin/actions";

export default function AdminCover({ id, title, initial }: { id: number; title: string; initial: string }) {
  const [cover, setCover] = useState(initial);
  return (
    <form action={setProjectCover} className="admin-cover">
      <input type="hidden" name="id" value={id} />
      <b>{title}</b>
      <CoverPicker value={cover} onChange={setCover} />
      <button className="btn sm">Save photo</button>
    </form>
  );
}
