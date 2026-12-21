import { Link } from "react-router-dom";
import { categoryLabels, type Project, type Status } from "../data/projects";

const statusColor: Record<Status, string> = {
  Live: "text-ok",
  Built: "text-ok",
  "In progress": "text-accent",
  Planned: "text-warn",
  "Case study": "text-muted",
};

export function StatusTag({ status }: { status: Status }) {
  return (
    <span className={`font-mono text-[12px] ${statusColor[status]}`}>
      <span aria-hidden="true">● </span>
      {status}
    </span>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      to={`/projects/${project.slug}`}
      className="group flex min-h-[220px] flex-col gap-3 border border-line bg-surface p-6 text-ink transition-colors hover:border-ink"
    >
      <div className="flex items-center justify-between gap-3 font-mono text-[12px] uppercase text-muted">
        <span>{categoryLabels[project.category]}</span>
        <StatusTag status={project.status} />
      </div>
      <h3 className="font-display text-[22px] font-semibold leading-tight group-hover:text-accent">
        {project.title}
      </h3>
      <p className="flex-1 text-[15px] leading-relaxed text-ink-2">{project.blurb}</p>
      <span className="font-mono text-[12px] text-muted">{project.stack.slice(0, 3).join(" · ")}</span>
    </Link>
  );
}
