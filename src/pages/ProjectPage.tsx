import { Link, useParams } from "react-router-dom";
import { useEffect } from "react";
import { categoryLabels, getProject, projects } from "../data/projects";
import { StatusTag } from "../components/ProjectCard";
import { RaceWeekPlanner } from "../tools/RaceWeekPlanner";
import { MealPicker } from "../tools/MealPicker";
import { RunLiftPlanner } from "../tools/RunLiftPlanner";
import { TrainingDashboard } from "../tools/TrainingDashboard";
import { NotFound } from "./NotFound";

const tools = {
  "race-week": RaceWeekPlanner,
  meals: MealPicker,
  "run-lift": RunLiftPlanner,
  dashboard: TrainingDashboard,
};

export const ProjectPage = () => {
  const { slug = "" } = useParams();
  const project = getProject(slug);

  useEffect(() => {
    document.title = project ? `${project.title} · Majd Khalife` : "Not found · Majd Khalife";
    return () => {
      document.title = "Majd Khalife · Lab";
    };
  }, [project]);

  if (!project) return <NotFound />;

  const Tool = project.tool ? tools[project.tool] : null;
  const idx = projects.indexOf(project);
  const next = projects[(idx + 1) % projects.length];

  return (
    <article className="pb-16">
      <div className="pt-10">
        <Link to="/#projects" className="font-mono text-[13px] text-accent hover:text-accent-ink">
          ← All projects
        </Link>
      </div>

      <header className="flex flex-col gap-5 border-b border-line pb-10 pt-10">
        <div className="flex flex-wrap items-center gap-4 font-mono text-[12px] uppercase text-muted">
          <span>{categoryLabels[project.category]}</span>
          <StatusTag status={project.status} />
        </div>
        <h1 className="max-w-[900px] font-display text-[clamp(36px,4.6vw,60px)] font-semibold leading-[1.05] tracking-[-0.015em]">
          {project.title}
        </h1>
        <p className="max-w-[720px] text-[19px] leading-relaxed text-ink-2">{project.blurb}</p>
        <ul className="flex flex-wrap gap-2" aria-label="Stack">
          {project.stack.map((s) => (
            <li key={s} className="border border-line-strong px-2.5 py-1 font-mono text-[12px] text-ink-2">
              {s}
            </li>
          ))}
        </ul>
        {project.links && (
          <div className="flex flex-wrap gap-5 font-mono text-[14px]">
            {project.links.map((l) => (
              <a key={l.href} href={l.href} className="text-accent hover:text-accent-ink">
                {l.label} ↗
              </a>
            ))}
          </div>
        )}
      </header>

      {Tool && (
        <section id="tool" aria-label="Interactive tool" className="mt-10 border border-ink bg-surface p-6 md:p-10">
          <Tool />
        </section>
      )}

      <div id="notes" className="flex flex-col gap-12 pt-14">
        {project.sections.map((s) => (
          <section key={s.heading} className="flex flex-wrap gap-x-12 gap-y-4">
            <h2 className="flex-[1_1_240px] font-display text-[24px] font-semibold leading-tight">{s.heading}</h2>
            <div className="flex max-w-[720px] flex-[3_1_520px] flex-col gap-4 text-[17px] leading-[1.7] text-ink-2">
              {s.body?.map((p) => <p key={p}>{p}</p>)}
              {s.bullets && (
                <ul className="flex flex-col gap-2.5">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex gap-3">
                      <span aria-hidden="true" className="font-mono text-muted">—</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <nav aria-label="Next project" className="mt-20 border-t border-ink pt-8">
        <Link to={`/projects/${next.slug}`} className="group flex flex-col gap-1">
          <span className="font-mono text-[12px] uppercase text-muted">Next project</span>
          <span className="font-display text-[28px] font-semibold text-ink group-hover:text-accent">{next.title} →</span>
        </Link>
      </nav>
    </article>
  );
};
