import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { Card, CardText, CardTitle } from "@/components/ui/Card";
import { SpecChip } from "@/components/ui/Chip";
import { Magnetic } from "@/components/ui/Magnetic";
import { TOURNOIS, type Tournoi, whatsappAvecMessage } from "@/lib/content";

/**
 * Les deux tournois de la soirée, dans la fiche de l'édition.
 *
 * ### Pourquoi ici, et pas dans une section à part
 *
 * Un tournoi n'existe pas tout seul : il se joue pendant une soirée précise,
 * il est compris dans un ticket précis, et la question qu'il pose au visiteur
 * — « est-ce que je viens ? » — est exactement celle que pose la fiche. Le
 * sortir dans sa propre section de la page d'accueil l'aurait détaché de la
 * date, du tarif et du bouton de billetterie, c'est-à-dire de tout ce qui lui
 * donne son sens.
 *
 * ### Pourquoi seulement un résumé
 *
 * Le règlement complet fait trois pages. Posé ici, il noierait la section la
 * plus dense du site. Ce bloc ne porte donc que les quatre faits qui décident
 * d'une inscription — places, format, horaire, lot — et renvoie à /tournois
 * pour le reste. C'est aussi l'adresse que l'arbitre ouvre le jour J.
 */
export function TournoisBloc() {
  return (
    <section
      aria-labelledby="tournois-heading"
      className="mt-14 border-t border-ligne pt-12 lg:mt-18 lg:pt-14"
    >
      <h4
        id="tournois-heading"
        className="font-display text-[clamp(1.375rem,2.4vw,1.75rem)] leading-[1.2] tracking-[-0.01em]"
      >
        {TOURNOIS.heading}
      </h4>
      <p className="mt-3 max-w-[56ch] text-[0.9375rem] leading-[1.7] text-gris">
        {TOURNOIS.lead}
      </p>
      {/* La seule contrainte qui change une décision : on choisit, on ne fait
          pas les deux. Elle est donc en craie, pas en gris. */}
      <p className="mt-2 max-w-[56ch] text-[0.9375rem] leading-[1.7] text-craie-2">
        {TOURNOIS.unSeul}
      </p>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2">
        {TOURNOIS.items.map((tournoi) => (
          <li key={tournoi.slug}>
            <TournoiCard tournoi={tournoi} />
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-6">
        <p className="font-mono text-[0.6875rem] tracking-[0.14em] text-gris">
          {TOURNOIS.dateLimite}
        </p>
        {/* Lien interne : `Link` et non `Button`, qui rendrait un <a> nu sans
            préchargement ni transition client. */}
        {/* `min-h-11` : c'est un lien autonome, pas un mot souligné au fil du
            texte. Sans lui sa cible ne fait que la hauteur de la ligne — 25px
            mesurés, loin des 44px de §12. La rangée est déjà plus haute que
            ça, donc rien ne bouge à l'écran. */}
        <Link
          href={TOURNOIS.lienReglement.href}
          className="group inline-flex min-h-11 w-fit items-center gap-2 text-[0.9375rem] font-medium text-craie underline decoration-ligne underline-offset-[6px] transition-colors duration-[var(--duration-micro)] ease-micro hover:decoration-rouge"
        >
          {TOURNOIS.lienReglement.label}
          <span
            aria-hidden="true"
            className="text-rouge transition-[translate] duration-[var(--duration-micro)] ease-micro group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>

      <p className="mt-3 font-mono text-[0.625rem] tracking-[0.14em] text-gris-faible">
        {TOURNOIS.horairesNote}
      </p>
    </section>
  );
}

/**
 * Une carte de tournoi : l'image en bandeau, puis les faits en fiche
 * technique — la même langue que la fiche de l'édition juste au-dessus.
 *
 * L'image est en ratio fixe et `object-cover` : les deux sources n'ont pas le
 * même format (896×1344 et 736×1308), et deux vignettes de hauteurs
 * différentes côte à côte se lisent comme une erreur de gabarit.
 */
function TournoiCard({ tournoi }: { tournoi: Tournoi }) {
  return (
    <Card className="h-full gap-0 p-0">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-lg border-b border-ligne bg-encre">
        <Image
          src={tournoi.image.src}
          alt={tournoi.image.alt}
          fill
          sizes="(min-width: 1024px) 420px, (min-width: 640px) 45vw, 90vw"
          className="object-cover opacity-85 transition-opacity duration-[var(--duration-standard)] ease-standard group-hover:opacity-100"
        />
      </div>

      {/* `p-6 sm:p-7`, comme la carte d'édition passée : à 390px la fiche
          n'offre que 269px de carte, et 28px de marge de chaque côté n'en
          laissaient que 213 au texte. C'est aussi le rembourrage que portent
          déjà les autres cartes du site. */}
      <div className="flex flex-1 flex-col gap-3 p-6 sm:p-7">
        <p>
          <SpecChip>{tournoi.badge}</SpecChip>
        </p>
        <CardTitle className="mt-1">{tournoi.nom}</CardTitle>
        <CardText>{tournoi.lead}</CardText>

        {/* Paires libellé/valeur : une liste de définitions, pas un tableau de
            mise en page.

            Le libellé est AU-DESSUS de la valeur, et non à sa gauche comme
            dans la fiche de l'édition. Ces cartes font deux colonnes à partir
            de 640px : la colonne de libellés y mangeait un tiers de la largeur
            et « 3 tables de 4, puis finale à 3 » se brisait en trois lignes
            aux bords tous différents. Empilé, chaque valeur dispose de toute
            la carte. */}
        <dl className="mt-3 border-b border-ligne-faible">
          {tournoi.specs.map((spec) => (
            <div
              key={spec.label}
              className="flex flex-col gap-1 border-t border-ligne-faible py-3"
            >
              <dt className="font-mono text-[0.625rem] tracking-[0.14em] text-gris">
                {spec.label}
              </dt>
              <dd className="font-mono text-[0.75rem] leading-[1.5] text-craie">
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

        <p className="mt-auto pt-4">
          <Magnetic>
            <Button
              href={whatsappAvecMessage(tournoi.inscription.message)}
              size="md"
              variant="ghost"
              className="w-full"
            >
              {tournoi.inscription.label}
            </Button>
          </Magnetic>
        </p>
      </div>
    </Card>
  );
}
