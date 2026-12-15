"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  opportunities, submitBid, watchOpportunity, withdrawBid,
  type Opportunity, type OpportunitySnapshot,
} from "@/services/competitive-requests";

const phases = { PUBLISHED: "Open", REVIEW: "Under review", AWARD_PENDING: "Awaiting award approval", AWARDED: "Awarded", CLOSED: "Closed" };
const date = (value: string) => new Date(value).toLocaleString();
const money = (minor: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "ETB" }).format(minor / 100);
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function Opportunities() {
  const [rows, setRows] = useState<Opportunity[] | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [myBids, setMyBids] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const records = await opportunities(controller.signal);
        if (!controller.signal.aborted && records) {
          setRows(records);
          setError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 8000);
      }
    }
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  const displayed = rows?.filter(row => !myBids || row.hasOwnBid);
  return <main className="min-w-0 space-y-6">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight">Opportunities</h1>
      <p className="mt-2 text-sm text-muted-foreground">Find buyer requests and manage your sealed bids.</p>
    </header>
    <div className="flex gap-2" aria-label="Opportunity filters">
      <Button size="sm" variant={myBids ? "outline" : "secondary"} aria-pressed={!myBids} onClick={() => setMyBids(false)}>All opportunities</Button>
      <Button size="sm" variant={myBids ? "secondary" : "outline"} aria-pressed={myBids} onClick={() => setMyBids(true)}>My bids</Button>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {rows === null && !error && <p role="status">Loading opportunities…</p>}
    {displayed?.length === 0 && <p className="rounded-xl border border-dashed p-6 text-muted-foreground">
      {myBids ? "You haven’t submitted any bids yet." : "No opportunities yet."}</p>}
    {!!displayed?.length && <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-muted-foreground"><tr>
          <th scope="col" className="p-4">Request</th><th scope="col" className="p-4">Deadline</th><th scope="col" className="p-4">Status</th>
        </tr></thead>
        <tbody>{displayed.map(row => <tr key={row.id} className="border-t hover:bg-muted/30">
          <td className="p-4"><button className="text-left font-medium text-primary hover:underline" type="button"
            aria-pressed={selection === row.id} onClick={() => setSelection(row.id)}>{row.title}</button>
            <p className="mt-1 text-xs text-muted-foreground">{row.organization} · {row.location}</p></td>
          <td className="whitespace-nowrap p-4">{date(row.closesAt)}</td>
          <td className="whitespace-nowrap p-4">{phases[row.phase]}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    {selection && <OpportunityDetails key={selection} id={selection} close={() => setSelection(null)} />}
  </main>;
}

function OpportunityDetails({ id, close }: { id: string; close: () => void }) {
  const [snapshot, setSnapshot] = useState<OpportunitySnapshot>();
  const [failure, setFailure] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let cursor = "";
    async function update() {
      const started = Date.now();
      try {
        const current = await watchOpportunity(id, controller.signal, cursor);
        if (controller.signal.aborted) return;
        if (current) {
          cursor = current.cursor;
          setSnapshot(current);
        }
        setFailure("");
        timer = setTimeout(update, Math.max(0, 1000 - (Date.now() - started)));
      } catch (error) {
        if (controller.signal.aborted) return;
        setFailure(errorMessage(error));
        timer = setTimeout(update, 4000);
      }
    }
    void update();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, refresh]);

  useEffect(() => {
    if (!snapshot) return;
    const duration = Date.parse(snapshot.request.closesAt) - Date.parse(snapshot.serverTime);
    const started = performance.now();
    const tick = () => setRemaining(Math.max(0, Math.ceil((duration - (performance.now() - started)) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [snapshot]);

  const request = snapshot?.request;
  const bid = snapshot?.ownBid;
  return <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
    <header className="flex items-start justify-between gap-4">
      <div><h2 className="text-lg font-semibold">{request?.title ?? "Request details"}</h2>
        {request && <p className="text-sm text-muted-foreground">{request.organization} · {request.location}</p>}</div>
      <Button variant="outline" size="sm" onClick={close}>Close</Button>
    </header>
    {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
    {!request && !failure && <p role="status">Loading request…</p>}
    {request && <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/60 p-3 text-sm">
        <span>{phases[request.phase]}</span><span>Deadline {date(request.closesAt)}</span>
        {request.phase === "PUBLISHED" && remaining > 0 && <span className="tabular-nums">
          {Math.floor(remaining / 3600)}h {Math.floor(remaining / 60) % 60}m {remaining % 60}s left
        </span>}
        {request.bidCount !== null && <span>{request.bidCount} active bids</span>}
      </div>
      <div><h3 className="font-medium">Scope</h3><p className="whitespace-pre-wrap break-words text-sm">{request.scope}</p></div>
      <div><h3 className="font-medium">Evaluation criteria</h3><p className="whitespace-pre-wrap break-words text-sm">{request.criteria}</p></div>
      {bid && <p className="rounded-lg border p-3 text-sm" role="status">
        {request.outcome === "WON" ? "Your bid was selected." : request.outcome === "NOT_SELECTED" ? "Another bid was selected." :
          bid.withdrawn ? "Bid withdrawn." : `Bid received · ${money(bid.priceMinor)} · Revision ${bid.revision} · ${date(bid.submittedAt)}`}
      </p>}
      {bid?.receipt && <Button type="button" variant="outline" size="sm" onClick={() => {
        const file = new Blob([JSON.stringify(bid.receipt, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = `kite-bid-${bid.id}-r${bid.revision}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>Download private bid receipt</Button>}
      {snapshot && request.phase === "PUBLISHED" && <BidForm key={bid?.revision ?? 0} snapshot={snapshot}
        closed={remaining === 0} refresh={() => setRefresh(value => value + 1)} />}
    </div>}
  </section>;
}

function BidForm({ snapshot, closed, refresh }: { snapshot: OpportunitySnapshot; closed: boolean; refresh: () => void }) {
  const { request, ownBid } = snapshot;
  const [price, setPrice] = useState(ownBid ? String(ownBid.priceMinor / 100) : "");
  const [proposal, setProposal] = useState(ownBid?.proposal ?? "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const canSubmit = !ownBid || request.allowRevision;
  async function perform(action: () => Promise<unknown>) {
    setPending(true);
    setError("");
    try {
      await action();
      refresh();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(price) || !Number.isFinite(Number(price)) || Number(price) <= 0 || !proposal.trim()) {
      setError("Enter a positive ETB amount with up to two decimal places and describe your proposal.");
      return;
    }
    void perform(() => submitBid(request.id, Math.round(Number(price) * 100), proposal.trim(), ownBid?.revision ?? 0));
  }
  return <form onSubmit={save} className="space-y-3 border-t pt-4">
    <p className="text-sm text-muted-foreground">The buyer can read bids after the deadline. {request.allowRevision ? "Revisions allowed." : "One submission per provider."} {request.allowWithdrawal ? "Withdrawal allowed." : "Withdrawal disabled."}</p>
    {canSubmit && <div className="space-y-3">
      <label className="block space-y-1 text-sm font-medium"><span>Bid total (ETB)</span>
        <Input inputMode="decimal" value={price} onChange={event => setPrice(event.target.value)} required disabled={closed || pending} /></label>
      <label className="block space-y-1 text-sm font-medium"><span>Proposal and price breakdown</span>
        <textarea className="min-h-28 w-full rounded-md border bg-background p-3" maxLength={8000} value={proposal}
          onChange={event => setProposal(event.target.value)} required disabled={closed || pending} /></label>
      <Button type="submit" disabled={closed || pending}>{ownBid ? "Submit revised bid" : "Submit sealed bid"}</Button>
    </div>}
    {ownBid && request.allowWithdrawal && !ownBid.withdrawn &&
      <Button type="button" variant="outline" disabled={closed || pending}
        onClick={() => {
          if (window.confirm("Withdraw this bid? The buyer will no longer be able to select it.")) {
            void perform(() => withdrawBid(request.id, ownBid.revision));
          }
        }}>Withdraw bid</Button>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>;
}
