/**
 * Passe responsive de /tournois — du 320 px au grand écran, paysage compris.
 *
 * Deux familles de mesures :
 *
 * 1. La sonde de mise en page partagée (lib/probe.mjs) : textes qui se
 *    chevauchent, textes qui sortent de leur boîte, cibles tactiles sous
 *    44 px. Lire son avertissement de méthode avant de toucher aux seuils.
 *
 * 2. La scène de la boîte à cadeaux, mesurée à trois moments de sa course.
 *    Une scène épinglée est la chose la plus fragile d'une page responsive :
 *    elle doit tenir dans UNE hauteur d'écran, quelle qu'elle soit. Si la
 *    légende déborde du panneau sur un téléphone en paysage, personne ne la
 *    lira jamais — on ne peut pas faire défiler une scène épinglée pour voir
 *    ce qui dépasse.
 *
 * Lancé par tools/visual/run.sh — voir le README de ce dossier.
 */
import { connect, createReport } from "../lib/cdp.mjs";
import { LAYOUT_PROBE } from "../lib/probe.mjs";

const BASE = process.env.BASE ?? "http://localhost:3111";
const cdp = await connect({
  port: Number(process.env.CDP_PORT ?? 9222),
  out: process.env.OUT ?? ".",
});
const { check, finish } = createReport();
const { evaluate, sleep, screenshot: shot } = cdp;

/* Hauteurs RÉELLES d'appareils : pour une scène épinglée, c'est la hauteur
   qui décide de tout. */
const VIEWPORTS = [
  { w: 320, h: 568, nom: "320 (iPhone SE 1)", mobile: true },
  { w: 360, h: 640, nom: "360 (Android courant)", mobile: true },
  { w: 390, h: 844, nom: "390 (iPhone 14)", mobile: true },
  { w: 414, h: 896, nom: "414 (iPhone 11 Pro Max)", mobile: true },
  { w: 844, h: 390, nom: "844×390 (téléphone en paysage)", mobile: true },
  { w: 768, h: 1024, nom: "768 (tablette)", mobile: true },
  { w: 1024, h: 768, nom: "1024×768 (petit portable)", mobile: false },
  { w: 1440, h: 900, nom: "1440 (desktop)", mobile: false },
];

/** Fait défiler toute la page pour déclencher les révélations. */
async function derouler() {
  const hauteur = await evaluate(`document.documentElement.scrollHeight`);
  for (let y = 0; y < hauteur; y += 500) {
    await evaluate(`window.scrollTo({ top: ${y}, behavior: "instant" })`);
    await sleep(60);
  }
}

/** Amène la scène à une fraction de sa course, puis mesure sa géométrie. */
async function mesurerScene(fraction) {
  await evaluate(`(() => {
    const p = document.querySelector(".cadeau-piste");
    const s = document.querySelector(".cadeau-scene");
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"));
    const top = p.getBoundingClientRect().top + scrollY;
    const y = top - nav + ${fraction} * (p.offsetHeight - s.offsetHeight);
    window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: "instant" });
  })()`);
  await sleep(1300);

  return evaluate(`(() => {
    const r = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
    };
    const inter = (a, b) => {
      if (!a || !b) return 0;
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      return w > 0 && h > 0 ? w * h : 0;
    };

    const panneau = r(document.querySelector(".cadeau-panneau"));
    const rebord = r(document.querySelector(".cadeau-rebord"));
    const cavite = r(document.querySelector(".cadeau-cavite"));
    const couvercle = r(document.querySelector(".cadeau-couvercle"));

    /* La légende visible — ou l'invitation, au départ. On mesure le TEXTE
       (via un Range), pas la boîte : c'est le texte qui doit être lisible. */
    const actifs = [
      document.querySelector(".cadeau-intro"),
      ...document.querySelectorAll(".cadeau-legende"),
    ].filter((n) => Number(getComputedStyle(n).opacity) > 0.9);
    const textes = actifs.map((n) => {
      const range = document.createRange();
      range.selectNodeContents(n);
      return r(range);
    });
    const texte = textes[0] ?? null;

    return {
      vw: innerWidth,
      vh: innerHeight,
      nav: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")),
      panneau, rebord, cavite, couvercle, texte,
      nbTextesActifs: actifs.length,
      /* Ce que le couvercle cache de la cavité, et de la légende. Le couvercle
         est un rectangle tourné : sa boîte englobante surestime, donc ces
         chiffres sont des majorants — s'ils passent, la réalité passe. */
      caviteCachee: cavite ? inter(couvercle, cavite) / (cavite.w * cavite.h) : 0,
      texteCouvert: texte ? inter(couvercle, texte) : 0,
      texteSurBoite: texte ? inter(rebord, texte) : 0,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  })()`);
}

