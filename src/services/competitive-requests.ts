import { ApiError, backendFetch } from "./api";

const path = "/api/v1/bookings/requests";

export type Opportunity = {
  id: string;
  title: string;
  organization: string;
  location: string;
  scope: string;
  criteria: string;
  closesAt: string;
  phase: "PUBLISHED" | "REVIEW" | "AWARD_PENDING" | "CLOSED" | "AWARDED";
  allowRevision: boolean;
  allowWithdrawal: boolean;
  liveBidCount: boolean;
  bidCount: number | null;
  outcome: "WON" | "NOT_SELECTED" | null;
  hasOwnBid: boolean;
};

export type ProviderBid = {
  id: string;
  priceMinor: number;
  proposal: string;
  revision: number;
  withdrawn: boolean;
  submittedAt: string;
  receipt: {
    payload: string; signature: string; keyId: string; publicKeySpki: string;
    disclosure: { saltBase64Url: string; contentsBase64Url: string };
  } | null;
};

export type OpportunitySnapshot = {
  request: Opportunity;
  ownBid: ProviderBid | null;
  cursor: string;
  serverTime: string;
};

async function send<T>(url: string, options?: RequestInit): Promise<T | null> {
  const response = await backendFetch(url, options);
  if (response.status === 204) return null;
  if (response.ok) return response.json() as Promise<T>;
  const error = await response.json().catch(() => ({}));
  throw new ApiError(error.detail ?? error.message ?? error.error ?? "Could not load bidding information.", response.status, error);
}

export function opportunities(signal: AbortSignal) {
  return send<Opportunity[]>(path, { signal });
}

export function watchOpportunity(id: string, signal: AbortSignal, cursor = "") {
  const query = cursor ? `?after=${encodeURIComponent(cursor)}` : "";
  return send<OpportunitySnapshot>(`${path}/${encodeURIComponent(id)}${query}`, { signal });
}

export function submitBid(id: string, priceMinor: number, proposal: string, revision: number) {
  return send<ProviderBid>(`${path}/${encodeURIComponent(id)}/bid`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ priceMinor, proposal, revision }),
  });
}

export function withdrawBid(id: string, revision: number) {
  return send<void>(`${path}/${encodeURIComponent(id)}/withdraw`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ revision }),
  });
}
