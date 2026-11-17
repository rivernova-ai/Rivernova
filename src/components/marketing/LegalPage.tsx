import { Navbar } from '@/components/layout/Navbar';
import { SiteFooter } from './SiteFooter';
import s from './marketing.module.css';

export type LegalSection = { id: string; title: string; body: React.ReactNode };

// Shared layout for Privacy and Terms: title block, sticky contents list, numbered sections.
export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <main className={s.page}>
      <Navbar />

      <section className={`${s.wrap} ${s.legalHead}`}>
        <span className={`${s.tag} ${s.sectionTag}`}>Legal</span>
        <h1 className={`${s.h2} ${s.legalTitle}`}>{title}</h1>
        <p className={s.legalUpdated}>Last updated {updated}</p>
      </section>

      <div className={`${s.wrap} ${s.legal}`}>
        <nav className={s.toc} aria-label="On this page">
          <span className={s.tag}>On this page</span>
          <ol>
            {sections.map((sec, i) => (
              <li key={sec.id}>
                <a href={`#${sec.id}`}>
                  <span className={s.tocNum}>{String(i + 1).padStart(2, '0')}</span>
                  {sec.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className={s.legalBody}>
          <div className={s.legalIntro}>{intro}</div>
          {sections.map((sec, i) => (
            <section key={sec.id} id={sec.id} className={s.legalSection}>
              <h2>
                <span className={s.tocNum}>{String(i + 1).padStart(2, '0')}</span>
                {sec.title}
              </h2>
              {sec.body}
            </section>
          ))}
        </article>
      </div>

      <SiteFooter />
    </main>
  );
}
