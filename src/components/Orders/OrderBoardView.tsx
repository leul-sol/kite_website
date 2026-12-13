import { Inbox, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { orderColumns, orderColumn, type Order, type OrderTarget, type ChangeRequest } from "../../services/orders";
import type { StaffMember } from "@/services/api";
import OrderCard from "./OrderCard";
import OrderDecision from "./OrderDecision";
import { useT } from "@/i18n/I18nProvider";

export default function OrderBoardView(props: {
  orders: Order[]; loading: boolean; error: string; busy: boolean; refresh: () => void;
  onAction: (order: Order, target: OrderTarget) => void; onReview: (order: Order) => void;
  pending: { order: Order; target: OrderTarget } | null;
  review: { order: Order; changes: ChangeRequest[] } | null;
  note: string; onNote: (value: string) => void; onClose: () => void;
  onConfirm: () => void; onResolve: (id: string, approved: boolean) => void;
  staffFor?: (orderId: string) => StaffMember[] | undefined; onAssign?: (order: Order) => void; onHandover?: (order: Order) => void;
  highlighted?: string | null;
}) {
  const { t } = useT();
  const disabled = props.busy || props.loading;
  const columns = orderColumns.filter(column => column.id !== "other" || props.orders.some(order => orderColumn(order.status) === "other"));
  return <section aria-label={t("ord.boardLabel")} aria-busy={disabled} className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground shadow-xs">
      <p>{t("ord.intro")}</p>
      <Button type="button" variant="outline" size="sm" disabled={disabled || !!props.pending || !!props.review} onClick={props.refresh}>
        <RefreshCw className={cn("size-3.5", props.loading && "animate-spin")} />{t("ord.refresh")}</Button>
    </div>
    {props.error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{props.error}</p>}
    {props.loading && <p role="status" className="sr-only">{t("ord.loading")}</p>}
    {props.busy && <p role="status" className="text-sm text-muted-foreground">{t("ord.processing")}</p>}

    <OrderDecision busy={disabled} pending={props.pending} review={props.review} note={props.note} onNote={props.onNote}
      onClose={props.onClose} onConfirm={props.onConfirm} onResolve={props.onResolve} />

    {!props.loading && !props.error && props.orders.length === 0 && <div className="flex flex-col items-center rounded-xl border border-dashed bg-card/50 px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-primary/10 text-primary"><Inbox className="size-5" /></div>
      <p className="font-medium">{t("ord.none")}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t("ord.noneText")}</p>
    </div>}

    {props.loading && <div className="flex gap-4 overflow-x-auto pb-2">{[0, 1, 2, 3].map(i => <div key={i} className="w-72 shrink-0 space-y-3"><Skeleton className="h-6 w-32" /><Skeleton className="h-36 w-full" /></div>)}</div>}

    {!props.loading && props.orders.length > 0 && <div className="flex gap-4 overflow-x-auto pb-2">
      {columns.map(column => {
        const orders = props.orders.filter(order => orderColumn(order.status) === column.id);
        return <section key={column.id} aria-label={t(column.key)} className="flex w-72 shrink-0 flex-col rounded-xl bg-muted/50 p-3">
          <div className="mb-3 flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold">{t(column.key)}</h3>
            <Badge variant="secondary" className="tabular-nums">{orders.length}</Badge>
          </div>
          <div className="flex-1 space-y-3">
            {orders.length === 0 && <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">{t("ord.nothingHere")}</p>}
            {orders.map(order => <OrderCard key={order.id} order={order} highlighted={props.highlighted === order.id} busy={disabled || !!props.pending || !!props.review}
              onAction={props.onAction} onReview={props.onReview} staff={props.staffFor?.(order.id)} onAssign={props.onAssign} onHandover={props.onHandover} />)}
          </div>
        </section>;
      })}
    </div>}
  </section>;
}
