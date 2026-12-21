import { useState } from "react";
import { Link } from "react-router-dom";
import { categoryLabels, projects, type Category } from "../data/projects";
import { ProjectCard } from "../components/ProjectCard";
import { ContactForm } from "../components/ContactForm";
import { EMAIL, GITHUB, LINKEDIN } from "../components/Layout";
import { RaceWeekPlanner } from "../tools/RaceWeekPlanner";

type Filter = "all" | Category;
const filters: Filter[] = ["all", "health", "robotics", "ai", "tools"];

export const Home = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const featured = projects.find((p) => p.featured)!;
  const rest = projects.filter((p) => !p.featured);
  const shown = rest.filter((p) => filter === "all" || p.category === filter);
  const healthCount = projects.filter((p) => p.category === "health").length;

  return (
    <>
      <section className="flex flex-wrap items-end gap-12 pb-16 pt-20 md:pb-20 md:pt-24">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <span className="font-mono text-[13px] tracking-wide text-muted">LAB NOTEBOOK · {new Date().getFullYear()}</span>
          <h1 className="font-display text-[clamp(40px,5.4vw,72px)] font-semibold leading-[1.02] tracking-[-0.02em]">
            I build tools for the things I care about: robots, running, and recovery.
          </h1>
          <p className="max-w-[640px] text-[19px] leading-relaxed text-ink-2">
            Software engineer at ARA Robotics, MSc Computer Science student at Concordia, and McGill alumnus. This is my
            space to explore ideas, build things, and share what I learn.
          </p>
        </div>
        <div className="flex flex-[1_1_260px] flex-col gap-2.5 border-l border-line pl-6 font-mono text-[13px] text-ink-2">
          <span>{projects.length} projects · {healthCount} health</span>
          <span>Now building: race prep tools</span>
          <span>Training for: sub-90 half marathon</span>
        </div>
      </section>

      <section id="health" aria-labelledby="featured-title" className="flex flex-wrap border border-ink bg-surface">
        <div className="flex flex-[1_1_420px] flex-col gap-5 border-line p-8 md:border-r md:p-10">
          <div className="flex flex-wrap gap-2.5 font-mono text-[12px]">
            <span className="bg-ink px-2.5 py-1 text-paper">FEATURED</span>
            <span className="border border-line-strong px-2.5 py-1 text-ink-2">
              {categoryLabels[featured.category].toUpperCase()} · {featured.status.toUpperCase()}
            </span>
          </div>
          <h2 id="featured-title" className="font-display text-[40px] font-semibold leading-[1.08]">
            {featured.title}
          </h2>
          <p className="text-[17px] leading-relaxed text-ink-2">{featured.blurb}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/projects/${featured.slug}#tool`}
              className="inline-flex min-h-11 items-center bg-accent px-5 text-[15px] font-semibold text-white hover:bg-accent-ink"
            >
              Try the week planner
            </Link>
            <Link
              to={`/projects/${featured.slug}#notes`}
              className="inline-flex min-h-11 items-center border border-ink px-5 text-[15px] font-semibold text-ink hover:bg-paper"
            >
              Read the write-up
            </Link>
          </div>
        </div>
        <div className="flex-[1_1_420px] bg-surface-2 px-8 py-8 md:px-10">
          <RaceWeekPlanner compact />
        </div>
      </section>

      <section id="projects" className="flex flex-col gap-7 pb-6 pt-20 md:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <h2 className="font-display text-[36px] font-semibold">All projects</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects">
            {filters.map((f) => {
              const on = f === filter;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f)}
                  className={`min-h-11 border border-ink px-4 font-mono text-[13px] ${
                    on ? "bg-ink text-paper" : "bg-surface text-ink hover:bg-paper"
                  }`}
                >
                  {f === "all" ? "All" : categoryLabels[f]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
          {shown.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      </section>

      <section id="about" className="mt-16 flex flex-wrap gap-12 border-t border-line py-16 md:py-20">
        <h2 className="flex-[1_1_240px] font-display text-[32px] font-semibold">About</h2>
        <div className="flex flex-[3_1_520px] flex-col gap-4 text-[17px] leading-[1.65] text-ink-2">
          <p>
            Software engineer at ARA Robotics, MSc Computer Science student at Concordia, and McGill alumnus. I work on
            autonomous systems and research machine learning and robotic perception.
          </p>
          <p>
            Beyond engineering, I'm interested in endurance sports, nutrition, data analytics, and building practical tools
            for everyday life. This is my space to explore ideas, build things, and share what I learn.
          </p>
          <p className="font-mono text-[13px] text-muted">
            Python · C++ · ROS 2 · OpenCV · PyTorch · Docker · Linux · TypeScript · React
          </p>
        </div>
      </section>

      <section id="contact" className="flex flex-wrap gap-12 border-t border-ink py-16 md:py-20">
        <div className="flex flex-[1_1_320px] flex-col gap-4">
          <h2 className="font-display text-[32px] font-semibold">Say hello.</h2>
          <p className="text-[17px] leading-relaxed text-ink-2">
            Working on something in robotics, vision or training tools? I'm always happy to talk.
          </p>
          <div className="flex flex-col gap-2 font-mono text-[14px]">
            <a href={`mailto:${EMAIL}`} className="text-accent hover:text-accent-ink">{EMAIL}</a>
            <a href={LINKEDIN} className="text-accent hover:text-accent-ink">LinkedIn ↗</a>
            <a href={GITHUB} className="text-accent hover:text-accent-ink">GitHub ↗</a>
          </div>
        </div>
        <div className="flex-[1_1_420px]">
          <ContactForm />
        </div>
      </section>
    </>
  );
};
