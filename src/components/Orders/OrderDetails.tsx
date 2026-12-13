"use client";

import { useEffect, useState } from "react";
import { api } from "@/services/api";
import { orderActions, type Order, type OrderTarget, type ChangeRequest } from "@/services/orders";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError } from "@/components/shell/fields";
import HandoverDialog from "@/components/Inventory/HandoverDialog";
import { useT } from "@/i18n/I18nProvider";
import OrderCard from "./OrderCard";
import OrderDecision from "./OrderDecision";

export default function OrderDetails({ booking, onClose, onChanged }: {
  booking: string; onClose: () => void; onChanged: () => void;
}) {
  const { t, err } = useT();
  const [order, setOrder] = useState<Order>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<OrderTarget | null>(null);
  const [changes, setChanges] = useState<ChangeRequest[] | null>(null);
  const [note, setNote] = useState("");
  const [handover, setHandover] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.getOrder(booking, controller.signal).then(item => {
      if (!controller.signal.aborted) setOrder(item);
    }).catch(cause => {
      if (!controller.signal.aborted) setError(err(cause, "ord.loadFailed"));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [booking, err]);

  async function run(operation: () => Promise<unknown>, changed: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (cause) {
      setError(err(cause, "common.requestFailed"));
    } finally {
      if (changed) {
        setPending(null);
        setChanges(null);
        // Reconcile with the server even when the mutation response was uncertain.
        try { setOrder(await api.getOrder(booking)); }
        catch (cause) { setOrder(undefined); setError(err(cause, "ord.loadFailed")); }
        onChanged();
      }
      setBusy(false);
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!busy}
      onCloseAutoFocus={event => {
        const link = document.getElementById(`open-booking-${booking}`);
        if (link) { event.preventDefault(); link.focus(); }
      }}>
      <DialogHeader>
        <DialogTitle>{t("booking.ref", { ref: booking.slice(0, 8) })}</DialogTitle>
        <DialogDescription>{t("ord.details")}</DialogDescription>
      </DialogHeader>
      {loading && <p className="text-sm text-muted-foreground" role="status">{t("ord.loading")}</p>}
      {busy && <p className="text-sm text-muted-foreground" role="status">{t("ord.processing")}</p>}
      {error && <FormError>{error}</FormError>}
      {order && <>
        <OrderCard order={order} busy={busy || !!pending || changes !== null}
          onAction={(_, target) => {
            if (orderActions(order.status).some(action => action.target === target)) setPending(target);
          }}
          onReview={() => void run(async () => {
            const requests = await api.getOrderChanges(booking);
            setNote("");
            setChanges(requests.filter(request => request.status === "OPEN"));
          }, false)}
          onHandover={() => setHandover(true)} />
        <OrderDecision
          busy={busy} pending={pending ? { order, target: pending } : null}
          review={changes ? { order, changes } : null} note={note} onNote={setNote}
          onClose={() => { setPending(null); setChanges(null); }}
          onConfirm={() => { if (pending) void run(() => api.updateOrderStatus(booking, pending), true); }}
          onResolve={(id, approved) => void run(() => api.resolveOrderChange(booking, id, approved, note), true)} />
      </>}
      {handover && <HandoverDialog bookingId={booking} onClose={() => setHandover(false)} />}
    </DialogContent>
  </Dialog>;
}
