"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, ChevronDownIcon, EyeIcon } from "lucide-react";
import { ProjectImageCarousel } from "@/components/project-image-carousel";
import { getProjectHue } from "@/lib/project-hue";
import type { Project } from "@/data/projects";

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function ProjectCard({
  project,
  priority,
}: {
  project: Project;
  priority?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const externalUrl = project.comingSoon
    ? undefined
    : project.href ?? project.appStore ?? project.playStore;
  const externalLabel = project.href ? "Visit site" : "Get the app";

  return (
    <div className="group/card flex flex-col gap-2 p-2 max-sm:screen-line-before max-sm:screen-line-after sm:nth-[2n+1]:screen-line-before sm:nth-[2n+1]:screen-line-after">

      {/* Carousel — links to detail page; hover reveals quick actions */}
      <div className="group/media relative">
        <Link href={`/projects/${project.slug}`} className="block" tabIndex={-1} aria-hidden>
          <ProjectImageCarousel
            images={project.images}
            name={project.name}
            hue={getProjectHue(project.slug)}
            desc={project.desc}
            tags={project.tags}
            href={project.href}
            priority={priority}
            variant="card"
          />
        </Link>

        {/* Hover overlay — backdrop ignores pointer so carousel autoplay + click-through still work */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-black/0 opacity-0 transition-all duration-200 group-hover/media:bg-black/35 group-hover/media:opacity-100 group-focus-within/media:bg-black/35 group-focus-within/media:opacity-100 max-sm:items-end max-sm:justify-end max-sm:bg-transparent max-sm:p-2 max-sm:opacity-100">
          <Link
            href={`/projects/${project.slug}`}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-medium text-zinc-900 shadow-md backdrop-blur-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white max-sm:px-2.5 max-sm:py-1 max-sm:text-xs"
          >
            <EyeIcon className="size-4 max-sm:size-3.5" />
            View details
          </Link>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-zinc-900/90 px-3.5 py-1.5 text-sm font-medium text-white shadow-md ring-1 ring-white/20 backdrop-blur-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white max-sm:px-2.5 max-sm:py-1 max-sm:text-xs"
            >
              {externalLabel}
              <ArrowUpRightIcon className="size-4 max-sm:size-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Title + date row */}
      <div
        onClick={() => setExpanded((v) => !v)}
        className="flex items-start justify-between gap-2 px-2 cursor-pointer py-1 -my-1"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <Link
            href={`/projects/${project.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="w-fit"
          >
            <h3 className="text-lg leading-snug font-medium text-balance underline-offset-4 hover:underline">
              {project.name}
              {project.featured && (
                <span className="ml-2 inline-block size-2 -translate-y-px rounded-full bg-blue-500">
                  <span className="sr-only">Featured</span>
                </span>
              )}
            </h3>
          </Link>
          {(project.date || project.ongoing) && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              {project.date && formatDate(project.date)}
              {project.ongoing && (
                <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-edge px-1.5 py-px font-mono text-xs">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  In Progress
                </span>
              )}
            </p>
          )}
          {project.tags && project.tags.length > 0 && (
            <ul aria-label="Technologies used" className="mt-1 flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-md border border-edge bg-accent px-2 py-0.5 font-mono text-xs text-muted-foreground"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>

        <ChevronDownIcon
          className={`mt-1.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </div>

      {/* Expandable: description */}
      <div
        className={`overflow-hidden transition-all duration-250 ease-out ${
          expanded ? "max-h-48 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="flex flex-col gap-2 px-2 pb-2">
          {project.desc && (
            <p className="text-sm text-muted-foreground leading-relaxed">{project.desc}</p>
          )}
        </div>
      </div>

    </div>
  );
}
