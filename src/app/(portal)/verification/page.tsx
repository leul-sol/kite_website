"use client";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock3, Download, FileText, History, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api, backendFetch, KycBusinessDetails, KycDocument, KycSubmission, KycSummary } from "@/services/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shell/PageHeader";
import { Field, FormError, controlClass } from "@/components/shell/fields";
import { useT } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const documentLabels: Record<string, string> = {
  BUSINESS_REGISTRATION: "Commercial registration",
  TRADE_LICENSE: "Trade license",
  REPRESENTATIVE_AUTHORIZATION: "Representative authorization",
};
const label = (value: string) => documentLabels[value] ?? value.replaceAll("_", " ").toLowerCase();
const businessFields = [
  ["legalName", "Legal name on the registration", 255],
  ["registrationNumber", "Commercial registration number", 100],
  ["licenseNumber", "Trade license number", 100],
  ["issuingOffice", "Issuing office", 150],
  ["registeredAddress", "Registered address", 255],
  ["businessActivity", "Activity you offer on Kite", 255],
] as const;
const TONE: Record<string, string> = { VERIFIED: "bg-success/10 text-success", APPROVED: "bg-success/10 text-success",
  SUBMITTED: "bg-warning/10 text-warning", PENDING: "bg-warning/10 text-warning", REJECTED: "bg-destructive/10 text-destructive" };

