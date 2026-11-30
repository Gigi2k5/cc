import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/layout/Container";
import { LotsCadeau } from "@/components/sections/LotsCadeau";
import { Button } from "@/components/ui/Button";
import { SpecChip } from "@/components/ui/Chip";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GradientText } from "@/components/ui/GradientText";
import { Magnetic } from "@/components/ui/Magnetic";
import { Reveal } from "@/components/ui/Reveal";
import {
  TOURNOIS,
  type ReglementBloc,
  type Tournoi,
  whatsappAvecMessage,
} from "@/lib/content";

const TITRE = "Règlement des tournois UNO et échecs — Game Night 4";
const DESCRIPTION =
  "Le règlement complet des deux tournois de la Game Night 4 du samedi 12 décembre : UNO (12 places) et échecs (8 places). Format, règles de partie, lots et inscriptions.";

export const metadata: Metadata = {
  title: TITRE,
  description: DESCRIPTION,
  alternates: { canonical: "/tournois" },
  openGraph: {
    type: "article",
    locale: "fr_BJ",
    url: "/tournois",
    siteName: "Comlan Community",
    title: TITRE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITRE, description: DESCRIPTION },
};

/**
 * Le règlement des tournois, en entier.
 *
 * ### Pourquoi une page, et pas un accordéon sur l'accueil
 *
 * Cette page a deux lecteurs, et aucun des deux n'est en train de parcourir le
 * site : le joueur qui veut savoir si le cumul des +4 est autorisé avant de
 * s'inscrire, et **l'arbitre, le jour J, son téléphone à la main**, qui doit
 * trancher un litige en dix secondes. Les deux ont besoin d'une adresse stable
 * qu'on colle dans le groupe WhatsApp, pas d'une ancre au milieu d'une page
 * d'accueil de onze sections.
 *
 * Tout est déplié : rien à ouvrir, rien à chercher. Sur un téléphone, un
 * `Ctrl+F` ne fonctionne pas sur un accordéon fermé.
 *
 * ### Pourquoi elle n'est pas qu'un mur de texte
 *
 * Un règlement qu'on ne lit pas ne règle rien. Chaque tournoi ouvre donc sur
 * son image en grand, ses articles sont numérotés, et les lots sortent d'une
 * boîte à cadeaux qui s'ouvre au défilement. Rien de tout cela n'ajoute une
 * information : tout sert à ce qu'on arrive jusqu'au bout.
 *
 * Le contenu est un résumé fidèle du document de travail — les mentions « à
 * confirmer » n'y figurent pas. Même règle que pour une édition sans date :
 * ce qui n'est pas arrêté n'est pas écrit.
 */
