"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, BadgeCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError, type FaydaStatus } from "@/services/api";

export default function VerifyIdentityPage() {
  const [status, setStatus] = useState<FaydaStatus>();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [faydaUrl, setFaydaUrl] = useState("");
  const [step, setStep] = useState<"start" | "fayda" | "code">("start");
  const [localSandbox, setLocalSandbox] = useState(false);
  const [localPortal, setLocalPortal] = useState(false);
  const [returnLink, setReturnLink] = useState("");
  const [returnError, setReturnError] = useState("");

  const refresh = () => {
    setMessage("");
    api.getFaydaStatus().then(setStatus).catch(() => setMessage("Could not check identity verification. Try again."));
  };
  useEffect(() => {
    setLocalPortal(["127.0.0.1", "localhost"].includes(window.location.hostname));
    refresh();
  }, []);

  async function start() {
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    setBusy(true);
    setMessage("");
    setFaydaUrl("");
    setCode("");
    setReturnLink("");
    setReturnError("");
    setStep("start");
    try {
      const { authorizationUrl } = await api.startFayda();
      const url = new URL(authorizationUrl);
      if (url.protocol !== "https:") throw new Error("Invalid Fayda URL");
      setLocalSandbox(url.searchParams.get("redirect_uri") === "http://localhost:3001/callback");
      if (tab && !tab.closed) {
        tab.location.replace(url.href);
      } else {
        setFaydaUrl(url.href);
      }
      setStep("fayda");
    } catch (error) {
      tab?.close();
      if (error instanceof ApiError && error.status === 409) refresh();
      else setMessage("Could not start Fayda verification. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function resumeLocalCallback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = returnLink.trim();
    const callback = URL.parse(value.startsWith("localhost:") ? `http://${value}` : value);
    const states = callback?.searchParams.getAll("state") ?? [];
    const codes = callback?.searchParams.getAll("code") ?? [];
    if (!callback || callback.origin !== "http://localhost:3001" || callback.pathname !== "/callback" ||
        callback.username || callback.password || callback.hash ||
        states.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(states[0]) ||
        codes.length !== 1 || !codes[0] || codes[0].length > 4096) {
      setReturnError("Copy the full address from the tab that stopped at localhost:3001.");
      return;
    }
    const target = new URL("http://localhost:3101/callback");
    target.searchParams.set("state", states[0]);
    target.searchParams.set("code", codes[0]);
    const tab = window.open(target.href, "_blank");
    if (!tab) {
      setReturnError("Allow pop-ups for Kite and click Open confirmation page again.");
      return;
    }
    tab.opener = null;
    setReturnLink("");
    setReturnError("");
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{10}$/.test(code)) {
      setMessage("Enter the 10-digit code from the page titled “Confirm in Kite”.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await api.confirmFayda(code);
      setStatus(result);
      if (result.verified) window.location.assign("/dashboard");
    } catch (error) {
      setMessage(error instanceof ApiError && error.status === 400
        ? "This code could not be confirmed. Copy the code from “Confirm in Kite” again, or restart verification if it has expired."
        : "Could not confirm verification. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg py-8 sm:py-14">
      <div className="mb-5 inline-flex rounded-2xl bg-primary/10 p-3 text-primary">
        {status?.verified ? <BadgeCheck className="size-6" /> : <ShieldCheck className="size-6" />}
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">{status?.verified ? "Identity verified" : "Verify your identity with Fayda"}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {status?.verified
          ? "Your Fayda identity is linked to your Kite provider account."
          : "Verify your personal Fayda ID to set up your business, manage your team, publish listings, and use orders and the wallet."}
      </p>
      {status?.verified ? (
        <Button asChild className="mt-6"><a href="/dashboard">Go to dashboard</a></Button>
      ) : status?.enabled ? (
        <div className="mt-6 space-y-5">
          {step === "start" && (
            <>
              <div className="space-y-1">
                <h2 className="text-base font-semibold">Step 1 of 2 · Verify on Fayda</h2>
                <p className="text-sm text-muted-foreground">Enter your Fayda number and OTP in the new tab.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={start} disabled={busy}>
                  {busy ? "Opening Fayda…" : "Open Fayda"} <ArrowUpRight className="size-4" />
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => { setMessage(""); setStep("code"); }}>
                  I already have a Kite code
                </Button>
              </div>
            </>
          )}
          {step === "fayda" && (
            <>
              <div className="space-y-1">
                <h2 className="text-base font-semibold">Step 1 of 2 · Finish on Fayda</h2>
                <p className="text-sm text-muted-foreground">
                  {localSandbox ? "Use a Test FAN and OTP 111111 in the Fayda tab." : "Enter your Fayda number and OTP in the Fayda tab."}
                </p>
                <p className="text-sm text-muted-foreground">
                  When you see the page titled <strong>Confirm in Kite</strong>, copy its 10-digit code and return here.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {faydaUrl && (
                  <Button asChild>
                    <a href={faydaUrl} target="_blank" rel="noopener noreferrer">Open Fayda tab <ArrowUpRight className="size-4" /></a>
                  </Button>
                )}
                <Button variant={faydaUrl ? "outline" : "default"} onClick={() => setStep("code")}>I have my Kite code</Button>
                <Button variant="ghost" onClick={start}>Start again</Button>
              </div>
            </>
          )}
          {step === "code" && (
            <form onSubmit={confirm} className="space-y-4">
              <h2 className="text-base font-semibold">Step 2 of 2 · Confirm in Kite</h2>
              <div className="space-y-1.5">
                <label htmlFor="fayda-code" className="text-sm font-medium">Kite confirmation code</label>
                <Input id="fayda-code" inputMode="numeric" autoComplete="off" aria-describedby="fayda-code-help"
                  value={code} onChange={event => { setMessage(""); setCode(event.target.value.replace(/\D/g, "")); }} />
                <p id="fayda-code-help" className="text-sm text-muted-foreground">
                  Use the 10-digit code on the page titled <strong>Confirm in Kite</strong>. Your Fayda number and OTP go in the Fayda tab.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy}>Confirm verification</Button>
                <Button type="button" variant="ghost" disabled={busy} onClick={start}>Start again</Button>
              </div>
            </form>
          )}
          {(localSandbox || (localPortal && step !== "fayda")) && (
            <details open={step === "fayda" ? true : undefined} className="rounded-xl border p-3 text-sm">
              <summary className="cursor-pointer font-medium">Fayda stopped at localhost:3001</summary>
              <form onSubmit={resumeLocalCallback} className="mt-3 space-y-3">
                <p id="fayda-return-help" className="text-muted-foreground">
                  Copy the full address from the tab that says “This site can’t be reached”. Paste it below and open the confirmation page.
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="fayda-return-link" className="font-medium">Fayda return link</label>
                  <Input id="fayda-return-link" value={returnLink} type="password" autoComplete="off"
                    aria-describedby="fayda-return-help"
                    onChange={event => { setReturnLink(event.target.value); setReturnError(""); }} />
                </div>
                <Button type="submit" variant="outline" disabled={!returnLink.trim()}>Open confirmation page</Button>
                {returnError && <p role="alert" className="text-destructive">{returnError}</p>}
              </form>
            </details>
          )}
        </div>
      ) : status ? (
        <p className="mt-6 rounded-xl border p-4 text-sm text-muted-foreground" role="status">Fayda is temporarily unavailable. You can still browse and use messages.</p>
      ) : (
        <div className="mt-6">
          {message ? <Button variant="outline" onClick={refresh}>Try again</Button> : <p role="status">Checking verification…</p>}
        </div>
      )}
      {message && <p role="alert" className="mt-4 text-sm text-destructive">{message}</p>}
    </section>
  );
}
