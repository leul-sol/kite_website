import Link from "next/link";
import Image from "next/image";
import { Instrument_Serif } from "next/font/google";
import { ArrowDown, ArrowRight, CalendarCheck, CircleHelp, ClipboardCheck, Package, Play, Search, ShoppingBag, Smartphone, Store, Users, Wallet } from "lucide-react";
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
import { RentalGallery } from "./rental-gallery";
import { FooterKite } from "./footer-kite";
import styles from "./landing.module.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-hero",
  display: "swap",
});

const workflow = [
  { key: "list", icon: Store },
  { key: "book", icon: CalendarCheck },
  { key: "deliver", icon: ClipboardCheck },
] as const;

const providerCapabilities = [
  { key: "inventory", icon: Package },
  { key: "bookings", icon: CalendarCheck },
  { key: "team", icon: Users },
  { key: "earnings", icon: Wallet },
] as const;

const rentalScenes = [
  { key: "camping", image: "/kite-rental-camping.webp" },
  { key: "ceremonies", image: "/kite-rental-ceremonies.webp" },
  { key: "home", image: "/kite-rental-home.webp" },
  { key: "trek", image: "/kite-rental-trek.webp" },
  { key: "stage", image: "/kite-rental-stage.webp" },
  { key: "table", image: "/kite-rental-table.webp" },
  { key: "hosting", image: "/kite-rental-hosting.webp" },
] as const;

