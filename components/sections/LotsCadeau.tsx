"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";

import { SpecChip } from "@/components/ui/Chip";
import { TOURNOIS } from "@/lib/content";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";

const LOTS = TOURNOIS.lots.items;
const N = LOTS.length;

/**
 * Les lots : une boîte à cadeaux vue de dessus, sur fond rouge, qu'on ouvre en
 * descendant — et dans laquelle les lots défilent un par un.
 *
 * ### Le déroulé
 *
 * La scène s'épingle sous la navigation pendant environ trois hauteurs d'écran
 * de défilement. Pendant ce temps :
 *
 * 1. la boîte est fermée, nœud sur le dessus ;
 * 2. le couvercle se soulève vers le lecteur — il grossit, son ombre s'étale —
 *    puis se pose de travers en haut à droite, comme sur la photo de
 *    référence ;
 * 3. une lumière chaude monte de la cavité, et le premier lot apparaît ;
 * 4. les lots défilent dans la boîte comme sur un tapis : chacun s'arrête au
 *    centre le temps qu'on lise sa légende, puis cède la place au suivant ;
 * 5. la scène se libère sur le dernier lot.
 *
 * ### Pourquoi un défilement épinglé, et une seule fois
 *
 * C'est la seule scène épinglée du site. Épingler une section, c'est confisquer
 * un temps le défilement au lecteur : acceptable pour un moment qui raconte
 * quelque chose, insupportable si ça se répète. Les lots sont ce moment-là.
 *
 * ### Pourquoi la progression est lissée
 *
 * Une molette avance par crans de 100px : appliquée telle quelle, l'animation
 * saute de cran en cran. La progression affichée RATTRAPE donc la progression
 * réelle à chaque frame (interpolation exponentielle), ce qui donne un geste
 * continu tout en restant attaché à la barre de défilement. La boucle s'arrête
 * d'elle-même dès que l'écart devient invisible.
 *
 * ### Ce qui se passe quand ça ne peut pas s'animer
 *
 * Les valeurs par défaut, écrites en CSS, décrivent la boîte OUVERTE, couvercle
 * posé, premier lot dans la cavité. Sans JS, ou en mouvement réduit, il n'y a
 * ni piste ni épinglage : la scène est une illustration fixe. Les quatre lots
 * restent décrits en toutes lettres par les articles du règlement qui suivent
 * (« Champion du UNO », « Champion des échecs » et ses trois choix). On perd le
 * geste, jamais le contenu.
 *
 * ### Accessibilité
 *
 * La scène entière est `aria-hidden` : c'est une mise en scène. Ce que lit un
 * lecteur d'écran, ce sont ces mêmes articles du règlement, juste en dessous.
 * Une grille d'images des lots les doublait ; elle a été retirée à la demande,
 * et rien de ce qu'elle disait n'a disparu avec elle.
 */
