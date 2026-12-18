import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { Separator } from "@/components/separator";
import { ProfileAvatar } from "@/components/profile-avatar";
import { FlipSentences } from "@/components/flip-sentences";
import { IntroItem, IntroItemIcon, IntroItemContent, IntroItemLink } from "@/components/overview/intro-item";
import { LocalTimeItem } from "@/components/overview/local-time-item";
import {
  BriefcaseBusinessIcon, LightbulbIcon, MapPinIcon,
  MailIcon, PhoneIcon, MarsIcon, ArrowRightIcon,
  FlaskConicalIcon,
} from "lucide-react";
import { Icons } from "@/components/icons";
import { SimpleTooltip } from "@/components/ui/tooltip";
// import { AsciiRain } from "@/components/ascii-rain";
// import { ScrambleText } from "@/components/scramble-text";
import { GameCover } from "@/components/game-cover";
import { GitHubContributionGraph } from "@/components/github-contributions";
import { getGitHubContributions } from "@/data/github-contributions";
import { USER } from "@/data/user";
import { SOCIAL_LINKS } from "@/data/social-links";
import { EXPERIENCES } from "@/data/experiences";
import { EDUCATION } from "@/data/education";
import { TRAINING } from "@/data/training";
import { ACHIEVEMENTS } from "@/data/achievements";
import { ExperienceItem } from "@/components/experience-item";
import { AchievementItem } from "@/components/achievement-item";
import { PROJECTS, KEY_PROJECTS } from "@/data/projects";
import { TechStackCarousel } from "@/components/tech-stack-carousel";
import { RESEARCH } from "@/data/research";
import { CollapsibleSection } from "@/components/collapsible-section";
import { ProjectCard } from "@/components/project-card";
import Link from "next/link";

const JOB_ICONS: Record<string, React.ReactNode> = {
  "Freelancer & Co-founder": <LightbulbIcon />,
  "Executive Officer (IT)": <BriefcaseBusinessIcon />,
  "Published Researcher": <FlaskConicalIcon />,
};

