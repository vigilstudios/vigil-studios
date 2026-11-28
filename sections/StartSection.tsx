import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { CampaignLink } from "@/components/creators/CampaignLink";
import { Container, Eyebrow, Section } from "@/components/site/primitives";
import { Card, CardRow } from "@/components/site/Cards";
import { Reveal } from "@/components/site/Reveal";
import { START } from "@/lib/site-copy";
import { formatMoney } from "@/lib/vigil/format";
import { PACKAGE_FINDER_HREF, PACKAGE_FINDER_LABEL } from "@/lib/vigil/package-finder";
import { getPublicPricing } from "@/lib/vigil/queries/public-pricing";
import styles from "./start-section.module.css";

/**
 * Meet the customer where they are: the three builds as three starting
 * points on a green band. Names and prices are the build_prices rows; the
 * stage copy is START in site-copy.
 */
export async function StartSection() {
  const { builds } = await getPublicPricing();
  return (
    <Section id="start" tabIndex={-1} fill accent className={`isolate overflow-hidden ${styles.section}`}>
      <Container className={styles.content}>
        <Reveal className={styles.intro}>
          <div className="mx-auto max-w-2xl text-center">
            <p className={`mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--text-on-accent-section)] ${styles.kicker}`}>{START.eyebrow}</p>
            <h2 className={`text-3xl font-semibold tracking-tight text-[color:var(--text-on-accent-section)] sm:text-4xl ${styles.title}`}>
              <span className={styles.titlePrefix}>{START.titlePrefix}{" "}</span>{START.title}
            </h2>
          </div>
        </Reveal>
        <CardRow className={`mt-6 md:grid-cols-3 ${styles.cards}`}>
          {builds.map((b) => {
            const stage = START.stages[b.kind];
            return (
              <Card key={b.kind} className={styles.cardSlot}>
                <div data-cursor="light" className={`flex h-full flex-col rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-primary)] p-5 text-[color:var(--text-primary)] lg:p-6 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[color:var(--accent)] ${styles.card}`}>
                  <Eyebrow tone={stage.tone}>{stage.stage}</Eyebrow>
                  <h3 className="text-xl font-semibold tracking-tight">{b.name}</h3>
                  <p className={`mt-1.5 text-[14px] leading-6 text-[color:var(--text-secondary)] ${styles.description}`}>{stage.body}</p>
                  <p className={`mt-4 text-3xl font-semibold tracking-tight ${styles.price}`}>
                    {b.amountCents != null ? formatMoney(b.amountCents, b.currency).replace(/\.00$/, "") : "Quoted"}
                    <span className="text-sm font-normal text-[color:var(--text-secondary)]"> {b.amountCents != null ? "once, plus a Vigil plan" : "after a short call"}</span>
                  </p>
                  <ul className={`mt-4 space-y-1.5 text-sm text-[color:var(--text-secondary)] ${styles.features}`}>
                    {stage.bullets.map((x) => (
                      <li key={x} className="flex items-start gap-2">
                        <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[color:var(--accent)]" /> {x}
                      </li>
                    ))}
                  </ul>
                  <div className={`mt-auto pt-5 ${styles.action}`}>
                    <Link href={stage.cta.href} className="btn-secondary inline-flex min-h-11 w-full !px-4 !py-2 text-sm font-semibold">
                      {stage.cta.label} <ArrowRight className="ml-1.5 h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </CardRow>
        <Reveal className={styles.callout} delay={0.2}>
          <div className={styles.guidance}>
            <p className={styles.fitPrompt}>Not sure which package to choose?</p>
            <CampaignLink href={PACKAGE_FINDER_HREF} placement="website_package_guidance" variant="primary" className={styles.fitLink}>
              {PACKAGE_FINDER_LABEL} <ArrowRight size={16} aria-hidden="true" />
            </CampaignLink>
            <p className={styles.fitDetail}>Get a package recommendation</p>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
