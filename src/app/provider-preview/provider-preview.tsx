"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MousePointer2 } from "lucide-react";
import DashboardView from "@/components/Dashboard/DashboardView";
import OrderBoardView from "@/components/Orders/OrderBoardView";
import HandoverDialog from "@/components/Inventory/HandoverDialog";
import AssignStaffDialog from "@/components/Staff/AssignStaffDialog";
import WalletView from "@/components/Wallet/WalletView";
import { PageHeader } from "@/components/shell/PageHeader";
import { PortalPreviewNavigation } from "@/components/shell/PortalLink";
import { PortalFrame } from "@/components/shell/PortalShell";
import { useT } from "@/i18n/I18nProvider";
import type { api, Handover, StaffSchedule } from "@/services/api";
import type { Order, OrderTarget } from "@/services/orders";
import styles from "./provider-preview.module.css";

const routes = ["/dashboard", "/orders", "/wallet"] as const;
const sampleDay = "2026-12-12";
const sampleTime = `${sampleDay}T09:00:00+03:00`;
const booking: Order = {
  id: "KITE-1024",
  customerId: "KITE-2048",
  status: "PAID",
  date: `${sampleDay} - ${sampleDay}`,
  totalMinor: 320000,
  total: "ETB 3,200.00",
  currency: "ETB",
};
const members = [
  { id: "hana", name: "Hana Alemu", role: "Event lead", skills: ["Setup"], photoUrl: null },
  { id: "dawit", name: "Dawit Bekele", role: "Crew", skills: ["Delivery"], photoUrl: null },
];
const initialFunds = {
  wallet: { balanceMinor: 1250000, currency: "ETB" },
  transactions: [
    { id: "sample-credit-1", type: "RENTAL_RELEASE", direction: "CREDIT", amountMinor: 800000, createdAt: sampleTime },
  ],
};

const tour: { target: string; value?: string }[] = [
  { target: 'main [data-preview-link="/orders"]' },
  { target: '[data-order-action="CONFIRMED"]' },
  { target: '[data-order-action="confirm"]' },
  { target: '[data-order-action="assign"]' },
  { target: '[data-staff-member="hana"]' },
  { target: '[data-staff-member="dawit"]' },
  { target: '[data-staff-save]' },
  { target: '[data-order-action="handover"]' },
  { target: '[data-handover-action="save"]' },
  { target: '[data-handover-action="close"]' },
  { target: '[data-order-action="ACTIVE"]' },
  { target: '[data-order-action="confirm"]' },
  { target: '[data-order-action="handover"]' },
  { target: '[data-handover-action="save"]' },
  { target: '[data-handover-action="close"]' },
  { target: '[data-order-action="COMPLETED"]' },
  { target: '[data-order-action="confirm"]' },
  { target: '[data-preview-link="/dashboard"]' },
  { target: '[data-preview-link="/wallet"]' },
  { target: '[data-payout-action="open"]' },
  { target: 'input[name="amount"]', value: "2500.00" },
  { target: '[data-payout-action="submit"]' },
];

function visibleTarget(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
    node => node.getClientRects().length > 0 && !node.matches(":disabled"),
  );
}

function reveal(target: HTMLElement) {
  // Move only the scroll containers inside this frame.
  for (let node = target.parentElement; node; node = node.parentElement) {
    const scrollX = node.scrollWidth > node.clientWidth && /auto|scroll/.test(getComputedStyle(node).overflowX);
    const scrollY = node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY);
    if (!scrollX && !scrollY) continue;
    const item = target.getBoundingClientRect();
    const parent = node.getBoundingClientRect();
    const top = parent.top + (node.hasAttribute("data-preview-panel") ? 76 : 12);
    const left = parent.left + 12;
    const right = parent.right - 12;
    const bottom = parent.bottom - 12;
    node.scrollBy({
      left: scrollX ? Math.min(0, item.left - left) || Math.max(0, item.right - right) : 0,
      top: scrollY ? Math.min(0, item.top - top) || Math.max(0, item.bottom - bottom) : 0,
    });
  }
  const rect = target.getBoundingClientRect();
  if (rect.top < 64 || rect.bottom > window.innerHeight - 15) {
    window.scrollBy(0, rect.top - window.innerHeight * 0.45);
  }
}