export function LotsCadeau() {
  const racine = useRef<HTMLDivElement>(null);
  const piste = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  /* `useReducedMotion` vaut `true` au rendu serveur et pendant l'hydratation
     (on suppose le pire tant qu'on ne sait pas). Le HTML servi est donc
     toujours l'illustration fixe, et la piste n'apparaît qu'une fois le
     navigateur connu. */
  const anime = !reduced;

  useEffect(() => {
    if (!anime) return;
    const noeud = racine.current;
    const rail = piste.current;
    const fixe = scene.current;
    if (!noeud || !rail || !fixe) return;

    let cible = 0;
    let courant = 0;
    let frame = 0;

    const lireCible = () => {
      const rect = rail.getBoundingClientRect();
      /* La distance que la scène épinglée parcourt réellement : la hauteur de
         la piste moins la sienne. */
      const course = rect.height - fixe.offsetHeight;
      if (course <= 0) return 0;
      const navH =
        Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--nav-h"),
        ) || 0;
      return borne((navH - rect.top) / course);
    };

    const ecrire = (p: number) => {
      /* --- Le couvercle : il attend un instant, puis s'ouvre. --- */
      const pl = etale(borne((p - 0.05) / 0.2));
      /* --- La lumière monte un peu après lui. --- */
      const g = borne((p - 0.1) / 0.12);
      /* --- L'invitation « descends pour ouvrir » s'efface tout de suite. --- */
      const intro = 1 - borne((p - 0.02) / 0.07);

      /* --- Le tapis. `T` est la position du tapis en nombre de lots : 0 quand
         le premier est au centre, 3 quand c'est le dernier. Chaque segment se
         tient immobile pendant sa première moitié — le temps de lire — puis
         glisse jusqu'au lot suivant pendant la seconde. --- */
      const s = borne((p - 0.27) / 0.68);
      const u = s * (N - 1 + 0.75);
      const i = Math.min(Math.floor(u), N - 1);
      const x = u - i;
      const T = i >= N - 1 ? N - 1 : i + etale(borne((x - 0.5) / 0.5));

      noeud.style.setProperty("--pl", pl.toFixed(4));
      noeud.style.setProperty("--g", g.toFixed(4));
      noeud.style.setProperty("--intro", intro.toFixed(4));
      for (let k = 0; k < N; k++) {
        const d = k - T;
        noeud.style.setProperty(`--d${k}`, d.toFixed(4));
        noeud.style.setProperty(`--a${k}`, Math.abs(d).toFixed(4));
      }
    };

    const boucle = () => {
      /* Rattrapage exponentiel : 18% de l'écart par frame, soit ~90% en un
         dixième de seconde à 60 i/s. Assez vif pour rester attaché au
         défilement, assez doux pour effacer les crans de la molette. */
      courant += (cible - courant) * 0.18;
      if (Math.abs(cible - courant) < 0.0005) courant = cible;
      ecrire(courant);
      frame = courant === cible ? 0 : requestAnimationFrame(boucle);
    };

    const relancer = () => {
      cible = lireCible();
      if (!frame) frame = requestAnimationFrame(boucle);
    };

    /* Premier état sans lissage : arriver sur la page au milieu de la scène
       (retour arrière, lien profond) ne doit pas jouer l'ouverture à blanc. */
    cible = lireCible();
    courant = cible;
    ecrire(courant);

    window.addEventListener("scroll", relancer, { passive: true });
    window.addEventListener("resize", relancer, { passive: true });
    return () => {
      window.removeEventListener("scroll", relancer);
      window.removeEventListener("resize", relancer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [anime]);

  return (
    <div ref={racine} className="cadeau mt-12" data-anime={anime ? "true" : undefined}>
      {/* ---------------------------------------------------- La mise en scène */}
      <div ref={piste} className="cadeau-piste" aria-hidden="true">
        <div ref={scene} className="cadeau-scene">
          <div className="cadeau-panneau">
            <div className="cadeau-colonne-boite">
              <div className="cadeau-boite">
                <div className="cadeau-ombre-sol" />
                <div className="cadeau-rebord">
                  {/* Les quatre bouts de ruban qui dépassent du rebord. */}
                  <span className="cadeau-ruban-bord cadeau-ruban-bord--haut" />
                  <span className="cadeau-ruban-bord cadeau-ruban-bord--bas" />
                  <span className="cadeau-ruban-bord cadeau-ruban-bord--gauche" />
                  <span className="cadeau-ruban-bord cadeau-ruban-bord--droite" />

                  <div className="cadeau-cavite">
                    <div className="cadeau-lueur" />
                    {LOTS.map((lot, k) => (
                      <div key={lot.slug} className="cadeau-lot" style={varsLot(k)}>
                        <Image
                          src={lot.image.src}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 380px, 70vw"
                          className="object-cover"
                        />
                      </div>
                    ))}
                    {/* Les parois et l'ombre portée du rebord, posées PAR-DESSUS
                        les lots : c'est ce qui donne l'impression qu'ils sont
                        dans la boîte et non collés sur elle. */}
                    <div className="cadeau-parois" />
                  </div>
                </div>

                {/* L'ombre du couvercle, à part : elle se déplace et
                    s'estompe sans jamais être repeinte. */}
                <div className="cadeau-couvercle-ombre" />
                <div className="cadeau-couvercle">
                  <span className="cadeau-ruban cadeau-ruban--h" />
                  <span className="cadeau-ruban cadeau-ruban--v" />
                  <Noeud />
                </div>
              </div>
            </div>

            <div className="cadeau-colonne-texte">
              {/* Typographie en classes de composant (globals.css), et non en
                  utilitaires : elle doit s'adapter à la HAUTEUR de l'écran, et
                  une scène épinglée ne pardonne pas une ligne de trop — ce qui
                  dépasse du panneau n'est jamais lu. */}
              <div className="cadeau-intro">
                <p className="cadeau-compteur uppercase">
                  {"// "}
                  {N} lots dans la boîte
                </p>
                <p className="cadeau-titre">Descends pour l&apos;ouvrir.</p>
                <p className="cadeau-fleche">↓</p>
              </div>

              <div className="cadeau-legendes">
                {LOTS.map((lot, k) => (
                  <div key={lot.slug} className="cadeau-legende" style={varsLot(k)}>
                    <p className="cadeau-compteur">
                      {String(k + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                    </p>
                    <p className="cadeau-chip">
                      <SpecChip className="border-white/15 bg-black/35 text-craie">
                        {lot.chip}
                      </SpecChip>
                    </p>
                    <p className="cadeau-titre">{lot.nom}</p>
                    <p className="cadeau-detail">{lot.detail}</p>
                  </div>
                ))}

                <div className="cadeau-points">
                  {LOTS.map((lot, k) => (
                    <span key={lot.slug} className="cadeau-point" style={varsLot(k)} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

/**
 * Relie un élément à SON lot. Le JS écrit `--d0…--d3` (position signée sur le
 * tapis) et `--a0…--a3` (sa valeur absolue) sur la racine ; chaque élément lit
 * les siennes sous un nom commun, `--d` et `--a`, et le CSS n'a plus qu'une
 * règle à écrire pour les quatre.
 *
 * `abs()` en CSS aurait évité `--a`, mais il n'est pas encore partout.
 */
function varsLot(k: number): CSSProperties {
  return { "--d": `var(--d${k})`, "--a": `var(--a${k})` } as CSSProperties;
}

function borne(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/**
 * Lissage « smoothstep » : départ et arrivée en douceur. C'est l'intention de
 * `--ease-reveal`, transposée à une valeur pilotée par le défilement.
 */
function etale(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Le nœud, vu de dessus : un pompon de boucles de ruban, comme sur la photo de
 * référence.
 *
 * Chaque boucle est dessinée en DEUX formes : le ruban, puis, plus petit et
 * plus sombre, l'intérieur de la boucle. C'est ce creux qui fait lire « ruban
 * replié » au lieu de « pétale » — sans lui, le nœud ressemblait à une fleur.
 * Deux couronnes (huit boucles larges dessous, six serrées dessus) donnent le
 * volume, et un liseré clair sur un bord de chaque boucle accroche la lumière.
 */
function Noeud() {
  const boucle = "M50 50C38 40 36 14 50 8C64 14 62 40 50 50Z";
  const creux = "M50 40C44 34 43 20 50 16C57 20 56 34 50 40Z";
  const lisere = "M50 50C38 40 36 14 50 8";

  const couronne = (
    angles: number[],
    echelle: number,
    ruban: string,
    prefixe: string,
  ) =>
    angles.map((angle) => (
      <g
        key={`${prefixe}${angle}`}
        transform={`rotate(${angle} 50 50) translate(${50 * (1 - echelle)} ${50 * (1 - echelle)}) scale(${echelle})`}
      >
        <path d={boucle} fill={ruban} stroke="#6E0900" strokeWidth="0.7" />
        <path d={creux} fill="#5E0700" opacity="0.55" />
        <path d={lisere} fill="none" stroke="#FF9B85" strokeWidth="1" opacity="0.55" />
      </g>
    ));

  return (
    <svg viewBox="0 0 100 100" className="cadeau-noeud" focusable="false">
      <defs>
        <linearGradient id="noeud-ext" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2250E" />
          <stop offset="100%" stopColor="#A10E00" />
        </linearGradient>
        <linearGradient id="noeud-int" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF5A40" />
          <stop offset="100%" stopColor="#D01200" />
        </linearGradient>
        <radialGradient id="noeud-coeur" cx="0.4" cy="0.35">
          <stop offset="0%" stopColor="#FF7A63" />
          <stop offset="100%" stopColor="#B20F00" />
        </radialGradient>
      </defs>
      {couronne([0, 45, 90, 135, 180, 225, 270, 315], 1, "url(#noeud-ext)", "e")}
      {couronne([22, 82, 142, 202, 262, 322], 0.74, "url(#noeud-int)", "i")}
      <circle cx="50" cy="50" r="8" fill="url(#noeud-coeur)" stroke="#7A0900" strokeWidth="0.8" />
      <path d="M44 48c3-3 9-3 12 0" fill="none" stroke="#FFB3A3" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}
