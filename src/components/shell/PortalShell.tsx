"use client";
import { PortalLink as Link } from "./PortalLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Bell, ChevronRight, Languages, Menu, MessageSquare, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { KiteBrand, SidebarBody } from "./AppSidebar";
import { NAV, groupLabel, navItemFor, navLabel } from "./nav";
import { useT } from "@/i18n/I18nProvider";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";
import { useProviderShell, type ShellProfile } from "./useProviderShell";
import { NotificationsBell } from "./NotificationsBell";
import { api, type FaydaStatus } from "@/services/api";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useT();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={dark ? t("common.useLight") : t("common.useDark")} onClick={() => setTheme(dark ? "light" : "dark")}>
        {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>
    </TooltipTrigger>
    <TooltipContent>{dark ? t("common.lightTheme") : t("common.darkTheme")}</TooltipContent>
  </Tooltip>;
}

const COLLAPSED_KEY = "kite-sidebar-collapsed";

/** Remembers, per browser, whether the desktop sidebar is collapsed to icons. */
function useCollapsed(preview: boolean) {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    if (preview) return;
    try { setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1"); } catch { /* storage blocked */ }
  }, [preview]);
  const toggle = () => setCollapsed(value => {
    if (!preview) {
      try { localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1"); } catch { /* storage blocked */ }
    }
    return !value;
  });
  return [collapsed, toggle] as const;
}

/**
 * The portal frame: the sidebar sits on a soft background, and each page lives
 * in a raised, rounded panel with its own top bar. On phones the panel fills the
 * screen and the sidebar slides out.
 */
export default function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const account = useProviderShell();
  const [fayda, setFayda] = useState<FaydaStatus>();
  const critical = ["/dashboard", "/listings", "/setups", "/orders", "/wallet", "/team", "/staff", "/storefront",
    "/verification", "/inventory", "/policies", "/disputes", "/analytics"]
    .some(path => pathname === path || pathname.startsWith(`${path}/`));
  useEffect(() => {
    let active = true;
    api.getFaydaStatus().then(value => { if (active) setFayda(value); }).catch(() => undefined);
    return () => { active = false; };
  }, [pathname]);
  const needsVerification = fayda?.required && !fayda.verified;
  return (
    <PortalFrame pathname={pathname} {...account}>
      {needsVerification && pathname !== "/verify-identity" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div>
            <p className="text-sm font-semibold">Verify your identity with Fayda</p>
            <p className="text-sm text-muted-foreground">Required to set up your business, manage your team, and use listings, orders, and the wallet.</p>
          </div>
          <Button variant="outline" asChild><Link href="/verify-identity">Verify identity</Link></Button>
        </div>
      )}
      {!(needsVerification && critical) && children}
    </PortalFrame>
  );
}

export function PortalFrame({ children, pathname, profile, unread, preview = false }: {
  children: React.ReactNode; pathname: string; profile: ShellProfile; unread: number; preview?: boolean;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [collapsed, toggle] = useCollapsed(preview);
  const current = navItemFor(pathname);
  const group = current && NAV.find(g => g.items.includes(current));

  return <div className="min-h-screen bg-sidebar">
    <aside className={cn("fixed inset-y-0 left-0 z-30 hidden px-3 py-4 transition-[width] duration-200 lg:block",
      collapsed ? "w-[76px]" : "w-64")}>
      <SidebarBody profile={profile} unread={unread} collapsed={collapsed} onToggle={toggle} previewPath={preview ? pathname : undefined} />
    </aside>

    <div className={cn("transition-[padding] duration-200 lg:py-3 lg:pr-3", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
      {/* On desktop the panel scrolls on its own, so its rounded edges and top bar stay put. */}
      <div data-preview-panel={preview || undefined} className="flex min-h-screen flex-col bg-background lg:h-[calc(100vh-1.5rem)] lg:min-h-0 lg:overflow-y-auto lg:no-scrollbar lg:rounded-2xl lg:border lg:shadow-sm">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6 lg:h-16">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("common.openMenu")}><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar px-3 py-4">
              <SheetTitle className="sr-only">{t("common.menu")}</SheetTitle>
              <SidebarBody profile={profile} unread={unread} onNavigate={() => setOpen(false)} previewPath={preview ? pathname : undefined} />
            </SheetContent>
          </Sheet>
          <KiteBrand className="lg:hidden" />
          <nav aria-label={t("shell.youAreHere")} className="hidden min-w-0 items-center gap-1.5 lg:flex">
            {group && <><span className="text-sm text-muted-foreground">{t(groupLabel(group))}</span>
              <ChevronRight aria-hidden className="size-3.5 text-muted-foreground/70" /></>}
            <span className="truncate text-base font-semibold">{current ? t(navLabel(current)) : "Kite"}</span>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon" className="relative" aria-label={unread ? t("shell.messagesUnread", { count: unread }) : t("shell.messages")}>
                  <Link href="/messages">
                    <MessageSquare className="size-4" />
                    {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-highlight ring-2 ring-background" />}
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("shell.messages")}</TooltipContent>
            </Tooltip>
            {preview ? <>
              <Button variant="ghost" size="icon" disabled><Bell className="size-4" /></Button>
              <Button variant="ghost" size="icon" disabled><Languages className="size-4" /></Button>
              <Button variant="ghost" size="icon" disabled aria-label={t("common.darkTheme")}><Moon className="size-4" /></Button>
            </> : <>
              <NotificationsBell />
              <LanguageSwitch compact />
              <ThemeToggle />
            </>}
          </div>
        </header>
        <main className={cn("mx-auto w-full flex-1 px-4 py-6 sm:px-6 lg:py-10", preview ? "max-w-6xl lg:px-10" : "lg:px-12")}>
          {children}
        </main>
      </div>
    </div>
  </div>;
}
