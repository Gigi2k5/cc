/**
 * Les tournois de la Game Night 4 — le bloc dans la fiche de l'édition, et la
 * page de règlement.
 *
 * Ce que ce script surveille en priorité : qu'on ne publie **que ce qui est
 * arrêté**. Le document de travail d'où vient ce règlement porte encore des
 * « à confirmer », des « valeur à confirmer » et des rôles à désigner. Rien de
 * tout cela ne doit atteindre une page publique — c'est exactement la règle
 * qui valait pour une édition sans date.
 *
 * Et qu'un joueur qui veut s'inscrire y arrive : le site est statique, le seul
 * chemin d'inscription est un lien WhatsApp au message déjà écrit. S'il casse,
 * les tournois n'ont plus de porte d'entrée.
 *
 * Lancé par tools/visual/run.sh — voir le README de ce dossier.
 */
import { connect, createReport } from "../lib/cdp.mjs";

const BASE = process.env.BASE ?? "http://localhost:3111";
const cdp = await connect({
  port: Number(process.env.CDP_PORT ?? 9222),
  out: process.env.OUT ?? ".",
});
const { check, finish } = createReport();
const { evaluate, sleep, screenshot: shot } = cdp;

/**
 * Attendu **recopié du brief**, jamais importé de `lib/` : un test qui lit la
 * même source que le code ne vérifie plus rien, il se contente d'être
 * d'accord avec lui-même.
 */
