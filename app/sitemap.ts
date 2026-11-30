import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * Le site tient en une page — les sections sont des ancres — plus le règlement
 * des tournois, qui est une vraie page : elle a ses propres lecteurs (les
 * joueurs, et l'arbitre le jour J) et son adresse se partage seule dans un
 * groupe WhatsApp.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/tournois`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
