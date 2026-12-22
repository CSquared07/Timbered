"use client";
import { useState } from "react";
import { useFormState } from "react-dom";
import SuggestInput from "./SuggestInput";
import CoverPicker from "./CoverPicker";
import { CATEGORIES } from "@/lib/types";
import { LIMITS, type RawProject } from "@/lib/projectForm";
import { saveProject, type FormState } from "@/app/create/actions";

let n = 0;
const key = () => ++n;
const withKeys = <T,>(rows: T[]) => rows.map((r) => ({ ...r, _k: key() }));

export default function ProjectForm({ initial, projectId, species, tools, supplies, notice, initialCover = "" }: {
  initial: RawProject; projectId?: number; initialCover?: string; species: string[]; tools: string[]; supplies: string[]; notice?: string;
}) {
  const [state, action] = useFormState<FormState, FormData>(saveProject, {});
  // after a failed save the server sends back what was typed, so nothing is lost
  const start = state.values ?? initial;
  // the photo is kept here, outside the part that resets after an error, so it is never lost
  const [cover, setCover] = useState(initialCover);
  return <Inner key={state.nonce ?? 0} cover={cover} setCover={setCover} start={start} error={state.error} projectId={projectId} action={action} species={species} tools={tools} supplies={supplies} notice={notice} />;
}

function Inner({ cover, setCover, start, error, projectId, action, species, tools, supplies, notice }: {
  cover: string; setCover: (v: string) => void; start: RawProject; error?: string; projectId?: number; action: (f: FormData) => void; species: string[]; tools: string[]; supplies: string[]; notice?: string;
}) {
  const [lumber, setLumber] = useState(() => withKeys(start.lumber));
  const [sup, setSup] = useState(() => withKeys(start.supplies));
  const [tl, setTl] = useState(() => withKeys(start.tools));
  const remove = <T extends { _k: number }>(set: (f: (r: T[]) => T[]) => void, k: number) => set((r) => (r.length > 1 ? r.filter((x) => x._k !== k) : r));

  return (
    <form action={action} className="form pform">
      {projectId !== undefined && <input type="hidden" name="id" value={projectId} />}
      {error && <p className="msg err" role="alert">{error}</p>}
      {notice && <p className="msg ok" role="status">{notice}</p>}

      <fieldset><legend>Cover photo</legend><CoverPicker value={cover} onChange={setCover} /></fieldset>

      <label>Title<input name="title" defaultValue={start.title} maxLength={120} required placeholder="Cedar log coat rack" /></label>
      <div className="row2">
        <label>Category<select name="category" defaultValue={start.category}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Difficulty<select name="difficulty" defaultValue={start.difficulty}><option value="1">Beginner</option><option value="2">Intermediate</option><option value="3">Advanced</option><option value="4">Expert</option></select></label>
      </div>
      <div className="row2">
        <label>Working time (hours)<input name="hours" inputMode="decimal" defaultValue={start.hours} placeholder="3.5" required /></label>
        <label>Main wood (optional)<SuggestInput name="primary_wood" suggestions={species} defaultValue={start.primary_wood} placeholder="cedar" maxLength={40} label="Main wood" /></label>
      </div>
      <label>Description<textarea name="description" rows={4} maxLength={2000} defaultValue={start.description} placeholder="What it is, who it's for, and what makes it good to build." /></label>

      <fieldset><legend>Lumber</legend>
        <p className="meta">Give the smallest board that works. Anyone with that size or bigger gets a full match, and a board up to 2 inches under counts as a close fit. Only add lumber rows you need. Screws, glue and the like go under Supplies.</p>
        {lumber.map((r, i) => (
          <div className="prow lumber" key={r._k}>
            <label>Part<input name="l_name" defaultValue={r.name} maxLength={80} placeholder="Cedar board 1x6" /></label>
            <label>Species<SuggestInput name="l_species" suggestions={species} defaultValue={r.species} maxLength={40} placeholder="cedar" label={`Species, row ${i + 1}`} /></label>
            <label>Min length (in)<input name="l_len" inputMode="decimal" defaultValue={r.len} placeholder="48" /></label>
            <label>Min width (in)<input name="l_wid" inputMode="decimal" defaultValue={r.wid} placeholder="5.5" /></label>
            <label>Qty<input name="l_qty" type="number" min="1" max="999" defaultValue={r.qty} /></label>
            <label>Est. price ($)<input name="l_price" inputMode="decimal" defaultValue={r.price} placeholder="12" /></label>
            <button type="button" className="btn sm alt rm" aria-label={`Remove lumber row ${i + 1}`} onClick={() => remove(setLumber, r._k)}>Remove</button>
          </div>
        ))}
        {lumber.length < LIMITS.lumber && <button type="button" className="btn sm alt" onClick={() => setLumber((r) => [...r, { name: "", species: "", len: "", wid: "", qty: "1", price: "", _k: key() }])}>Add lumber</button>}
      </fieldset>

      <fieldset><legend>Supplies and hardware</legend>
        <p className="meta">Screws, glue, finish, hinges. Start typing to pick a standard name so matching works. Anything new is saved as typed and reviewed.</p>
        {sup.map((r, i) => (
          <div className="prow supply" key={r._k}>
            <label>Item<SuggestInput name="s_name" suggestions={supplies} defaultValue={r.name} placeholder="Wood screws" label={`Supply, row ${i + 1}`} /></label>
            <label>Qty<input name="s_qty" type="number" min="1" max="999" defaultValue={r.qty} /></label>
            <label>Est. price ($)<input name="s_price" inputMode="decimal" defaultValue={r.price} placeholder="6" /></label>
            <button type="button" className="btn sm alt rm" aria-label={`Remove supply row ${i + 1}`} onClick={() => remove(setSup, r._k)}>Remove</button>
          </div>
        ))}
        {sup.length < LIMITS.supplies && <button type="button" className="btn sm alt" onClick={() => setSup((r) => [...r, { name: "", qty: "1", price: "", _k: key() }])}>Add supply</button>}
      </fieldset>

      <fieldset><legend>Tools</legend>
        {tl.map((r, i) => (
          <div className="prow tool" key={r._k}>
            <label>Tool<SuggestInput name="t_name" suggestions={tools} defaultValue={r.name} placeholder="Drill" label={`Tool, row ${i + 1}`} /></label>
            <label>Needed?<select name="t_req" defaultValue={r.req}><option value="required">Required</option><option value="optional">Optional</option></select></label>
            <button type="button" className="btn sm alt rm" aria-label={`Remove tool row ${i + 1}`} onClick={() => remove(setTl, r._k)}>Remove</button>
          </div>
        ))}
        {tl.length < LIMITS.tools && <button type="button" className="btn sm alt" onClick={() => setTl((r) => [...r, { name: "", req: "required", _k: key() }])}>Add tool</button>}
      </fieldset>

      <label>Instructions<textarea name="instructions" rows={10} maxLength={8000} defaultValue={start.instructions} placeholder={"One step per line:\nCut the log to 48 inches.\nSand every surface.\nMark and drill the hook holes."} /></label>
      <p className="meta">Estimated cost is added up from your price estimates. Make clear these are estimates. Only your own work and plans, please. Safety matters: mention eye protection, dust masks and anything risky.</p>

      <div className="rowf">
        <button className="btn alt" name="intent" value="draft">Save draft</button>
        <button className="btn" name="intent" value="publish">Publish</button>
      </div>
    </form>
  );
}