export default function VerificationPage() {
  const { date } = useT();
  const [summary, setSummary] = useState<KycSummary>();
  const [documents, setDocuments] = useState<KycDocument[]>([]);
  const [submissions, setSubmissions] = useState<KycSubmission[]>([]);
  const [profile, setProfile] = useState({ businessName: "", location: "", bio: "" });
  const [business, setBusiness] = useState<KycBusinessDetails>({
    legalName: "", registrationNumber: "", licenseNumber: "", issuingOffice: "",
    registeredAddress: "", businessActivity: "", applicantRole: "SOLE_PROPRIETOR",
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const attempt = useRef<{ selection: string; key: string } | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const focusReview = useRef(false);
  const load = useCallback(async (refreshProfile = false) => {
    // The first profile request creates the business record used by the KYC summary.
    const business = refreshProfile ? await api.getProviderProfile() : undefined;
    const [state, docs, cases] = await Promise.all([api.getKycSummary(), api.getKycDocuments(), api.getKycSubmissions()]);
    setSummary(state); setDocuments(docs); setSubmissions(cases);
    if (business) setProfile({ businessName: business.businessName ?? "", location: business.location ?? "", bio: business.bio ?? "" });
    setSelected(ids => ids.filter(id => docs.some(d => d.id === id)));
  }, []);
  useEffect(() => { load(true).catch(e => setError(e.message)).finally(() => setLoading(false)); }, [load]);
  async function run(work: () => Promise<unknown>, success: string) {
    setBusy(true); setError("");
    try { await work(); await load(); toast.success(success); }
    catch (e) { setError(e instanceof Error ? e.message : "Please try again."); }
    finally { setBusy(false); }
  }
  const pending = summary?.submissionStatus === "SUBMITTED";
  const currentSubmission = pending ? submissions.find(item => item.id === summary.currentSubmissionId) : undefined;
  const legacyPending = currentSubmission != null && !currentSubmission.businessDetails;
  useEffect(() => {
    if (pending && focusReview.current) {
      focusReview.current = false;
      reviewHeading.current?.focus();
    }
  }, [pending]);
  const requiredTypes = [...(summary?.requiredDocumentTypes ?? [])];
  if (business.applicantRole === "DELEGATED_REPRESENTATIVE") requiredTypes.push("REPRESENTATIVE_AUTHORIZATION");
  const missingTypes = requiredTypes.filter(type => !documents.some(d => selected.includes(d.id) && d.type === type));
  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File;
    if (!file?.size || file.size > (summary?.maxFileBytes ?? 0) || !["image/png", "image/jpeg", "application/pdf"].includes(file.type)) {
      setError("Choose a PNG, JPEG or PDF within the displayed size limit."); return;
    }
    void run(async () => { const doc = await api.uploadKycDocument(String(data.get("type")), file); setSelected(ids => ids.includes(doc.id) ? ids : [...ids, doc.id]); form.reset(); }, "Document uploaded. Select the evidence to submit.");
  }
  async function download(doc: KycDocument) {
    await run(async () => {
      const response = await backendFetch(`/api/v1/providers/me/kyc/documents/${doc.id}/content`);
      if (!response.ok) throw new Error("Unable to download this document.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${doc.id}.${doc.contentType === "application/pdf" ? "pdf" : doc.contentType === "image/png" ? "png" : "jpg"}`; anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "Document downloaded.");
  }

  if (loading) return <div role="status" className="space-y-4"><span className="sr-only">Loading verification…</span><Skeleton className="h-16 w-80" /><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  if (!summary) return <div className="space-y-3"><FormError>{error || "Unable to load verification."}</FormError>
    <Button variant="outline" onClick={() => { setLoading(true); setError(""); load(true).catch(e => setError(e.message)).finally(() => setLoading(false)); }}>Try again</Button></div>;

  const verified = summary.verificationStatus === "VERIFIED";
  const businessDetailsComplete = businessFields.every(([field]) => business[field].trim());
  const steps = [
    { title: "Legal business details", done: pending || verified || businessDetailsComplete },
    { title: "Upload documents", done: pending || verified || requiredTypes.every(type => documents.some(d => d.type === type)) },
    { title: "Submit for review", done: pending || verified },
    { title: "Verified", done: verified },
  ];

  const editing = (
    <fieldset disabled={busy} className="grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start">
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
        <div><h2 className="font-semibold">Business profile</h2>
          <p className="text-sm text-muted-foreground">Save edits before submitting. Changing name or location after approval needs a new review. Locked while a submission is pending.</p></div>
        <form onSubmit={e => { e.preventDefault(); void run(() => api.updateProviderProfile(profile), "Business profile saved."); }} className="grid gap-4">
          <Field label="Storefront name"><input className={controlClass} required maxLength={255} disabled={pending} value={profile.businessName} onChange={e => setProfile({ ...profile, businessName: e.target.value })} /></Field>
          <Field label="Location"><input className={controlClass} required maxLength={255} disabled={pending} value={profile.location} onChange={e => setProfile({ ...profile, location: e.target.value })} /></Field>
          <Field label="About your business"><textarea className={cn(controlClass, "h-auto min-h-28 py-2")} aria-label="About your business" required maxLength={5000} value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} /></Field>
          <div className="flex justify-end"><Button>Save business profile</Button></div>
        </form>
        {!pending && <div className="grid gap-4 border-t pt-4">
          <h2 className="font-semibold">Legal business details</h2>
          <p className="text-sm text-muted-foreground">Enter the details from your official records and describe the activity you offer on Kite. Approval requires production Fayda verification and a confirmed match to the business.</p>
          {businessFields.map(([field, title, maxLength]) => <Field key={field} label={title}>
            <input className={controlClass} required maxLength={maxLength} value={business[field]} onChange={e => setBusiness({ ...business, [field]: e.target.value })} />
          </Field>)}
          <Field label="Your role"><select className={controlClass} value={business.applicantRole}
              onChange={e => setBusiness({ ...business, applicantRole: e.target.value as KycBusinessDetails["applicantRole"] })}>
            <option value="SOLE_PROPRIETOR">Sole proprietor</option>
            <option value="COMPANY_SIGNATORY">Authorized company signatory</option>
            <option value="DELEGATED_REPRESENTATIVE">Delegated representative</option>
          </select></Field>
        </div>}
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
        <div><h2 className="font-semibold">Private documents</h2>
          <p className="text-sm text-muted-foreground">Upload an official commercial registration certificate or registry extract and the current trade license with renewal evidence if applicable. Delegated representatives also need proof of authorization.</p>
          <p className="text-sm text-muted-foreground">PNG, JPEG or an unencrypted PDF (1–5 pages), up to {Math.floor(summary.maxFileBytes / 1024 / 1024)} MiB each.</p></div>
        {!summary.uploadsAvailable ? <p role="status" className="rounded-lg bg-warning/10 p-3 text-sm text-warning">Document uploads are temporarily unavailable. Please contact support.</p> :
          <form onSubmit={upload} className="grid gap-3 rounded-lg border border-dashed p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Document type"><select className={controlClass} aria-label="Document type" name="type">{Object.entries(documentLabels).map(([type, text]) => <option key={type} value={type}>{text}</option>)}</select></Field>
              <Field label="Evidence document"><input className={cn(controlClass, "py-1 file:mr-2 file:border-0 file:bg-transparent file:text-sm file:font-medium")} required name="file" type="file" accept="image/png,image/jpeg,application/pdf" /></Field>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">PDFs are flattened to remove interactive content.</p>
              <Button variant="secondary" disabled={documents.length >= summary.maxStoredDocuments}><Upload className="size-4" />Upload document</Button>
            </div>
          </form>}

        {!documents.length && <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>}
        <ul className="space-y-2">{documents.map(doc => <li key={doc.id} className={cn("flex items-center gap-3 rounded-lg border p-3 transition", selected.includes(doc.id) && "border-primary/50 bg-primary/5")}>
          <input type="checkbox" aria-label={`Select ${label(doc.type)} document ${doc.id.slice(0, 8)}`} className="size-4 accent-[var(--primary)]" disabled={pending} checked={selected.includes(doc.id)}
            onChange={e => setSelected(ids => e.target.checked ? [...ids, doc.id] : ids.filter(id => id !== doc.id))} />
          <FileText className="size-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium capitalize">{label(doc.type)}</p>
            <p className="text-xs text-muted-foreground">{Math.ceil(doc.sizeBytes / 1024)} KiB · {new Date(doc.createdAt).toLocaleDateString()} · {doc.submitted ? "retained review evidence" : "draft"}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Download" onClick={() => void download(doc)}><Download className="size-4" /></Button>
          {!doc.submitted && <Button variant="ghost" size="icon" aria-label="Delete draft" onClick={() => void run(() => api.deleteKycDocument(doc.id), "Draft document deleted.")}><Trash2 className="size-4" /></Button>}
        </li>)}</ul>

        {!pending && <div className="space-y-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">Select up to {summary.maxDocumentsPerSubmission} documents. {missingTypes.length ? <>Still required: <span className="capitalize">{missingTypes.map(label).join(", ")}</span>.</> : "Required evidence selected."}</p>
          <Button className="w-full" disabled={!businessDetailsComplete || !!missingTypes.length || selected.length > summary.maxDocumentsPerSubmission} onClick={() => {
            const details = { ...business };
            for (const [field] of businessFields) details[field] = details[field].trim();
            const selection = JSON.stringify([[...selected].sort(), details]);
            if (attempt.current?.selection !== selection) attempt.current = { selection, key: crypto.randomUUID() };
            void run(async () => {
              await api.submitKyc(selected, details, attempt.current!.key);
              attempt.current = null;
              focusReview.current = true;
              setSelected([]);
            }, "Submitted for review.");
          }}>Submit selected documents</Button>
        </div>}
      </section>
    </fieldset>
  );

  function refreshStatus() {
    void run(async () => {}, "Verification refreshed.");
  }

  return <div className="fade-in space-y-6">
    <PageHeader title="Business verification" description={pending ? undefined : "Verified businesses get a badge customers trust. Your documents stay private."}
      actions={!pending && <Badge variant="outline" className={cn("border-transparent px-3 py-1 text-sm capitalize", TONE[summary.verificationStatus] ?? "bg-muted text-muted-foreground")}>Status: {label(summary.verificationStatus)}</Badge>} />

    <ol aria-label="Verification progress" className="grid gap-2 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-4">
      {steps.map((step, index) => <li key={step.title} className="flex items-center gap-3">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold", step.done ? "border-primary bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          {step.done ? <Check className="size-4" aria-label="Completed" /> : index + 1}
        </span>
        <span className={cn("text-sm", step.done ? "font-medium" : "text-muted-foreground")}>{step.title}</span>
      </li>)}
    </ol>

    <div aria-live="polite" className="empty:hidden">{error && <FormError>{error}</FormError>}{busy && <p role="status" className="sr-only">Please wait…</p>}</div>

    {pending ? <>
      <section aria-labelledby="review-status" className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-primary/5 p-5 sm:p-7">
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Clock3 className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1.5">
              <h2 id="review-status" ref={reviewHeading} tabIndex={-1} className="scroll-mt-24 text-xl font-semibold tracking-tight sm:text-2xl">Awaiting review</h2>
              <p className="max-w-prose text-sm text-muted-foreground">{legacyPending
                ? "To update this older application, withdraw it and submit your legal business details with a current trade license."
                : "We’ve received your application. You can leave this page and return to check the decision and any feedback in Submission history."}</p>
            </div>
          </div>
          <Button variant="outline" disabled={busy} onClick={refreshStatus}><RefreshCw className={cn("size-4", busy && "animate-spin")} />Refresh status</Button>
        </div>
        {currentSubmission && <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <div className="min-w-0 space-y-3">
            <h3 className="font-semibold">Application details</h3>
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-muted-foreground">Business</dt>
                <dd className="wrap-break-word font-medium">{currentSubmission.businessDetails?.legalName || currentSubmission.businessName}</dd></div>
              <div><dt className="text-muted-foreground">Submitted</dt>
                <dd><time dateTime={currentSubmission.createdAt}>{date(currentSubmission.createdAt, { dateStyle: "medium", timeStyle: "short" })}</time></dd></div>
              <div><dt className="text-muted-foreground">Reference</dt><dd className="font-mono">{currentSubmission.id.slice(0, 8)}</dd></div>
            </dl>
          </div>
          {currentSubmission.documents.length > 0 && <div className="min-w-0 space-y-3">
            <h3 className="font-semibold">Submitted documents</h3>
            <ul className="divide-y rounded-lg border">
              {currentSubmission.documents.map(doc => <li key={doc.id} className="flex items-center gap-3 p-2.5 text-sm">
                <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1">{label(doc.type)}</span>
                <Button type="button" variant="ghost" size="icon" disabled={busy} aria-label={`Download ${label(doc.type)}`} onClick={() => void download(doc)}><Download className="size-4" /></Button>
              </li>)}
            </ul>
          </div>}
        </div>}
      </section>
      <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer text-sm font-medium">Manage profile and documents</summary>
        <div className="mt-4">{editing}</div>
      </details>
      {summary.currentSubmissionId && <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer text-sm font-medium">Withdraw application</summary>
        <form className="mt-4 space-y-3" onSubmit={e => {
          e.preventDefault();
          const id = summary.currentSubmissionId;
          if (!id) return;
          void run(async () => { await api.withdrawKyc(id, reason.trim()); setReason(""); }, "Submission withdrawn.");
        }}>
          <p className="text-sm text-muted-foreground">Withdrawing stops this review. You can submit a new application after making corrections.</p>
          <Field label="Reason for withdrawal"><textarea className={cn(controlClass, "h-auto min-h-20 py-2")} required maxLength={2000} disabled={busy} value={reason} onChange={e => setReason(e.target.value)} /></Field>
          <Button variant="outline" disabled={busy || !reason.trim()}>Withdraw submission</Button>
        </form>
      </details>}
    </> : editing}

    <section className="space-y-3 rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><History className="size-4" />Submission history</h2>
        {!pending && <Button variant="outline" size="sm" disabled={busy} onClick={refreshStatus}><RefreshCw className="size-3.5" />Refresh status</Button>}
      </div>
      {!submissions.length && <p className="text-sm text-muted-foreground">No submissions yet.</p>}
      <ul className="divide-y">{submissions.map(item => <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
        <div className="space-y-0.5 text-sm">
          <p className="font-medium">{item.businessName} · {item.location}</p>
          <p className="text-xs text-muted-foreground">{date(item.createdAt, { dateStyle: "medium", timeStyle: "short" })} · {item.documents.length} document(s) · {item.id.slice(0, 8)}</p>
          {item.reviewReason && <p className="text-muted-foreground">Review: {item.reviewReason}</p>}
        </div>
        <Badge variant="outline" className={cn("border-transparent capitalize", TONE[item.status] ?? "bg-muted text-muted-foreground")}>{label(item.status)}</Badge>
      </li>)}</ul>
    </section>
  </div>;
}
