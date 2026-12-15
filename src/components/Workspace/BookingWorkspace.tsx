"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Columns3, Link2, Plus, RefreshCw } from "lucide-react";
import { api, ApiError } from "@/services/api";
import { canAssignStaff, shortDay, today } from "@/services/staff";
import { defaultWorkspaceSettings, type BookingWorkspace as WorkspaceData, type FieldType, type WorkspaceColumn,
  type WorkspaceRecord, type WorkspaceSettings, type WorkspaceView } from "@/services/workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/shell/fields";
import AssignStaffDialog from "@/components/Staff/AssignStaffDialog";
import OrderDetails from "@/components/Orders/OrderDetails";
import { useT } from "@/i18n/I18nProvider";
import { WorkspaceTable, workspaceSelect } from "./WorkspaceTable";

const label = (status: string) => status.toLowerCase().replaceAll("_", " ");

export default function BookingWorkspace({ sharedView, booking, onCloseBooking }: {
  sharedView?: string; booking?: string | null; onCloseBooking?: () => void;
}) {
  const { t, locale } = useT();
  const [data, setData] = useState<WorkspaceData>();
  const [settings, setSettings] = useState(defaultWorkspaceSettings);
  const [viewId, setViewId] = useState("");
  const [team, setTeam] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<"columns" | "view" | null>(null);
  const [assigning, setAssigning] = useState<WorkspaceRecord>();
  const [error, setError] = useState("");
  const [needsIdentity, setNeedsIdentity] = useState(false);
  const [notice, setNotice] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const request = sharedView ? api.getSharedBookingWorkspace(sharedView, controller.signal) : api.getBookingWorkspace(controller.signal);
    request.then(result => {
      if (controller.signal.aborted) return;
      setData(result);
      if (sharedView) setSettings(result.views[0]?.settings ?? defaultWorkspaceSettings);
    }).catch(cause => {
      if (!controller.signal.aborted) {
        setData(undefined);
        const requiresFayda = cause instanceof ApiError && cause.problem.code === "FAYDA_VERIFICATION_REQUIRED";
        setNeedsIdentity(requiresFayda);
        setError(requiresFayda ? "" : (cause as Error).message);
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    if (!sharedView) void api.getTeam().then(members => {
      if (!controller.signal.aborted) setTeam(Object.fromEntries(members.map(member => [member.id, member.name])));
    }).catch(() => {});
    return () => controller.abort();
  }, [sharedView, reload]);

  const refresh = () => { setError(""); setNeedsIdentity(false); setLoading(true); setReload(value => value + 1); };
  const activeView = data?.views.find(view => view.id === viewId);
  const statuses = Array.from(new Set([...(data?.rows.map(row => row.status) ?? []), settings.status])).filter(Boolean).sort();
  const query = settings.query.trim().toLowerCase();
  const currentDate = today();
  const rows = data?.rows.filter(row => row.id.toLowerCase().includes(query)
    && (!settings.status || row.status === settings.status)
    && (!settings.upcoming || row.startDate >= currentDate)) ?? [];

  function chooseView(id: string) {
    setViewId(id);
    setNotice("");
    setManualLink("");
    setSettings(data?.views.find(view => view.id === id)?.settings ?? defaultWorkspaceSettings);
  }

  async function saveCell(record: string, column: string, value: string) {
    const saved = await api.saveWorkspaceCell(record, column, value);
    setData(current => current && ({
      ...current,
      cells: [...current.cells.filter(cell => cell.recordId !== record || cell.columnId !== column), saved],
    }));
  }

  async function copyLink() {
    if (!activeView?.shared) return;
    const url = new URL(`/my-work/board/${activeView.id}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied. Teammates can open it after signing in.");
    } catch {
      setManualLink(url);
      setNotice("Select the team link below to copy it.");
    }
  }

  return <section className="grid min-w-0 gap-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        {sharedView && <Link href="/my-work" className="inline-flex items-center gap-2 text-sm text-primary">
          <ArrowLeft className="size-4" />My work
        </Link>}
        <h1 className="text-2xl font-semibold tracking-tight">{sharedView ? data?.views[0]?.name ?? "Shared booking view" : t("nav.orders")}</h1>
        <p className="text-sm text-muted-foreground">{sharedView ? "Bookings assigned to you in this shared view." : t("ord.description")}</p>
      </div>
      <Button variant="outline" disabled={loading} onClick={refresh}><RefreshCw className={loading ? "animate-spin" : ""} />{t("ord.refresh")}</Button>
    </header>
    {error && <FormError>{error}</FormError>}
    {needsIdentity && <section role="status" className="grid justify-items-start gap-2 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">Verify your identity to view {sharedView ? "assigned bookings" : "orders"}</h2>
      <p className="text-sm text-muted-foreground">
        {sharedView ? "Ask the provider who shared this view to check the verification required for your account." :
          "Complete your personal Fayda verification, then return to Orders."}
      </p>
      {!sharedView && <Button asChild size="sm"><Link href="/verify-identity">Verify identity</Link></Button>}
    </section>}
    {notice && <p className="text-sm text-muted-foreground" role="status">{notice}</p>}
    {!data && loading && <p role="status" className="p-4 text-sm text-muted-foreground">{t("ord.loading")}</p>}
    {data && <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
      {!sharedView && <div className="grid gap-3 border-b p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Saved view" className={workspaceSelect} value={viewId} onChange={event => chooseView(event.target.value)}>
            <option value="">All bookings</option>
            {data.views.map(view => <option key={view.id} value={view.id}>{view.name}{view.shared ? " · Shared" : ""}</option>)}
          </select>
          <Button variant="outline" size="sm" onClick={() => setDialog("columns")} disabled={loading}><Columns3 />Columns</Button>
          <Button variant="outline" size="sm" onClick={() => setDialog("view")} disabled={loading}>Save view</Button>
          {activeView?.shared && <Button variant="outline" size="sm" onClick={() => void copyLink()}><Link2 />Copy team link</Button>}
          {activeView?.shared && manualLink && <Input readOnly aria-label="Team link" className="max-w-96 font-mono text-xs"
            value={manualLink} onFocus={event => event.currentTarget.select()} />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input className="max-w-64" type="search" maxLength={100} aria-label="Booking reference" placeholder="Search booking reference"
            value={settings.query} onChange={event => setSettings(current => ({ ...current, query: event.target.value }))} />
          <select aria-label="Booking status" className={`${workspaceSelect} capitalize`} value={settings.status}
            onChange={event => setSettings(current => ({ ...current, status: event.target.value }))}>
            <option value="">All booking statuses</option>
            {statuses.map(status => <option key={status} value={status}>{label(status)}</option>)}
          </select>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.upcoming} onChange={event => setSettings(current => ({ ...current, upcoming: event.target.checked }))} />
            Upcoming only
          </label>
        </div>
      </div>}
      <p className="px-4 py-3 text-xs text-muted-foreground" role="status">
        {loading ? "Refreshing bookings…" : `${rows.length} of ${data.rows.length} recent bookings`}
      </p>
      <WorkspaceTable label={sharedView ? "Shared bookings" : t("nav.orders")} rows={rows}
        empty={<div className="px-4 py-8 text-center text-sm">
          {!sharedView && data.rows.length === 0 ? <>
            <p className="font-medium">{t("ord.none")}</p>
            <p className="mt-1 text-muted-foreground">{t("ord.noneText")}</p>
          </> : <p className="text-muted-foreground">No bookings match this view.</p>}
        </div>}
        fields={data.board.columns.filter(column => !settings.hidden.includes(column.id))}
        values={new Map(data.cells.map(cell => [`${cell.recordId}/${cell.columnId}`, cell.value]))}
        onSave={sharedView ? undefined : saveCell}
        fixed={[
          { label: "Booking", render: row => sharedView ? <span className="font-mono">#{row.id.slice(0, 8)}</span> :
            <Link id={`open-booking-${row.id}`} className="font-mono font-medium text-primary underline-offset-4 hover:underline"
              href={`/orders?booking=${encodeURIComponent(row.id)}`} scroll={false} title={row.id}
              aria-label={t("booking.ref", { ref: row.id.slice(0, 8) })}>#{row.id.slice(0, 8)}</Link> },
          { label: "Rental dates", render: row => row.startDate === row.endDate ? shortDay(row.startDate, locale) : `${shortDay(row.startDate, locale)} – ${shortDay(row.endDate, locale)}` },
          { label: "Booking status", render: row => <Badge variant="outline" className="capitalize">{label(row.status)}</Badge> },
          ...(!sharedView ? [{ label: "Assigned to", render: (row: WorkspaceRecord) => {
            const crew = row.crew.length ? row.crew.map(id => team[id] ?? "Teammate").join(", ") : "";
            return canAssignStaff(row.status) ? <Button size="sm" variant="ghost" onClick={() => setAssigning(row)}
              aria-label={`Assign staff for booking ${row.id.slice(0, 8)}`}>{crew || "Assign staff"}</Button> : crew || "—";
          } }] : []),
        ]} />
    </div>}
    {dialog === "columns" && data && <ColumnDialog columns={data.board.columns} hidden={settings.hidden} onClose={() => setDialog(null)}
      onSave={async (columns, hidden) => {
        const board = await api.updateWorkspaceColumns(data.board.revision, columns);
        setData(current => current && ({ ...current, board }));
        setSettings(current => ({ ...current, hidden }));
        setDialog(null);
      }} />}
    {dialog === "view" && <SaveViewDialog view={activeView} settings={settings} onClose={() => setDialog(null)}
      onSaved={view => {
        setData(current => current && ({ ...current, views: [...current.views.filter(item => item.id !== view.id), view].sort((a, b) => a.name.localeCompare(b.name)) }));
        setViewId(view.id);
        setManualLink("");
        setSettings(view.settings);
        setNotice(view.shared ? "Shared view saved. Copy the team link to share it." : "Private view saved.");
        setDialog(null);
      }} />}
    {assigning && <AssignStaffDialog bookingId={assigning.id} start={assigning.startDate} end={assigning.endDate}
      onClose={() => setAssigning(undefined)} onSaved={refresh} />}
    {!sharedView && data && booking && onCloseBooking && <OrderDetails key={booking} booking={booking} onClose={onCloseBooking} onChanged={refresh} />}
  </section>;
}

function ColumnDialog({ columns, hidden, onClose, onSave }: {
  columns: WorkspaceColumn[];
  hidden: string[];
  onClose: () => void;
  onSave: (columns: WorkspaceColumn[], hidden: string[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState(columns);
  const [hiddenIds, setHiddenIds] = useState(hidden);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function move(index: number, next: number) {
    setDraft(current => {
      const moved = [...current];
      [moved[index], moved[next]] = [moved[next], moved[index]];
      return moved;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try { await onSave(draft, hiddenIds); }
    catch (cause) { setError((cause as Error).message); setSaving(false); }
  }

  return <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl" showCloseButton={!saving}>
      <DialogHeader><DialogTitle>Manage columns</DialogTitle><DialogDescription>Rename or reorder custom fields. Save a view to keep its column visibility.</DialogDescription></DialogHeader>
      <form className="grid gap-4" onSubmit={save}>
        <fieldset disabled={saving} className="grid gap-2">
          {draft.map((column, index) => <div className="flex flex-wrap items-center gap-1.5" key={column.id}>
            <Input aria-label={`Column ${index + 1} name`} className="min-w-28 flex-1" maxLength={60} required value={column.name}
              onChange={event => setDraft(current => current.map(item => item.id === column.id ? { ...item, name: event.target.value } : item))} />
            <select aria-label={`Column ${index + 1} field type`} className={workspaceSelect} value={column.type}
              disabled={columns.some(item => item.id === column.id)}
              onChange={event => setDraft(current => current.map(item => item.id === column.id ? { ...item, type: event.target.value as FieldType } : item))}>
              <option value="TEXT">Text</option><option value="STATUS">Status</option><option value="DATE">Date</option>
            </select>
            <Button type="button" variant="ghost" size="icon" disabled={index === 0} aria-label={`Move ${column.name} up`} onClick={() => move(index, index - 1)}><ArrowUp /></Button>
            <Button type="button" variant="ghost" size="icon" disabled={index === draft.length - 1} aria-label={`Move ${column.name} down`} onClick={() => move(index, index + 1)}><ArrowDown /></Button>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!hiddenIds.includes(column.id)}
              aria-label={`Show ${column.name}`} onChange={event => setHiddenIds(current => event.target.checked ? current.filter(id => id !== column.id) : [...current, column.id])} />Show</label>
          </div>)}
          <Button type="button" variant="outline" className="w-fit" disabled={draft.length >= 20}
            onClick={() => setDraft(current => [...current, { id: crypto.randomUUID(), name: "", type: "TEXT" }])}><Plus />Add column</Button>
        </fieldset>
        {error && <FormError>{error}</FormError>}
        <DialogFooter><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Apply columns"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

function SaveViewDialog({ view, settings, onClose, onSaved }: {
  view?: WorkspaceView; settings: WorkspaceSettings; onClose: () => void; onSaved: (view: WorkspaceView) => void;
}) {
  const [name, setName] = useState(view?.name ?? "");
  const [shared, setShared] = useState(view?.shared ?? false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try { onSaved(await api.saveWorkspaceView(name, shared, settings)); }
    catch (cause) { setError((cause as Error).message); setSaving(false); }
  }

  return <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent showCloseButton={!saving}>
      <DialogHeader><DialogTitle>Save view</DialogTitle><DialogDescription>Keep your current filters and visible columns. Saving with the same name updates that view.</DialogDescription></DialogHeader>
      <form className="grid gap-4" onSubmit={save}>
        <label className="grid gap-2 text-sm">View name<Input required maxLength={60} value={name} disabled={saving} onChange={event => setName(event.target.value)} /></label>
        <label className="flex items-start gap-2 text-sm">
          <input className="mt-1" type="checkbox" checked={shared} disabled={saving} onChange={event => setShared(event.target.checked)} />
          <span>Share with my team<span className="block text-muted-foreground">Signed-in teammates with the link see the visible fields on their assigned bookings.</span></span>
        </label>
        {error && <FormError>{error}</FormError>}
        <DialogFooter><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save view"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