for (const vp of VIEWPORTS) {
  await cdp.viewport({ width: vp.w, height: vp.h, mobile: vp.mobile });
  await cdp.goto(`${BASE}/tournois`);
  await sleep(2500);
  await derouler();
  await evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(900);

  /* ------------------------------------------------- Sonde de mise en page */
  const p = await evaluate(LAYOUT_PROBE);

  check(
    `${vp.nom} — aucun débordement horizontal du document`,
    p.docOverflow <= 0,
    `${p.docOverflow}px · ${p.counted} textes mesurés`,
  );
  check(
    `${vp.nom} — aucun texte peint par-dessus un autre`,
    p.overlaps.length === 0,
    p.overlaps.length === 0
      ? "0 paire"
      : p.overlaps
          .slice(0, 4)
          .map((o) => `[${o.a.where}] « ${o.a.text} » × « ${o.b.text} »`)
          .join(" · "),
  );
  check(
    `${vp.nom} — aucun texte hors du viewport`,
    p.outside.length === 0,
    p.outside.length === 0
      ? "0"
      : p.outside.slice(0, 4).map((o) => `[${o.where}] « ${o.text} » +${o.over}px`).join(" · "),
  );
  check(
    `${vp.nom} — aucun texte tronqué`,
    p.clipped.length === 0,
    p.clipped.length === 0
      ? "0"
      : p.clipped.slice(0, 4).map((t) => `[${t.where}] « ${t.text} » −${t.over}px`).join(" · "),
  );
  const plancher = vp.mobile ? 44 : 24;
  const petites = p.small.filter((t) => !t.exempt && Math.min(t.w, t.h) < plancher);
  check(
    `${vp.nom} — cibles ≥ ${plancher}px`,
    petites.length === 0,
    petites.length === 0
      ? `${p.small.filter((t) => t.exempt).length} lien(s) en ligne exempté(s)`
      : petites.map((t) => `[${t.where}] ${t.tag} « ${t.text} » ${t.w}×${t.h}`).join(" · "),
  );

  /* ---------------------------------------------------- La boîte à cadeaux */
  /* 0 : boîte fermée. 0,5 : le deuxième lot est arrêté au centre (au milieu
     de son palier, pas pendant une transition, où deux légendes se croisent
     en fondu). 1 : le dernier lot, avec la légende la plus longue. */
  const etapes = [];
  for (const f of [0, 0.5, 1]) etapes.push({ f, ...(await mesurerScene(f)) });

  const tolerance = 1;
  check(
    `${vp.nom} — le panneau tient dans l'écran, sous la navigation`,
    etapes.every(
      (e) => e.panneau.t >= e.nav - tolerance && e.panneau.b <= e.vh + tolerance,
    ),
    etapes.map((e) => `${Math.round(e.panneau.t)}→${Math.round(e.panneau.b)}/${e.vh}`).join(" · "),
  );
  check(
    `${vp.nom} — la boîte tient entière dans le panneau`,
    etapes.every(
      (e) =>
        e.rebord.l >= e.panneau.l - tolerance &&
        e.rebord.r <= e.panneau.r + tolerance &&
        e.rebord.t >= e.panneau.t - tolerance &&
        e.rebord.b <= e.panneau.b + tolerance,
    ),
    etapes.map((e) => `${Math.round(e.rebord.w)}px`).join(" · "),
  );
  /* Le texte d'une scène épinglée ne se rattrape pas en faisant défiler : ce
     qui sort du panneau n'est jamais lu. */
  check(
    `${vp.nom} — la légende tient entière dans le panneau`,
    etapes.every(
      (e) =>
        e.texte &&
        e.texte.t >= e.panneau.t - tolerance &&
        e.texte.b <= e.panneau.b + tolerance &&
        e.texte.l >= e.panneau.l - tolerance &&
        e.texte.r <= e.panneau.r + tolerance,
    ),
    etapes
      .map((e) => (e.texte ? `${Math.round(e.texte.b)}/${Math.round(e.panneau.b)}` : "aucun texte"))
      .join(" · "),
  );
  check(
    `${vp.nom} — un seul texte à la fois : invitation, puis une légende`,
    etapes.every((e) => e.nbTextesActifs === 1),
    etapes.map((e) => e.nbTextesActifs).join(" · "),
  );
  check(
    `${vp.nom} — la légende ne se pose jamais sur la boîte`,
    etapes.every((e) => e.texteSurBoite === 0),
    etapes.map((e) => Math.round(e.texteSurBoite)).join(" · "),
  );
  const ouvert = etapes.filter((e) => e.f > 0);
  check(
    `${vp.nom} — couvercle posé : il ne couvre ni la légende, ni plus d'un quart de la cavité`,
    ouvert.every((e) => e.texteCouvert === 0 && e.caviteCachee <= 0.25),
    ouvert
      .map((e) => `légende ${Math.round(e.texteCouvert)}px² · cavité ${(e.caviteCachee * 100).toFixed(0)}%`)
      .join(" · "),
  );
  check(
    `${vp.nom} — aucun débordement horizontal pendant la scène`,
    etapes.every((e) => e.overflow <= 0),
    etapes.map((e) => `${e.overflow}px`).join(" · "),
  );

  await mesurerScene(0.5);
  await shot(`resp-tournois-${vp.w}x${vp.h}`);
}

cdp.close();
process.exit(finish() > 0 ? 1 : 0);