export default function TournoisPage() {
  return (
    <main id="top" className="relative z-10 flex-1 py-[calc(var(--section-y)/2)]">
      <Container>
        <Reveal>
          {/* Le fil d'Ariane est un vrai lien de retour, pas une décoration :
              on arrive souvent ici depuis WhatsApp, sans être passé par
              l'accueil. */}
          <Link
            href="/#evenements"
            className="group inline-flex min-h-11 items-center gap-2 font-mono text-[0.6875rem] tracking-[0.18em] text-gris uppercase transition-colors duration-[var(--duration-micro)] ease-micro hover:text-craie"
          >
            <span
              aria-hidden="true"
              className="text-rouge transition-[translate] duration-[var(--duration-micro)] ease-micro group-hover:-translate-x-1"
            >
              ←
            </span>
            {TOURNOIS.page.retour}
          </Link>

          <Eyebrow className="mt-8">{TOURNOIS.page.eyebrow}</Eyebrow>
          <h1 className="mt-6 max-w-[16ch] font-impact text-[clamp(2.2rem,5vw,3.25rem)] leading-[1.1]">
            Règlement des{" "}
            <GradientText as="em">tournois</GradientText>
          </h1>
          <p className="mt-6 max-w-[58ch] text-[1.0625rem] leading-[1.7] text-gris">
            {TOURNOIS.page.lead}
          </p>
          <p className="mt-4 max-w-[58ch] text-[0.9375rem] leading-[1.7] text-craie-2">
            {TOURNOIS.unSeul} {TOURNOIS.dateLimite}
          </p>
        </Reveal>

        {/* Un sommaire, parce que la page est longue et qu'on y arrive souvent
            avec une question précise en tête. Quatre cibles, pas un menu. */}
        <Reveal delay={60}>
          <nav aria-label="Sommaire du règlement" className="mt-10">
            <ul className="flex flex-wrap gap-2.5">
              {[
                { href: "#commun", label: TOURNOIS.page.sectionCommun },
                ...TOURNOIS.items.map((t) => ({
                  href: `#${t.slug}`,
                  label: t.nom,
                })),
                { href: "#lots", label: TOURNOIS.lots.titre },
              ].map((lien) => (
                <li key={lien.href}>
                  <a
                    href={lien.href}
                    className="inline-flex min-h-11 items-center rounded-sm border border-ligne bg-surface-2 px-4 font-mono text-xs text-craie transition-colors duration-[var(--duration-micro)] ease-micro hover:border-rouge hover:text-rouge"
                  >
                    {lien.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>

        {/* ------------------------------------------------ Règles communes */}
        <Reveal delay={80}>
          <section
            id="commun"
            aria-labelledby="commun-titre"
            className="mt-18 scroll-mt-28 border-t border-ligne pt-12"
          >
            <TitreSection id="commun-titre" rang="00">
              {TOURNOIS.page.sectionCommun}
            </TitreSection>
            <Blocs blocs={TOURNOIS.commun} />
          </section>
        </Reveal>

        {/* ------------------------------------- Un tournoi, puis l'autre */}
        {TOURNOIS.items.map((tournoi, index) => (
          <Reveal key={tournoi.slug} delay={80}>
            <TournoiSection tournoi={tournoi} rang={index + 1} />
          </Reveal>
        ))}

        {/* ---------------------------------------------------------- Lots */}
        <Reveal delay={80}>
          <section
            id="lots"
            aria-labelledby="lots-titre"
            className="mt-18 scroll-mt-28 border-t border-ligne pt-12"
          >
            <TitreSection id="lots-titre" rang="03">
              {TOURNOIS.lots.titre}
            </TitreSection>
            <p className="mt-6 max-w-[58ch] text-[1.0625rem] leading-[1.7] text-gris">
              {TOURNOIS.lots.lead}
            </p>

            <LotsCadeau />

            <div className="mt-16 border-t border-ligne-faible pt-12">
              <Blocs blocs={TOURNOIS.lots.blocs} depart={1} />
            </div>

            <p className="mt-10">
              <a
                href={TOURNOIS.lots.partenaire.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-mono text-[0.6875rem] tracking-[0.14em] text-gris underline decoration-ligne underline-offset-[6px] transition-colors duration-[var(--duration-micro)] ease-micro hover:text-craie hover:decoration-rouge"
              >
                {TOURNOIS.lots.partenaire.label}
              </a>
            </p>
          </section>
        </Reveal>

        <Reveal delay={80}>
          <p className="mt-16 font-mono text-[0.625rem] tracking-[0.14em] text-gris-faible">
            {TOURNOIS.horairesNote}
          </p>
        </Reveal>
      </Container>
    </main>
  );
}

/**
 * Le titre d'une section du règlement, précédé de son numéro en voix machine.
 *
 * Le numéro n'est pas un ornement : sur une page qu'on parcourt au pouce, il
 * donne la position — on sait qu'on est au deuxième tournoi sur trois blocs,
 * sans avoir à remonter. Il est `aria-hidden` : « zéro deux » lu avant chaque
 * titre ne rend service à personne.
 */
function TitreSection({
  children,
  id,
  rang,
}: {
  children: React.ReactNode;
  id: string;
  rang: string;
}) {
  return (
    <div className="flex items-baseline gap-5">
      <span
        aria-hidden="true"
        className="font-mono text-[clamp(1.75rem,3.6vw,2.4rem)] leading-[1.1] text-rouge/35"
      >
        {rang}
      </span>
      <h2
        id={id}
        className="font-impact text-[clamp(1.75rem,3.6vw,2.4rem)] leading-[1.1]"
      >
        {children}
      </h2>
    </div>
  );
}

/**
 * Un tournoi : son panneau d'ouverture, puis son règlement.
 *
 * L'image occupe une colonne entière et non plus une vignette de 160px dans un
 * coin. Une image timide ne décore pas une page, elle y laisse un trou : à
 * cette taille elle annonce enfin de quoi on parle avant qu'on ait lu un mot.
 * En dessous de 1024px elle devient un bandeau 16/10 en tête de section, parce
 * qu'une colonne portrait de la largeur d'un téléphone mangerait un écran
 * entier avant le premier article.
 */
function TournoiSection({ tournoi, rang }: { tournoi: Tournoi; rang: number }) {
  const titreId = `${tournoi.slug}-titre`;

  return (
    <section
      id={tournoi.slug}
      aria-labelledby={titreId}
      className="mt-18 scroll-mt-28 border-t border-ligne pt-12"
    >
      <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-14">
        <div className="lg:order-1">
          <TitreSection id={titreId} rang={`0${rang}`}>
            {tournoi.nom}
          </TitreSection>

          <p className="mt-5 max-w-[54ch] text-[1.0625rem] leading-[1.7] text-gris">
            {tournoi.lead}
          </p>

          <dl className="mt-8 max-w-[34rem] border-b border-ligne-faible">
            {tournoi.specs.map((spec) => (
              <div
                key={spec.label}
                className="flex items-baseline gap-4 border-t border-ligne-faible py-3.5 sm:gap-6"
              >
                <dt className="w-23 shrink-0 font-mono text-[0.625rem] tracking-[0.16em] text-gris sm:w-26 sm:text-[0.6875rem] sm:tracking-[0.18em]">
                  {spec.label}
                </dt>
                <dd className="font-mono text-[0.78125rem] text-craie sm:text-[0.875rem]">
                  {spec.value}
                  {spec.to ? (
                    <>
                      {" "}
                      <span className="text-gris">→</span> {spec.to}
                    </>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-8">
            <Magnetic>
              <Button
                href={whatsappAvecMessage(tournoi.inscription.message)}
                size="lg"
                className="w-full sm:w-auto"
              >
                {tournoi.inscription.label}
              </Button>
            </Magnetic>
          </p>
        </div>

        {/* En premier dans le DOM sous 1024px — l'image ouvre la section — et
            renvoyée à droite au-delà, par `order`. */}
        <figure className="mb-10 lg:order-2 lg:mb-0">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-ligne bg-encre lg:aspect-[3/4]">
            <Image
              src={tournoi.image.src}
              alt={tournoi.image.alt}
              fill
              sizes="(min-width: 1024px) 352px, 92vw"
              className="object-cover"
            />
            {/* Voile du bas : l'étiquette s'y pose sans dépendre de ce que
                l'image a sous elle. */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-encre to-transparent"
            />
            <p className="absolute bottom-4 left-4">
              <SpecChip>{tournoi.badge}</SpecChip>
            </p>
          </div>
        </figure>
      </div>

      <Blocs blocs={tournoi.reglement} />
    </section>
  );
}

/**
 * Les articles d'un règlement : un numéro, un titre en voix machine, puis de la
 * prose, une liste, ou les deux.
 *
 * Deux colonnes à partir de 1024px — le numéro et le titre à gauche, le texte
 * à droite. C'est la mise en page d'un règlement imprimé, et elle fait ici un
 * vrai travail : l'œil retrouve un article d'un coup d'œil sur la colonne de
 * gauche, au lieu de relire des paragraphes empilés tous pareils.
 */
function Blocs({
  blocs,
  depart = 1,
}: {
  blocs: readonly ReglementBloc[];
  /** Décale la numérotation quand plusieurs groupes se suivent. */
  depart?: number;
}) {
  return (
    <div className="mt-10 flex flex-col">
      {blocs.map((bloc, index) => (
        <article
          key={bloc.titre}
          className="grid gap-3 border-t border-ligne-faible py-7 lg:grid-cols-[14rem_1fr] lg:gap-10"
        >
          <h3 className="flex items-baseline gap-3">
            <span
              aria-hidden="true"
              className="font-mono text-[0.6875rem] tracking-[0.14em] text-rouge/50"
            >
              {String(index + depart).padStart(2, "0")}
            </span>
            <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-rouge uppercase">
              {bloc.titre}
            </span>
          </h3>

          <div className="max-w-[68ch]">
            {bloc.corps ? (
              <p className="text-[0.9375rem] leading-[1.75] text-gris">
                {bloc.corps}
              </p>
            ) : null}
            {bloc.points ? (
              <ul className="mt-3 flex flex-col gap-2.5">
                {bloc.points.map((point) => (
                  <li
                    key={point}
                    className="flex gap-3 text-[0.9375rem] leading-[1.75] text-gris"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[0.55em] size-1 shrink-0 rounded-full bg-rouge"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
