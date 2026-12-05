import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { getT } from "@/i18n/server";
import { ProviderDemo } from "./provider-demo";
import styles from "./landing-business.module.css";

export function LandingBusiness({ t }: { t: Awaited<ReturnType<typeof getT>>["t"] }) {
  return (
    <section id="provider-tools" className={styles.providerSection} aria-labelledby="provider-tools-title">
      <div className={styles.providerCopy}>
        <h2 id="provider-tools-title">
          {t("landing.business.title")}{" "}
          <em>{t("landing.business.titleClosing")}</em>
        </h2>
        <p className={styles.providerIntro}>{t("landing.business.intro")}</p>
        <Link className={styles.providerLink} href="/auth/signup">
          {t("landing.become")} <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <ProviderDemo />
    </section>
  );
}