export default async function Home() {
  const contributions = await getGitHubContributions();
  return (
    <div className="mx-auto md:max-w-4xl">

      {/* ── Cover Banner ─────────────────────────────────────── */}
      <div
        className={[
          "relative overflow-hidden",
          "screen-line-before screen-line-after before:-top-px after:-bottom-px",
          "aspect-[2/1] sm:aspect-[3/1] border-x border-edge",
          "flex items-center justify-center select-none",
          "[--dot-fg:color-mix(in_oklab,oklch(0.141_0.005_285.823)_5%,transparent)]",
          "dark:[--dot-fg:color-mix(in_oklab,white_5%,transparent)]",
          "bg-[radial-gradient(var(--dot-fg)_1px,transparent_0)] bg-[size:10px_10px]",
        ].join(" ")}
      >
        {/* <AsciiRain className="absolute inset-0 w-full h-full pointer-events-none" /> */}
        {/* <div className="relative z-10 flex flex-col items-center gap-2">
          <span className="font-mono text-[11px] text-muted-foreground/40 tracking-widest uppercase">
            ~/june.dev $
          </span>
          <ScrambleText
            text="june.dev"
            className="font-mono text-3xl font-bold tracking-tight text-foreground/30"
          />
        </div> */}
        <GameCover className="absolute inset-0 w-full h-full" />
      </div>

      <div className="relative h-0 screen-line-after" />

      {/* ── Profile Header ───────────────────────────────────── */}
      <div className="screen-line-after flex border-x border-edge">
        {/* Avatar column */}
        <div className="shrink-0 border-r border-edge p-3">
          <ProfileAvatar />
        </div>

        {/* Name + title column */}
        <div className="flex flex-1 flex-col">
          {/* Diagonal pattern area */}
          <div
            className={[
              "flex grow items-end pb-1 pl-4",
              "[--pattern-fg:color-mix(in_oklab,var(--color-edge)_45%,transparent)]",
              "bg-[repeating-linear-gradient(315deg,var(--pattern-fg)_0,var(--pattern-fg)_1px,transparent_0,transparent_50%)]",
              "bg-[size:10px_10px]",
            ].join(" ")}
          >
            <span className="line-clamp-1 font-mono text-xs text-zinc-300 dark:text-zinc-800 select-none hidden sm:block">
              {"text-3xl "}
              <span className="inline dark:hidden">text-zinc-950</span>
              <span className="hidden dark:inline">text-zinc-50</span>
              {" font-semibold"}
            </span>
          </div>

          <div className="border-t border-edge">
            <h1 className="flex items-center gap-2 pl-4 text-3xl font-semibold">
              {USER.name}
              <span className="text-2xl" title="Bangladesh">🇧🇩</span>
            </h1>
            <div className="h-12 border-t border-edge py-1 pl-4 sm:h-auto">
              <FlipSentences sentences={USER.flipSentences} />
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* ── Overview ─────────────────────────────────────────── */}
      <Panel id="overview">
        <PanelContent className="space-y-2.5">

          {USER.jobs.map((job) => (
            <IntroItem key={job.title}>
              <IntroItemIcon>{JOB_ICONS[job.title] ?? <BriefcaseBusinessIcon />}</IntroItemIcon>
              <IntroItemContent>
                {job.title} @{" "}
                {job.website ? (
                  <IntroItemLink href={job.website} className="ml-0.5 font-medium">
                    {job.company}
                  </IntroItemLink>
                ) : (
                  <span className="ml-0.5 font-medium">{job.company}</span>
                )}
              </IntroItemContent>
            </IntroItem>
          ))}

          <div className="grid gap-x-12 gap-y-2.5 sm:grid-cols-2">

            {/* Location — left */}
            <IntroItem>
              <IntroItemIcon><MapPinIcon /></IntroItemIcon>
              <IntroItemContent>
                <IntroItemLink href={USER.locationMapUrl}>
                  {USER.location}
                </IntroItemLink>
              </IntroItemContent>
            </IntroItem>

            {/* Pronouns — right */}
            <IntroItem>
              <IntroItemIcon><MarsIcon /></IntroItemIcon>
              <IntroItemContent aria-label={`Pronouns: ${USER.pronouns}`}>{USER.pronouns}</IntroItemContent>
            </IntroItem>

            {/* Email — left */}
            <IntroItem>
              <IntroItemIcon><MailIcon /></IntroItemIcon>
              <IntroItemContent>
                <IntroItemLink href={`mailto:${USER.email}`}>
                  {USER.email}
                </IntroItemLink>
              </IntroItemContent>
            </IntroItem>

            {/* Local time — right */}
            <LocalTimeItem />

            {/* Phone — left */}
            <IntroItem>
              <IntroItemIcon><PhoneIcon /></IntroItemIcon>
              <IntroItemContent>
                <IntroItemLink href={`tel:${USER.phone}`}>
                  {USER.phoneDisplay}
                </IntroItemLink>
              </IntroItemContent>
            </IntroItem>

          </div>
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Social Links ─────────────────────────────────────── */}
      <Panel>
        <h2 className="sr-only">Social Links</h2>
        <ul className="flex flex-wrap items-center gap-2 p-4 select-none">
          {SOCIAL_LINKS.map(({ icon, label, sub, href, iconSize }) => {
            const IconComponent = Icons[icon as keyof typeof Icons];
            return (
              <li key={label}>
                <SimpleTooltip content={`${label} · ${sub}`}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="relative flex size-11 items-center justify-center rounded-xl bg-accent transition-transform hover:scale-110"
                  >
                    <IconComponent className={iconSize ?? "size-5"} />
                    <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/10 ring-inset dark:ring-white/10" />
                  </a>
                </SimpleTooltip>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Separator />

      {/* ── About ────────────────────────────────────────────── */}
      <Panel id="about">
        <PanelHeader>
          <PanelTitle>About</PanelTitle>
        </PanelHeader>
        <PanelContent>
          <CollapsibleSection>
          <ul className="space-y-2">
            {USER.about
              .split("\n")
              .filter((line) => line.startsWith("- "))
              .map((line, i) => {
                const content = line.slice(2);
                const parts = content.split(/(\*\*[^*]+\*\*)/g);
                return (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground leading-relaxed">
                    <span className="mt-1.5 size-1.5 rounded-full bg-muted-foreground/50 shrink-0" />
                    <span>
                      {parts.map((part, j) =>
                        part.startsWith("**") && part.endsWith("**") ? (
                          <strong key={j} className="text-foreground font-medium">{part.slice(2, -2)}</strong>
                        ) : (
                          part
                        )
                      )}
                    </span>
                  </li>
                );
              })}
          </ul>
          </CollapsibleSection>
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── GitHub Contributions ─────────────────────────────── */}
      <Panel id="github">
        <PanelHeader>
          <PanelTitle>GitHub</PanelTitle>
        </PanelHeader>
        <PanelContent>
          <GitHubContributionGraph contributions={contributions} />
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Tech Stack ───────────────────────────────────────── */}
      <Panel id="stack">
        <PanelHeader>
          <PanelTitle>Stack</PanelTitle>
        </PanelHeader>
        <PanelContent
          className={[
            "[--dot-fg:color-mix(in_oklab,oklch(0.141_0.005_285.823)_5%,transparent)]",
            "dark:[--dot-fg:color-mix(in_oklab,white_5%,transparent)]",
            "bg-[radial-gradient(var(--dot-fg)_1px,transparent_0)] bg-[size:10px_10px]",
          ].join(" ")}
        >
          <TechStackCarousel />
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Projects ─────────────────────────────────────────── */}
      <Panel id="projects">
        <PanelHeader>
          <PanelTitle>
            Projects
            <sup className="ml-1 font-mono text-sm text-muted-foreground select-none">
              ({PROJECTS.length})
            </sup>
          </PanelTitle>
        </PanelHeader>

        <div className="relative pt-4">
          <div className="absolute inset-0 -z-10 grid-cols-2 max-sm:hidden sm:grid">
            <div className="border-r border-edge" />
            <div />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {KEY_PROJECTS.map((project, index) => (
              <ProjectCard key={project.name} project={project} priority={index <= 3} />
            ))}
          </div>
        </div>

        <div className="screen-line-before flex justify-center py-3">
          <Link
            href="/projects"
            className="flex items-center gap-1.5 rounded-full border border-edge bg-accent px-4 py-1.5 font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            All Projects
            <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
      </Panel>

      <Separator />

      {/* ── Ongoing Research ─────────────────────────────────── */}
      <Panel id="research">
        <PanelHeader>
          <PanelTitle>Ongoing Research</PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          {RESEARCH.map((item) => (
            <AchievementItem
              key={item.id}
              achievement={item}
              icon={<FlaskConicalIcon className="size-3.5" />}
            />
          ))}
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Experience ───────────────────────────────────────── */}
      <Panel id="experience">
        <PanelHeader>
          <PanelTitle>Experience</PanelTitle>
        </PanelHeader>
        <PanelContent className="px-4 py-0">
          {EXPERIENCES.map((experience) => (
            <ExperienceItem key={experience.id} experience={experience} />
          ))}
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Education ────────────────────────────────────────── */}
      <Panel id="education">
        <PanelHeader>
          <PanelTitle>Education</PanelTitle>
        </PanelHeader>
        <PanelContent className="px-4 py-0">
          {EDUCATION.map((entry) => (
            <ExperienceItem key={entry.id} experience={entry} />
          ))}
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Training ─────────────────────────────────────────── */}
      <Panel id="training">
        <PanelHeader>
          <PanelTitle>Training</PanelTitle>
        </PanelHeader>
        <PanelContent className="px-4 py-0">
          {TRAINING.map((entry) => (
            <ExperienceItem key={entry.id} experience={entry} />
          ))}
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Achievements ─────────────────────────────────────── */}
      <Panel id="achievements">
        <PanelHeader>
          <PanelTitle>Achievements</PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          {ACHIEVEMENTS.map((achievement) => (
            <AchievementItem key={achievement.id} achievement={achievement} />
          ))}
        </PanelContent>
      </Panel>

      <Separator />

      {/* ── Contact ──────────────────────────────────────────── */}
      <Panel id="contact">
        <PanelHeader>
          <PanelTitle>Contact</PanelTitle>
        </PanelHeader>
        <PanelContent>
          <p className="font-mono text-sm text-muted-foreground">
            Open to freelance work, collaborations, and full-time opportunities.
            Reach out at{" "}
            <a
              href={`mailto:${USER.email}`}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {USER.email}
            </a>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`mailto:${USER.email}`}
              className="inline-flex items-center gap-2 rounded-md border border-edge px-3 py-1.5 font-mono text-sm text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              Email
            </a>
            <a
              href={USER.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-edge px-3 py-1.5 font-mono text-sm text-muted-foreground transition-colors hover:border-[#25D366]/60 hover:text-[#25D366]"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden>
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
              WhatsApp
              <span className="text-xs opacity-60">{USER.phoneDisplay}</span>
            </a>
          </div>
        </PanelContent>
      </Panel>

      <Separator />

    </div>
  );
}