export function ProviderPreview() {
  const { t } = useT();
  const [view, setView] = useState<string>("/dashboard");
  const [status, setStatus] = useState(booking.status);
  const [pending, setPending] = useState<OrderTarget | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [assigned, setAssigned] = useState<string[]>([]);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [funds, setFunds] = useState(initialFunds);
  const fundsRef = useRef(initialFunds);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [step, setStep] = useState(0);
  const [cursor, setCursor] = useState<{ x: number; y: number; click: boolean }>();

  const complete = step >= tour.length;
  const playing = visible && !reducedMotion;
  const order = { ...booking, status };
  const updateFunds = useCallback((update: (previous: typeof initialFunds) => typeof initialFunds) => {
    const next = update(fundsRef.current);
    fundsRef.current = next;
    setFunds(next);
  }, []);
  const walletSource = useMemo<Pick<typeof api, "getWallet" | "payout">>(() => ({
    getWallet: async () => fundsRef.current,
    payout: async amount => {
      updateFunds(previous => ({
        wallet: { ...previous.wallet, balanceMinor: previous.wallet.balanceMinor - amount },
        transactions: [
          { id: `payout-${previous.transactions.length}`, type: "PAYOUT", direction: "DEBIT", amountMinor: amount, createdAt: sampleTime },
          ...previous.transactions,
        ],
      }));
    },
  }), [updateFunds]);

  const schedule = useMemo<Pick<typeof api, "getStaffSchedule" | "assignStaff">>(() => ({
    getStaffSchedule: async (from, to): Promise<StaffSchedule> => ({
      from, to, staff: members, timeOff: [],
      bookings: [{ id: booking.id, startDate: sampleDay, endDate: sampleDay, status, staff: assigned, itemIds: [] }],
    }),
    assignStaff: async (_id, selected) => {
      setAssigned(selected);
      return { saved: true, conflicts: [] };
    },
  }), [assigned, status]);

  const handoverSource = useMemo<Pick<typeof api, "getHandovers" | "addHandover">>(() => ({
    getHandovers: async () => handovers,
    addHandover: async (_id, input) => {
      const saved = { ...input, id: `handover-${handovers.length + 1}`, createdAt: sampleTime };
      setHandovers(previous => [...previous, saved]);
      return saved;
    },
  }), [handovers]);

  function confirmOrder() {
    if (!pending) return;
    if (pending === "COMPLETED" && status !== "COMPLETED") {
      updateFunds(previous => ({
        wallet: { ...previous.wallet, balanceMinor: previous.wallet.balanceMinor + booking.totalMinor },
        transactions: [
          { id: "sample-booking-release", type: "RENTAL_RELEASE", direction: "CREDIT", amountMinor: booking.totalMinor, createdAt: sampleTime },
          ...previous.transactions,
        ],
      }));
    }
    setStatus(pending);
    setPending(null);
  }

  useLayoutEffect(() => {
    document.querySelector("[data-preview-panel]")?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    const viewport = window.frameElement?.parentElement;
    if (!viewport) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(preference.matches);
    const update = () => setVisible(viewport.getAttribute("data-in-view") === "true");
    const observer = new MutationObserver(update);
    observer.observe(viewport, { attributes: true, attributeFilter: ["data-in-view"] });
    preference.addEventListener("change", updateMotion);
    updateMotion();
    update();
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!playing || !complete) return;
    const restart = window.setTimeout(() => {
      setStep(0);
      setView("/dashboard");
      setStatus(booking.status);
      setPending(null);
      setAssigning(false);
      setAssigned([]);
      setHandoverOpen(false);
      setHandovers([]);
      updateFunds(() => initialFunds);
      setCursor(undefined);
    }, 2200);
    return () => window.clearTimeout(restart);
  }, [complete, playing, updateFunds]);

  useEffect(() => {
    if (!playing || complete) return;
    const action = tour[step];
    const slide = window.setTimeout(() => {
      const target = visibleTarget(action.target);
      if (!target) {
        setStep(tour.length);
        return;
      }
      reveal(target);
      const rect = target.getBoundingClientRect();
      setCursor({ x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.57, click: false });
    }, step === 0 ? 1250 : 820);
    const press = window.setTimeout(() => {
      setCursor(point => point && { ...point, click: true });
    }, step === 0 ? 1930 : 1500);
    const click = window.setTimeout(() => {
      const target = visibleTarget(action.target);
      if (!target) {
        setStep(tour.length);
        return;
      }
      if (target instanceof HTMLInputElement && action.value !== undefined) {
        target.focus({ preventScroll: true });
        target.value = action.value;
      } else {
        target.click();
      }
      setCursor(point => point && { ...point, click: false });
      setStep(index => index + 1);
    }, step === 0 ? 2080 : 1650);
    return () => { window.clearTimeout(slide); window.clearTimeout(press); window.clearTimeout(click); };
  }, [complete, playing, step]);

  return (
    <div className={styles.preview}>
      <PortalPreviewNavigation.Provider value={{ routes, navigate: next => {
        setView(next);
        setPending(null);
        setAssigning(false);
        setHandoverOpen(false);
      } }}>
        <PortalFrame preview pathname={view} profile={{ businessName: "Kite Provider", verificationStatus: "VERIFIED" }} unread={0}>
          {view === "/dashboard" && <DashboardView refresh={() => undefined}
            wallet={{ status: "ready", data: {
              availableMinor: String(funds.wallet.balanceMinor),
              heldEarningsMinor: status === "COMPLETED" ? "0" : String(booking.totalMinor),
              releasedEarningsMinor: status === "COMPLETED" ? String(800000 + booking.totalMinor) : "800000",
              currency: "ETB", asOf: sampleTime,
            } }}
            bookings={{ status: "ready", data: {
              counts: {
                totalBookings: 12, awaitingPayment: 1, awaitingConfirmation: Number(status === "PAID"),
                currentRentals: 2 + Number(status === "CONFIRMED" || status === "ACTIVE"),
                completed: 7 + Number(status === "COMPLETED"), changeRequests: 0,
                closed: 1 + Number(status === "CANCELLED"), other: 0, asOf: sampleTime,
              },
              recentActivity: [{ id: "sample-event", bookingId: booking.id, status, createdAt: sampleTime }],
            } }} />}
          {view === "/orders" && <div className="fade-in">
            <PageHeader title={t("nav.orders")} description={t("ord.description")} />
            <OrderBoardView orders={[order]} loading={false} error="" busy={false} refresh={() => undefined}
              pending={pending ? { order, target: pending } : null}
              review={null} note="" onNote={() => undefined} onReview={() => undefined} onResolve={() => undefined}
              onAction={(_, target) => setPending(target)} onClose={() => setPending(null)}
              onConfirm={confirmOrder}
              staffFor={() => members.filter(member => assigned.includes(member.id))}
              onAssign={() => setAssigning(true)} onHandover={() => setHandoverOpen(true)} />
            {assigning && <AssignStaffDialog bookingId={booking.id} start={sampleDay} end={sampleDay}
              title={t("landing.demo.booking")} source={schedule} onClose={() => setAssigning(false)} />}
            {handoverOpen && <HandoverDialog bookingId={booking.id} source={handoverSource} onClose={() => setHandoverOpen(false)} />}
          </div>}
          {view === "/wallet" && <WalletView source={walletSource} />}
        </PortalFrame>
      </PortalPreviewNavigation.Provider>
      {playing && !complete && <span className={styles.cursor} aria-hidden="true" data-click={cursor?.click}
        style={{ transform: `translate3d(${cursor?.x ?? 38}px, ${cursor?.y ?? 110}px, 0)`, opacity: cursor ? 1 : 0 }}>
        <MousePointer2 size={29} fill="#17454f" stroke="white" strokeWidth={1.7} />
      </span>}
    </div>
  );
}