const ATTENDU = {
  heading: "Les tournois de la soirée",
  unSeul: "On ne s'inscrit qu'à un seul des deux.",
  dateLimite: "Inscriptions jusqu'au samedi 12 décembre.",
  reglement: "/tournois",
  tournois: [
    {
      slug: "uno",
      nom: "Tournoi de UNO",
      badge: "[ TOURNOI · UNO ]",
      specs: [
        ["[ PLACES ]", "12"],
        ["[ FORMAT ]", "3 tables de 4, puis finale à 3"],
        ["[ HORAIRE ]", "17h15 → 18h00"],
        ["[ LOT ]", "Bon d'achat à la crêperie"],
      ],
      inscription: "M'inscrire au UNO",
      message: "tournoi de UNO",
    },
    {
      slug: "echecs",
      nom: "Tournoi d'échecs",
      badge: "[ TOURNOI · ÉCHECS ]",
      specs: [
        ["[ PLACES ]", "8"],
        ["[ FORMAT ]", "Élimination directe, 4 échiquiers"],
        ["[ CADENCE ]", "10 minutes par joueur"],
        ["[ HORAIRE ]", "17h15 → 18h30"],
        ["[ LOT ]", "Au choix du gagnant"],
      ],
      inscription: "M'inscrire aux échecs",
      message: "tournoi d'échecs",
    },
  ],
  /** Le numéro qui reçoit les inscriptions. */
  whatsapp: "https://wa.me/2290169787127",
  crêperie: "https://www.instagram.com/la_krepe_rie_speciale/",
  /** Les quatre lots, dans l'ordre : le UNO d'abord, puis les trois choix. */
  lots: [
    { chip: "[ UNO · LE LOT ]", nom: "Bon pour des crêpes" },
    { chip: "[ ÉCHECS · AU CHOIX ]", nom: "Un maillot" },
    { chip: "[ ÉCHECS · AU CHOIX ]", nom: "Un forfait internet" },
    { chip: "[ ÉCHECS · AU CHOIX ]", nom: "La moitié d'un ticket" },
  ],
  /**
   * Ce qu'une page publique ne dit jamais. « à confirmer », « à valider »,
   * « choix à faire » viennent du document de travail ; « arbitre : » suivi
   * d'un nom désignerait quelqu'un qui ne l'est pas encore.
   */
  interdits:
    /à confirmer|à valider|choix à faire|à définir|TBD|lorem|placeholder/i,
  /** §11 du design system : rien qui évoque un solde ou un gain en argent. */
  interditsArgent: /crédit|misez|retrait|cash/i,
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ================================================= LE BLOC DANS LA FICHE */
await cdp.viewport({ width: 1440, height: 900 });
await cdp.goto(BASE);
await sleep(2500);
await evaluate(
  `document.getElementById("evenements").scrollIntoView({block:"start", behavior:"instant"});`,
);
await sleep(1500);

const bloc = await evaluate(`(() => {
  const clean = (n) => n ? n.textContent.replace(/\\s+/g, " ").trim() : null;
  const section = document.querySelector('section[aria-labelledby="tournois-heading"]');
  if (!section) return null;

  const cartes = [...section.querySelectorAll("ul > li")].map((li) => {
    const img = li.querySelector("img");
    const lien = li.querySelector("a");
    return {
      badge: clean(li.querySelector("p > span")),
      nom: clean(li.querySelector("h3")),
      specs: [...li.querySelectorAll("dl > div")].map((row) => [
        clean(row.querySelector("dt")), clean(row.querySelector("dd")),
      ]),
      img: img ? {
        alt: img.getAttribute("alt"),
        src: img.getAttribute("src"),
        loading: img.getAttribute("loading"),
      } : null,
      cta: lien ? {
        label: clean(lien),
        href: lien.getAttribute("href"),
        target: lien.getAttribute("target"),
        rel: lien.getAttribute("rel"),
        hauteur: Math.round(lien.getBoundingClientRect().height),
      } : null,
    };
  });

  const versReglement = [...section.querySelectorAll("a")]
    .find((a) => (a.getAttribute("href") ?? "").startsWith("/tournois"));

  return {
    heading: clean(section.querySelector("h4")),
    /* Le titre du bloc nomme la section pour un lecteur d'écran : sans ce
       lien, les deux cartes flottent sans contexte dans la fiche. */
    nommeeParSonTitre:
      section.getAttribute("aria-labelledby") ===
      section.querySelector("h4")?.getAttribute("id"),
    texte: clean(section),
    cartes,
    reglement: versReglement ? {
      href: versReglement.getAttribute("href"),
      label: clean(versReglement),
      hauteur: Math.round(versReglement.getBoundingClientRect().height),
    } : null,
    /* Le bloc appartient au panneau de l'édition, pas à la page : il doit
       vivre à l'intérieur de la fiche, sous la grille. */
    dansLaFiche: !!section.closest("#evenements li > div"),
  };
})()`);

check("le bloc des tournois est dans la fiche de l'édition", !!bloc && bloc.dansLaFiche);
check("titre du bloc exact", bloc?.heading === ATTENDU.heading, bloc?.heading);
check(
  "le bloc est nommé par son propre titre (lecteur d'écran)",
  bloc?.nommeeParSonTitre === true,
);
check(
  "la contrainte « un seul des deux » est écrite, pas sous-entendue",
  (bloc?.texte ?? "").includes(ATTENDU.unSeul),
  ATTENDU.unSeul,
);
check(
  "la date limite d'inscription est affichée",
  (bloc?.texte ?? "").includes(ATTENDU.dateLimite),
  ATTENDU.dateLimite,
);
check(
  "deux cartes, une par tournoi",
  bloc?.cartes.length === 2,
  `${bloc?.cartes.length ?? 0} carte(s)`,
);

for (const [index, attendu] of ATTENDU.tournois.entries()) {
  const carte = bloc?.cartes[index];
  check(`${attendu.slug} : badge exact`, carte?.badge === attendu.badge, carte?.badge);
  check(`${attendu.slug} : nom exact`, carte?.nom === attendu.nom, carte?.nom);
  check(
    `${attendu.slug} : les faits qui décident d'une inscription`,
    same(carte?.specs, attendu.specs),
    carte?.specs.map((s) => s.join(" ")).join(" · "),
  );
  check(
    `${attendu.slug} : image avec un alt qui décrit la scène, servie par l'optimiseur`,
    carte?.img &&
      (carte.img.alt ?? "").length > 30 &&
      carte.img.src.startsWith("/_next/image") &&
      carte.img.loading === "lazy",
    carte?.img ? `${carte.img.alt?.slice(0, 44)}… · ${carte.img.loading}` : "image absente",
  );
  /* Le seul chemin d'inscription. Le message pré-rempli n'est pas un confort :
     sans lui, l'organisateur reçoit « salut » et doit demander lequel des deux
     tournois — douze fois. */
  check(
    `${attendu.slug} : inscription WhatsApp, message déjà écrit, onglet sûr`,
    carte?.cta?.label === attendu.inscription &&
      (carte?.cta?.href ?? "").startsWith(`${ATTENDU.whatsapp}?text=`) &&
      decodeURIComponent(carte?.cta?.href ?? "").includes(attendu.message) &&
      carte?.cta?.target === "_blank" &&
      carte?.cta?.rel === "noopener noreferrer",
    carte?.cta ? decodeURIComponent(carte.cta.href).slice(0, 72) : "CTA absent",
  );
  check(
    `${attendu.slug} : cible tactile ≥ 44px`,
    (carte?.cta?.hauteur ?? 0) >= 44,
    `${carte?.cta?.hauteur}px`,
  );
}

check(
  "le bloc renvoie au règlement complet",
  bloc?.reglement?.href === ATTENDU.reglement,
  bloc?.reglement ? `${bloc.reglement.label} → ${bloc.reglement.href}` : "lien absent",
);
/* Lien autonome, donc vraie cible : il n'est pas souligné au fil d'un
   paragraphe, il est seul sur sa rangée. */
check(
  "le lien vers le règlement est une cible tactile ≥ 44px",
  (bloc?.reglement?.hauteur ?? 0) >= 44,
  `${bloc?.reglement?.hauteur}px`,
);
check(
  "rien d'« à confirmer » n'a fui du document de travail vers la fiche",
  !ATTENDU.interdits.test(bloc?.texte ?? ""),
  (bloc?.texte ?? "").match(ATTENDU.interdits)?.[0] ?? "aucune",
);

/* La capture vise le bloc lui-même : cadrée sur le haut de la section
   « Événements », elle ne montrait que l'anneau de l'en-tête. */
await evaluate(
  `document.querySelector('section[aria-labelledby="tournois-heading"]').scrollIntoView({block:"start", behavior:"instant"}); scrollBy(0, -100);`,
);
await sleep(1200);
await shot("tournois-fiche");

/* ========================================================= LA PAGE DÉDIÉE */
await cdp.goto(`${BASE}/tournois`);
await sleep(2200);

const page = await evaluate(`(() => {
  const clean = (n) => n ? n.textContent.replace(/\\s+/g, " ").trim() : null;
  const main = document.querySelector("main");

  return {
    statut: document.title,
    h1: clean(document.querySelector("h1")),
    /* Un seul h1, et les sections en h2 : la page se parcourt au clavier et
       au lecteur d'écran par ses titres, pas par le défilement. */
    nbH1: document.querySelectorAll("h1").length,
    h2: [...document.querySelectorAll("h2")].map(clean),
    /* Les trois ancres que l'arbitre vise depuis un lien partagé. */
    ancres: ["uno", "echecs"].map((id) => !!document.getElementById(id)),
    texte: clean(main),
    retour: (() => {
      const a = [...main.querySelectorAll("a")]
        .find((x) => (x.getAttribute("href") ?? "").startsWith("/#evenements"));
      return a ? { href: a.getAttribute("href"), label: clean(a) } : null;
    })(),
    inscriptions: [...main.querySelectorAll("a")]
      .filter((a) => (a.getAttribute("href") ?? "").includes("wa.me"))
      .map((a) => ({ href: a.getAttribute("href"), label: clean(a) })),
    crêperie: [...main.querySelectorAll("a")]
      .filter((a) => (a.getAttribute("href") ?? "").includes("instagram.com"))
      .map((a) => ({
        href: a.getAttribute("href"),
        target: a.getAttribute("target"),
        rel: a.getAttribute("rel"),
      })),
    /* La nav du layout est partagée avec l'accueil : hors de l'accueil, une
       ancre nue ne mène nulle part. */
    navAncresMortes: [...document.querySelectorAll("header a")]
      .map((a) => a.getAttribute("href") ?? "")
      .filter((h) => h.length > 1 && h.startsWith("#")),
    piedAncresMortes: [...document.querySelectorAll("footer a")]
      .map((a) => a.getAttribute("href") ?? "")
      .filter((h) => h.length > 1 && h.startsWith("#")),
    description: document
      .querySelector('meta[name="description"]')?.getAttribute("content"),
    canonique: document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`);

check("la page /tournois répond et porte un h1 unique", page.nbH1 === 1, page.h1);
check(
  "les deux tournois ont leur section, et les lots la leur",
  page.h2.length >= 4,
  page.h2.join(" · "),
);
check(
  "chaque tournoi a une ancre stable, partageable",
  page.ancres.every(Boolean),
  `uno:${page.ancres[0]} echecs:${page.ancres[1]}`,
);
check(
  "un retour vers l'événement, pour qui arrive par un lien WhatsApp",
  page.retour?.href === "/#evenements",
  page.retour ? `${page.retour.label} → ${page.retour.href}` : "absent",
);
check(
  "les deux inscriptions sont rappelées sur la page",
  page.inscriptions.length === 2 &&
    page.inscriptions.every((a) => a.href.includes("?text=")),
  page.inscriptions.map((a) => a.label).join(" · ") || "aucune",
);
check(
  "le partenaire du lot est nommé et vérifiable, en onglet sûr",
  page.crêperie.length === 1 &&
    page.crêperie[0].href === ATTENDU.crêperie &&
    page.crêperie[0].target === "_blank" &&
    page.crêperie[0].rel === "noopener noreferrer",
  page.crêperie[0]?.href ?? "absent",
);

/* La règle décisive du règlement UNO, celle qui déclenche les disputes : si
   elle disparaît de la page, l'arbitre n'a plus rien à opposer le jour J. */
check(
  "le cumul des +2 et des +4 est expliqué, inversion comprise",
  page.texte.includes("Un +2 se cumule avec un +2") &&
    page.texte.includes("On ne mélange jamais les +2 et les +4") &&
    page.texte.includes("Une carte inversion ne renvoie pas un +2 ni un +4"),
  "les trois règles de cumul",
);
check(
  "la cadence des échecs est celle des 4 échiquiers",
  page.texte.includes("Chaque joueur dispose de 10 minutes") &&
    !page.texte.includes("5 minutes par joueur"),
  "10 minutes",
);
check(
  "rien d'« à confirmer » n'a fui du document de travail vers la page",
  !ATTENDU.interdits.test(page.texte),
  page.texte.match(ATTENDU.interdits)?.[0] ?? "aucune",
);
check(
  "aucune mention de crédits, mise ou gain en argent (§11)",
  !ATTENDU.interditsArgent.test(page.texte),
  page.texte.match(ATTENDU.interditsArgent)?.[0] ?? "aucune",
);
check(
  "aucun nom d'arbitre publié : personne n'est désigné avant de l'être",
  !/arbitre\s*:\s*[A-ZÉÈ]/.test(page.texte),
  "aucun",
);
check(
  "la nav ne garde aucune ancre morte hors de l'accueil",
  page.navAncresMortes.length === 0,
  page.navAncresMortes.join(" ") || "aucune",
);
check(
  "le pied de page non plus",
  page.piedAncresMortes.length === 0,
  page.piedAncresMortes.join(" ") || "aucune",
);
check(
  "la page a sa propre description et son adresse canonique",
  (page.description ?? "").length > 80 &&
    (page.canonique ?? "").endsWith("/tournois"),
  `${page.description?.slice(0, 50)}… · ${page.canonique}`,
);
check("aucun débordement horizontal", page.overflow <= 0, `${page.overflow}px`);

/* =========================================== LA BOÎTE À CADEAUX DES LOTS */

/**
 * Amène la piste de la scène à une fraction donnée de sa course (0 : la scène
 * vient de s'épingler ; 1 : elle va se libérer), laisse le lissage rattraper,
 * puis relève l'état.
 */
async function lireScene(fraction) {
  const geo = await evaluate(`(() => {
    const p = document.querySelector(".cadeau-piste");
    const s = document.querySelector(".cadeau-scene");
    const r = p.getBoundingClientRect();
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"));
    return { top: r.top + scrollY, h: r.height, sh: s.offsetHeight, nav };
  })()`);
  const y = Math.round(geo.top - geo.nav + fraction * (geo.h - geo.sh));
  await evaluate(`scrollTo({ top: ${Math.max(0, y)}, behavior: "instant" })`);
  await sleep(1400);

  return evaluate(`(() => {
    const racine = document.querySelector(".cadeau");
    const cs = getComputedStyle(racine);
    const num = (n) => Number.parseFloat(cs.getPropertyValue(n));
    const scene = document.querySelector(".cadeau-scene");
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"));
    const legendes = [...document.querySelectorAll(".cadeau-legende")]
      .map((l) => Number(getComputedStyle(l).opacity));
    const clean = (n) => n ? n.textContent.replace(/\\s+/g, " ").trim() : null;
    return {
      anime: racine.getAttribute("data-anime"),
      pisteCachee: document.querySelector(".cadeau-piste").getAttribute("aria-hidden"),
      hauteurPiste: Math.round(document.querySelector(".cadeau-piste").getBoundingClientRect().height),
      hauteurScene: Math.round(scene.offsetHeight),
      /* Épinglée = collée sous la navigation pendant toute la course. */
      ecartEpingle: Math.round(scene.getBoundingClientRect().top - nav),
      pl: num("--pl"),
      intro: num("--intro"),
      d: [0, 1, 2, 3].map((k) => num("--d" + k)),
      legendeVisible: legendes.findIndex((o) => o > 0.9),
      imagesScene: [...document.querySelectorAll(".cadeau-lot img")].map((i) => i.getAttribute("alt")),
      srcScene: [...document.querySelectorAll(".cadeau-lot img")].map((i) => i.getAttribute("src")),
      legendes: [...document.querySelectorAll(".cadeau-legende")].map((l) => ({
        chip: clean(l.querySelector("span")),
        nom: clean(l.querySelectorAll("p")[2]),
      })),
      /* Le texte que lit un lecteur d'écran : tout ce qui n'est pas caché. */
      texteLisible: (() => {
        const main = document.querySelector("main").cloneNode(true);
        main.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        return clean(main);
      })(),
    };
  })()`);
}

const ferme = await lireScene(0);
/* 0,5 : le deuxième lot est arrêté au centre, au milieu de son palier. À 0,4
   le tapis est entre deux lots et deux légendes se croisent en fondu — ce
   n'est pas un défaut, juste un mauvais moment pour mesurer. */
const ouvert = await lireScene(0.5);
const fin = await lireScene(1);

check(
  "la scène des lots s'anime (JS actif, mouvement non réduit)",
  ferme.anime === "true",
  `data-anime=${ferme.anime}`,
);
check(
  "la mise en scène est un décor : lecteur d'écran, va lire la liste",
  ferme.pisteCachee === "true" && ferme.imagesScene.every((a) => a === ""),
  `aria-hidden=${ferme.pisteCachee} · ${ferme.imagesScene.length} images sans alt`,
);
check(
  "la scène reste épinglée sous la navigation pendant toute la course",
  [ferme, ouvert, fin].every((e) => Math.abs(e.ecartEpingle) <= 2),
  [ferme, ouvert, fin].map((e) => `${e.ecartEpingle}px`).join(" · "),
);
check(
  "au départ : boîte fermée, invitation à descendre",
  ferme.pl < 0.02 && ferme.intro > 0.98,
  `couvercle ${ferme.pl.toFixed(2)} · invitation ${ferme.intro.toFixed(2)}`,
);
check(
  "en cours : couvercle posé, un lot au centre et SA légende seule visible",
  ouvert.pl > 0.98 &&
    ouvert.legendeVisible >= 0 &&
    Math.abs(ouvert.d[ouvert.legendeVisible]) < 0.25,
  `couvercle ${ouvert.pl.toFixed(2)} · légende ${ouvert.legendeVisible + 1} · d=${ouvert.d.map((v) => v.toFixed(2)).join("/")}`,
);
/* Le tapis doit vraiment défiler : du premier lot au centre au départ, jusqu'au
   dernier au centre à la fin. S'il s'arrête en route, un lot n'est jamais
   montré. */
check(
  "le tapis présente les quatre lots, du premier au dernier",
  Math.abs(ferme.d[0]) < 0.02 && Math.abs(fin.d[3]) < 0.02 && fin.legendeVisible === 3,
  `départ d0=${ferme.d[0].toFixed(2)} · arrivée d3=${fin.d[3].toFixed(2)} · légende ${fin.legendeVisible + 1}`,
);
check(
  "les quatre lots passent dans la boîte, dans l'ordre",
  fin.legendes.length === 4 &&
    fin.legendes.every((l, i) => l.nom === ATTENDU.lots[i].nom),
  fin.legendes.map((l) => l.nom).join(" · "),
);
check(
  "chaque lot dit à quel tournoi il appartient",
  fin.legendes.every((l, i) => l.chip === ATTENDU.lots[i].chip),
  fin.legendes.map((l) => l.chip).join(" · "),
);
check(
  "les images de la scène passent par l'optimiseur",
  fin.srcScene.length === 4 && fin.srcScene.every((src) => (src ?? "").startsWith("/_next/image")),
  fin.srcScene[0]?.slice(0, 40) ?? "—",
);
/* La scène est un décor caché aux lecteurs d'écran, et la grille d'images qui
   la doublait a été retirée. Les quatre lots doivent donc rester écrits en
   toutes lettres dans le règlement — sinon, pour qui ne voit pas la scène, les
   lots n'existent plus. */
check(
  "hors de la scène, les quatre lots restent écrits en toutes lettres",
  ["La Krêperie Spéciale", "un maillot", "un forfait internet", "ticket Standard"]
    .every((mot) => fin.texteLisible.includes(mot)),
  "crêperie · maillot · forfait · ticket",
);

await lireScene(0.5);
await shot("tournois-lots");

/* Animations réduites : ni piste, ni épinglage. La scène devient une
   illustration fixe — boîte ouverte, premier lot dedans — et la liste porte
   l'information. */
await cdp.emulateReducedMotion(true);
await cdp.goto(`${BASE}/tournois`);
await sleep(2400);
const reduit = await evaluate(`(() => {
  const racine = document.querySelector(".cadeau");
  const cs = getComputedStyle(racine);
  const piste = document.querySelector(".cadeau-piste").getBoundingClientRect().height;
  const scene = document.querySelector(".cadeau-scene");
  return {
    anime: racine.getAttribute("data-anime"),
    pl: Number.parseFloat(cs.getPropertyValue("--pl")),
    sticky: getComputedStyle(scene).position,
    surplus: Math.round(piste - scene.offsetHeight),
  };
})()`);
check(
  "mouvement réduit : aucune scène animée, aucun épinglage",
  reduit.anime !== "true" && reduit.sticky !== "sticky" && reduit.surplus <= 2,
  `data-anime=${reduit.anime ?? "absent"} · position=${reduit.sticky} · piste +${reduit.surplus}px`,
);
check(
  "mouvement réduit : la boîte est montrée ouverte d'emblée",
  reduit.pl === 1,
  `couvercle ${reduit.pl}`,
);
await evaluate(`document.querySelector(".cadeau").scrollIntoView({ block: "center", behavior: "instant" })`);
await sleep(1200);
const legendesReduites = await evaluate(
  `[...document.querySelectorAll(".cadeau-legende")].map((l) => Number(getComputedStyle(l).opacity))`,
);
check(
  "mouvement réduit : le premier lot est montré dans la boîte, avec sa légende",
  legendesReduites[0] > 0.99 && legendesReduites.slice(1).every((o) => o < 0.01),
  legendesReduites.map((o) => o.toFixed(2)).join(" · "),
);
await shot("tournois-lots-reduit");
await cdp.emulateReducedMotion(false);
await cdp.goto(`${BASE}/tournois`);
await sleep(2000);

await shot("tournois-page");

await cdp.viewport({ width: 390, height: 844 });
await sleep(1000);
const overflowMobile = await evaluate(
  `document.documentElement.scrollWidth - document.documentElement.clientWidth`,
);
check("aucun débordement horizontal à 390px", overflowMobile <= 0, `${overflowMobile}px`);
await shot("tournois-page-mobile");

await cdp.goto(BASE);
await sleep(2200);
await evaluate(
  `document.querySelector('section[aria-labelledby="tournois-heading"]').scrollIntoView({block:"start", behavior:"instant"});`,
);
await sleep(1200);
await shot("tournois-fiche-mobile");

cdp.close();
process.exit(finish() > 0 ? 1 : 0);
