import { PROJECTS } from "@/data/projects";

/** Hand-picked, clearly distinct hues; consecutive entries are far apart on the wheel. */
const BANNER_HUES = [265, 24, 180, 330, 140, 210, 48, 300, 0, 96, 235, 160];

const HUE_BY_SLUG = new Map(
  PROJECTS.filter((p) => !p.images?.length).map((p, i) => [p.slug, BANNER_HUES[i % BANNER_HUES.length]])
);

/** Banner hue for a project without screenshots, stable across the list and detail pages. */
export function getProjectHue(slug: string): number | undefined {
  return HUE_BY_SLUG.get(slug);
}