const rentalPhotoTiles = [
  { row: 1, column: 5, image: "/kite-rental-camping.webp" },
  { row: 1, column: 13, image: "/kite-rental-home.webp" },
  { row: 2, column: 4, image: "/kite-rental-hosting.webp" },
  { row: 2, column: 14, image: "/kite-rental-table.webp" },
  { row: 3, column: 6, image: "/kite-chapter-bookings.webp" },
  { row: 3, column: 12, image: "/kite-event-reception.webp" },
  { row: 4, column: 4, image: "/kite-chapter-listings.webp" },
  { row: 4, column: 14, image: "/kite-rental-stage.webp" },
  { row: 5, column: 5, image: "/kite-rental-trek.webp" },
  { row: 5, column: 13, image: "/kite-service-hero.webp" },
  { row: 7, column: 5, image: "/kite-rental-ceremonies.webp" },
  { row: 7, column: 13, image: "/kite-chapter-earnings.webp" },
];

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
  const chapters = [
    {
      key: "events",
      image: "/kite-event-still-life.webp",
    },
    {
      key: "construction",
      image: "/kite-workflow-construction.webp",
    },
    {
      key: "homeTech",
      image: "/kite-workflow-home-tech.webp",
    },
  ] as const;

  return (
    <div className={`${styles.canvas} ${instrumentSerif.variable}`}>
      <div className={styles.frame}>
        <header className={styles.header}>
          <Link href="/" className={styles.brand}>
            <Image src="/kite-mark.png" alt="" width={28} height={28} />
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

          <section id="landing-chapters" className={styles.showcase} aria-labelledby="landing-chapters-title" data-scroll-stop>
            <LandingStage images={chapters.map(({ image }) => image)} />
            <h2 id="landing-chapters-title" className="sr-only">{t("landing.chapter.title")}</h2>
            <ol className={styles.chapters}>
              {chapters.map(({ key }, index) => (
                <li key={key} className={styles.chapter} data-chapter data-scroll-stop>
                  <div className={styles.chapterContent}>
                    <div className={styles.chapterProgress} aria-hidden="true">
                      {chapters.map(({ key: stepKey }, step) => <span key={stepKey} data-reached={step <= index} />)}
                    </div>
                    <p className={styles.chapterLabel}>{t(`landing.chapter.${key}.label`)}</p>
                    <h3>{t(`landing.chapter.${key}.title`)}</h3>
                    <p className={styles.chapterCopy}>{t(`landing.chapter.${key}.text`)}</p>
                    <dl className={styles.chapterDetails}>
                      <div><dt>{t("landing.chapter.examples")}</dt><dd>{t(`landing.chapter.${key}.examples`)}</dd></div>
                      <div><dt>{t("landing.chapter.providers")}</dt><dd>{t(`landing.chapter.${key}.providers`)}</dd></div>
                    </dl>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="provider-capabilities" className={styles.providerCapabilities} aria-labelledby="provider-capabilities-title" data-scroll-stop>
            <div className={styles.providerBanner}>
              <p>{t("landing.manage.banner")}</p>
              <Link href="/auth/signup" className={styles.providerBannerLink}>
                {t("landing.become")} <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <div className={styles.capabilityLayout}>
              <div className={styles.capabilityIntro}>
                <h2 id="provider-capabilities-title">{t("landing.manage.title")}</h2>
                <p>{t("landing.manage.intro")}</p>
              </div>
              <ul className={styles.capabilityList} role="list">
                {providerCapabilities.map(({ key, icon: Icon }) => (
                  <li key={key}>
                    <span className={styles.capabilityIcon}><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></span>
                    <div>
                      <h3>{t(`landing.manage.${key}.title`)}</h3>
                      <p>{t(`landing.manage.${key}.text`)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="rental-overview" className={styles.rentalOverview} aria-labelledby="rental-overview-title" data-scroll-stop>
            <div className={styles.rentalTiles} aria-hidden="true">
              <div className={styles.rentalTileBackdrop}>
                {Array.from({ length: 119 }, (_, index) => <span key={index} />)}
              </div>
              <div className={styles.rentalTilePhotos}>
                {rentalPhotoTiles.map(({ row, column, image }) => (
                  <span key={image} style={{ gridArea: `${row} / ${column}` }}>
                    <Image src={image} alt="" fill sizes="(max-width: 600px) 36px, (max-width: 1200px) 6vw, 72px" />
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.rentalOverviewContent}>
              <h2 id="rental-overview-title">{t("landing.rentals.overview")}</h2>
              <a className={styles.primary} href="#kite-rental-categories">
                {t("landing.rentals.title")} <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </section>

          <RentalGallery
            title={t("landing.rentals.title")}
            openLabel={t("landing.rentals.open")}
            closeLabel={t("landing.rentals.close")}
            previousLabel={t("landing.rentals.previous")}
            nextLabel={t("landing.rentals.next")}
            scenes={rentalScenes.map(({ key, image }) => ({
              image,
              title: t(`landing.rentals.${key}.title`),
              label: t(`landing.rentals.${key}.label`),
              description: t(`landing.rentals.${key}.text`),
            }))}
          />

          <section id="kite-customer-app" className={styles.customerApp} aria-labelledby="kite-customer-app-title" data-scroll-stop>
            <div className={styles.customerScene}>
              <span className={styles.customerWordmark} aria-hidden="true">KITE</span>

              <div className={styles.previewPhone} aria-hidden="true">
                <Image className={styles.handsetPhoto} src="/kite-app-handset.webp" alt="" fill sizes="(max-width: 700px) 70vw, 510px" />
                <div className={styles.phoneScreen}>
                  <div className={styles.phoneHeader}>
                    <Image src="/kite-mark.png" alt="" width={22} height={22} />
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

        <footer className={styles.footer}>
          <FooterKite />
          <div className={styles.footerInterior}>
            <div className={styles.footerBrand}>
              <p className={styles.footerName}>Kite</p>
              <p className={styles.footerTagline}>{t("landing.footer.tagline")}</p>
              <div className={styles.footerActions}>
                <Link className={styles.primary} href="/auth/signup">{t("landing.become")}</Link>
                <a className={styles.footerAppLink} href="#kite-customer-app">{t("landing.app.nav")}</a>
              </div>
            </div>

            <nav className={styles.footerNavigation} aria-label={t("landing.footer.navigation")}>
              <div>
                <h2>{t("landing.footer.providers")}</h2>
                <ul>
                  <li><a href="#landing-chapters">{t("landing.chapter.title")}</a></li>
                  <li><Link href="/auth/login">{t("common.signIn")}</Link></li>
                </ul>
              </div>
              <div>
                <h2>{t("landing.app.audience")}</h2>
                <ul>
                  <li><a href="#kite-rental-categories">{t("landing.rentals.title")}</a></li>
                  <li><a href="#kite-customer-app">{t("landing.app.nav")}</a></li>
                </ul>
              </div>
            </nav>
          </div>
          <div className={styles.footerBottom}>© {new Date().getFullYear()} Kite</div>
        </footer>
      </div>
    </div>
  );
}
