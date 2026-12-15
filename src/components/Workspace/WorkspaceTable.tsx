"use client";

import { useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { workspaceStatuses, type WorkspaceColumn } from "@/services/workspace";

type Identified = { id: string };
type FixedColumn<Row> = { label: string; render: (row: Row) => ReactNode };
export const workspaceSelect = "h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm";

/** Typed custom fields alongside source-specific columns. The caller owns persistence and access. */
export function WorkspaceTable<Row extends Identified>({ label, rows, fixed, fields, values, onSave, empty }: {
  label: string;
  rows: Row[];
  fixed: FixedColumn<Row>[];
  fields: WorkspaceColumn[];
  values: ReadonlyMap<string, string>;
  onSave?: (row: string, column: string, value: string) => Promise<void>;
  empty?: ReactNode;
}) {
  return <Table aria-label={label} className="min-w-max">
    <TableHeader className="bg-muted/60"><TableRow>
      {fixed.map(column => <TableHead key={column.label} scope="col" className="px-4">{column.label}</TableHead>)}
      {fields.map(column => <TableHead key={column.id} scope="col" className="px-4">{column.name}</TableHead>)}
    </TableRow></TableHeader>
    <TableBody>
      {rows.length === 0 && empty && <TableRow><TableCell colSpan={fixed.length + fields.length} className="whitespace-normal p-0">{empty}</TableCell></TableRow>}
      {rows.map(row => <TableRow key={row.id}>
      {fixed.map(column => <TableCell key={column.label} className="px-4">{column.render(row)}</TableCell>)}
      {fields.map(column => {
        const value = values.get(`${row.id}/${column.id}`) ?? "";
        return <TableCell key={column.id} className="px-4">
          {onSave ? <FieldEditor key={value} label={`${column.name} for ${row.id.slice(0, 8)}`} column={column}
            value={value} save={next => onSave(row.id, column.id, next)} /> :
            <span className="block max-w-64 whitespace-pre-wrap wrap-anywhere">{value || "—"}</span>}
        </TableCell>;
      })}
    </TableRow>)}</TableBody>
  </Table>;
}

function FieldEditor({ label, column, value, save }: {
  label: string; column: WorkspaceColumn; value: string; save: (value: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function commit(next: string) {
    if (next.trim() === value || saving) return;
    setSaving(true);
    setError("");
    try { await save(next.trim()); }
    catch (cause) {
      setDraft(value);
      setError(cause instanceof Error ? cause.message : "Could not save this field.");
    } finally { setSaving(false); }
  }

  return <div className="min-w-36">
    {column.type === "STATUS" ? <select aria-label={label} disabled={saving} className={workspaceSelect} value={draft}
      onChange={event => { setDraft(event.target.value); void commit(event.target.value); }}>
      <option value="">No status</option>
      {workspaceStatuses.map(status => <option key={status}>{status}</option>)}
    </select> : <Input type={column.type === "DATE" ? "date" : "text"} aria-label={label} disabled={saving}
      className="w-40" placeholder="—" value={draft} maxLength={500} onChange={event => setDraft(event.target.value)}
      onBlur={() => void commit(draft)} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />}
    {error && <p role="alert" className="max-w-40 whitespace-normal text-xs text-destructive">{error}</p>}
  </div>;
}
