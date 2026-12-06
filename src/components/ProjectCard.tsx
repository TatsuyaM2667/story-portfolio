import type { Project } from "../data/projects";
import s from "./ProjectCard.module.css";

const STATUS: Record<Project["status"], string> = {
  released: "RELEASED",
  wip: "IN PROGRESS",
  planned: "PLANNED",
};

/** 漫画の注釈ボックス風の作品カード。repo が null ならリンクにしない */
export function ProjectCard({
  project,
  big = false,
}: {
  project: Project;
  big?: boolean;
}) {
  const { title, summary, tags, repo, status } = project;
  return (
    <article className={`${s.card} ${big ? s.big : ""}`}>
      <span className={`${s.stamp} ${s[status]}`}>{STATUS[status]}</span>
      <h3 className={s.title}>{title}</h3>
      <p className={s.summary}>{summary}</p>
      <ul className={s.tags} aria-label="Stack">
        {tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {repo ? (
        <a
          className={s.btn}
          href={repo}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open the ${title} repository on GitHub (new tab)`}
        >
          GITHUB →
        </a>
      ) : (
        <span className={`${s.btn} ${s.off}`} aria-disabled="true">
          {status === "planned" ? "COMING SOON" : "PRIVATE / COMING SOON"}
        </span>
      )}
    </article>
  );
}
