import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { Armchair, AudioLines, CalendarCheck, Camera, CircleHelp, ClipboardCheck, Flower2, LampCeiling, Layers, Pause, Play, Search, ShoppingBag, Smartphone, Store, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getT } from "@/i18n/server";
import { LanguageSwitch } from "@/i18n/LanguageSwitch";
import { LandingStage } from "./landing-stage";
import { LandingBusiness } from "./landing-business";
import { LandingTeam } from "./landing-team";
import { FooterKite } from "./footer-kite";
import styles from "./landing.module.css";

const workflow = [
  { key: "list", icon: Store },
  { key: "book", icon: CalendarCheck },
  { key: "deliver", icon: ClipboardCheck },
] as const;

const eventPhotos = [
  { key: "ceremony", image: "/kite-rental-ceremonies.webp" },
  { key: "seating", image: "/kite-event-seating.webp" },
  { key: "tableware", image: "/kite-rental-table.webp" },
  { key: "linens", image: "/kite-chapter-bookings.webp" },
] as const;

const weaveFlakes = [
  { left: 3, top: 9, speed: 1.9 }, { left: 8, top: 34, speed: 2.4 },
  { left: 12, top: 18, speed: 2.3 }, { left: 18, top: 48, speed: 2 },
  { left: 5, top: 66, speed: 2.2 }, { left: 14, top: 75, speed: 1.8 },
  { left: 24, top: 5, speed: 2.1 }, { left: 32, top: 24, speed: 2.4 },
  { left: 45, top: 13, speed: 1.9 }, { left: 55, top: 42, speed: 2.2 },
  { left: 65, top: 8, speed: 2.3 }, { left: 75, top: 30, speed: 2 },
  { left: 82, top: 49, speed: 2.4 }, { left: 88, top: 21, speed: 2.1 },
  { left: 93, top: 62, speed: 1.8 }, { left: 96, top: 37, speed: 2.2 },
  { left: 85, top: 73, speed: 1.9 }, { left: 98, top: 11, speed: 2.3 },
];

const rentalMarks = [
  { key: "decor", label: "landing.eventPhotos.caption.ceremony", icon: Flower2 },
  { key: "seating", label: "landing.eventPhotos.caption.seating", icon: Armchair },
  { key: "tableware", label: "landing.eventPhotos.caption.tableware", icon: Utensils },
  { key: "linens", label: "landing.eventPhotos.caption.linens", icon: Layers },
  { key: "lighting", label: "landing.eventPhotos.caption.lighting", icon: LampCeiling },
  { key: "camera", label: "landing.chapter.events.camera", icon: Camera },
  { key: "sound", label: "landing.marquee.sound", icon: AudioLines },
] as const;

function getGooglePlayUrl(value: string | undefined) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.origin === "https://play.google.com" && url.pathname === "/store/apps/details" && url.searchParams.get("id")) return url.href;
  } catch {
    return undefined;
  }
}

export default async function LandingPage() {
  const { t } = await getT();
  const googlePlayUrl = getGooglePlayUrl(process.env.KITE_ANDROID_PLAY_STORE_URL);

  return (
    <div className={styles.canvas}>
      <div className={styles.frame}>
        <header className={styles.header}>
          <Link href="/" className={styles.brand}>
            <Image src="/kite-embossed-mark.png" alt="" width={28} height={28} />
            Kite
          </Link>
          <nav className={styles.nav}>
            <a href="#kite-customer-app" className={styles.customerLink}>{t("landing.app.nav")}</a>
            <LanguageSwitch className={styles.language} compact />
            <Link className={styles.signIn} href="/auth/login">{t("common.signIn")}</Link>
          </nav>
        </header>

        <main className={styles.main}>
          <div className={styles.intro}>
            <h1>
              {t("landing.headlineStart")}{" "}
              <em>{t("landing.headlineEnd")}</em>
            </h1>
            <p className={styles.summary}>{t("landing.intro")}</p>

            <div className={styles.actions}>
              <Link className={styles.primary} href="/auth/signup">{t("landing.become")}</Link>
              <Dialog>
                <DialogTrigger asChild>
                  <button className={styles.secondary} type="button">
                    <CircleHelp size={17} aria-hidden="true" />
                    {t("landing.how")}
                  </button>
                </DialogTrigger>
                <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-auto rounded-3xl sm:p-8" showCloseButton={false}>
                  <DialogTitle className="text-xl">{t("landing.how")}</DialogTitle>
                  <DialogDescription>{t("landing.intro")}</DialogDescription>
                  <ol className="grid gap-5 py-2">
                    {workflow.map(({ key, icon: Icon }) => (
                      <li key={key} className="flex items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                          <Icon size={19} aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-semibold">{t(`landing.flow.${key}.title`)}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{t(`landing.flow.${key}.text`)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild><Link href="/auth/signup">{t("landing.become")}</Link></Button>
                    <DialogClose asChild><Button variant="outline">{t("common.close")}</Button></DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className={styles.eventSequence}>
            <div className={styles.weaveFlakes} aria-hidden="true">
              {weaveFlakes.map(({ left, top, speed }) => (
                <span key={left} style={{
                  "--flake-left": `${left}%`,
                  "--flake-top": `${top}svh`,
                  "--flake-speed": speed,
                } as CSSProperties} />
              ))}
            </div>
            <section id="landing-chapters" className={styles.showcase} aria-labelledby="landing-chapters-title" data-scroll-stop>
              <LandingStage
                label={t("landing.chapter.events.showcase")}
                previousLabel={t("landing.chapter.events.previous")}
                nextLabel={t("landing.chapter.events.next")}
                itemLabels={{
                  camera: t("landing.chapter.events.camera"),
                  seating: t("landing.eventPhotos.caption.seating"),
                  lighting: t("landing.eventPhotos.caption.lighting"),
                }}
              />
              <h2 id="landing-chapters-title" className="sr-only">{t("landing.chapter.title")}</h2>
              <div className={styles.chapters}>
                <div className={styles.chapter} data-scroll-stop>
                  <div className={styles.chapterContent}>
                    <h3>{t("landing.chapter.events.title")}</h3>
                    <p className={styles.chapterCopy}>{t("landing.chapter.events.text")}</p>
                    <dl className={styles.chapterDetails}>
                      <div><dt>{t("landing.chapter.examples")}</dt><dd>{t("landing.chapter.events.examples")}</dd></div>
                      <div><dt>{t("landing.chapter.providers")}</dt><dd>{t("landing.chapter.events.providers")}</dd></div>
                    </dl>
                  </div>
                </div>
              </div>
            </section>

            <section id="event-rental-photos" className={styles.eventPhotoGallery} aria-label={t("landing.eventPhotos.label")}>
              <ul className={styles.eventPhotoStrip} role="list">
                {eventPhotos.map(({ key, image }) => (
                  <li key={key} data-photo={key} className={styles.eventPhotoMedia}>
                    <Image src={image} alt={t(`landing.eventPhotos.${key}`)} fill sizes="(max-width: 780px) max(43vw, 51svh), max(24vw, 92svh)" />
                    <p className={styles.eventPhotoCaption} aria-hidden="true">{t(`landing.eventPhotos.caption.${key}`)}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className={styles.rentalMarquee} aria-labelledby="rental-marquee-title">
            <h2 id="rental-marquee-title">{t("landing.marquee.title")}</h2>
            <input type="checkbox" id="pause-rental-marquee" className={styles.marqueePause} aria-label={t("landing.marquee.pause")} />
            <label htmlFor="pause-rental-marquee" className={styles.marqueeControl} title={t("landing.marquee.pause")}>
              <Pause size={15} aria-hidden="true" />
              <Play size={15} aria-hidden="true" />
            </label>
            <div className={styles.marqueeViewport}>
              <div className={styles.marqueeTrack}>
                {[false, true].map(duplicate => (
                  <ul key={Number(duplicate)} className={styles.marqueeGroup} role="list" aria-hidden={duplicate || undefined}>
                    {rentalMarks.map(({ key, label, icon: Icon }) => (
                      <li key={key} className={styles.marqueeItem} data-rental={key}>
                        <Icon size={25} strokeWidth={1.85} aria-hidden="true" />
                        <span>{t(label)}</span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </section>
          <LandingBusiness t={t} />
          <LandingTeam t={t} />

          <section id="kite-customer-app" className={styles.customerApp} aria-labelledby="kite-customer-app-title" data-scroll-stop>
            <div className={styles.customerScene}>
              <span className={styles.customerWordmark} aria-hidden="true">KITE</span>

              <div className={styles.previewPhone} aria-hidden="true">
                <Image className={styles.handsetPhoto} src="/kite-app-handset.webp" alt="" fill sizes="(max-width: 700px) 70vw, 510px" />
                <div className={styles.phoneScreen}>
                  <div className={styles.phoneHeader}>
                    <Image src="/kite-embossed-mark.png" alt="" width={22} height={22} />
                    <ShoppingBag size={16} />
                  </div>
                  <p className={styles.phoneTitle}>{t("landing.app.explore")}</p>
                  <p className={styles.phoneSearch}><Search size={13} />{t("landing.app.search")}</p>
                  <div className={styles.phoneListings}>
                    <div className={styles.phoneListing}>
                      <Image src="/kite-rental-trek.webp" alt="" fill sizes="220px" />
                      <span>{t("landing.rentals.trek.title")}</span>
                    </div>
                    <div className={styles.phoneListing}>
                      <Image src="/kite-rental-table.webp" alt="" fill sizes="220px" />
                      <span>{t("landing.rentals.table.title")}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={`${styles.customerFeature} ${styles.campingFeature}`} aria-hidden="true">
                <Image src="/kite-rental-camping.webp" alt="" width={112} height={74} />
                <span>{t("landing.rentals.camping.title")}</span>
              </div>
              <div className={`${styles.customerFeature} ${styles.eventFeature}`} aria-hidden="true">
                <Image src="/kite-rental-ceremonies.webp" alt="" width={112} height={74} />
                <span>{t("landing.rentals.ceremonies.title")}</span>
              </div>

              <div className={styles.customerCopy}>
                <p className={styles.eyebrow}>{t("landing.app.audience")}</p>
                <h2 id="kite-customer-app-title">{t("landing.app.title")} <em>{t("landing.app.titleAccent")}</em></h2>
                <p className={styles.customerDescription}>{t("landing.app.text")}</p>
              </div>

              <div className={styles.customerDownload}>
                {googlePlayUrl ? (
                  <a className={styles.playLink} href={googlePlayUrl}>
                    <Play size={19} aria-hidden="true" />{t("landing.app.install")}
                  </a>
                ) : (
                  <p className={styles.playStatus}>
                    <Smartphone size={19} aria-hidden="true" />{t("landing.app.pending")}
                  </p>
                )}
              </div>
            </div>
          </section>
        </main>

        <footer>
          <div className={styles.footerPanel}>
            <div className={styles.footerInterior}>
              <div className={styles.footerIntro}>
                <div className={styles.footerBrand}>
                  <Link className={styles.footerWordmark} href="/">
                    <Image src="/kite-embossed-mark.png" alt="" width={42} height={42} />
                    Kite
                  </Link>
                  <p>{t("landing.footer.tagline")}</p>
                </div>
                <div className={styles.footerApp}>
                  <h2>{t("landing.app.audience")}</h2>
                  <p>{t("landing.app.text")}</p>
                  <a className={styles.footerAppLink} href={googlePlayUrl ?? "#kite-customer-app"}>
                    <Smartphone size={16} aria-hidden="true" />
                    {t(googlePlayUrl ? "landing.app.install" : "landing.app.nav")}
                  </a>
                </div>
              </div>

              <nav className={styles.footerNavigation} aria-label={t("landing.footer.navigation")}>
                <div>
                  <h2>{t("landing.footer.providers")}</h2>
                  <ul>
                    <li><Link href="/auth/signup">{t("landing.become")}</Link></li>
                    <li><a href="#provider-tools">{t("landing.business.footerLink")}</a></li>
                    <li><a href="#landing-chapters">{t("landing.chapter.title")}</a></li>
                  </ul>
                </div>
                <div>
                  <h2>{t("landing.footer.rentals")}</h2>
                  <ul>
                    <li><a href="#event-rental-photos">{t("landing.eventPhotos.label")}</a></li>
                  </ul>
                </div>
                <div>
                  <h2>{t("landing.footer.account")}</h2>
                  <ul>
                    <li><Link href="/auth/login">{t("common.signIn")}</Link></li>
                    <li><Link href="/auth/forgot-password">{t("auth.forgot.title")}</Link></li>
                  </ul>
                </div>
              </nav>
              <p className={styles.footerBottom}>© {new Date().getFullYear()} Kite</p>
            </div>
            <div className={styles.footerVista} aria-hidden="true">
              <div className={styles.footerCity}>
                <Image src="/kite-footer-skyline-outline.svg" alt="" fill unoptimized />
              </div>
              <FooterKite />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
