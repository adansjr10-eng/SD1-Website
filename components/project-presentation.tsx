"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  CircuitBoard,
  FileText,
  Gauge,
  Layers3,
  RotateCw,
} from "lucide-react";
import type { Entry, Resource } from "@/lib/data";
import { entryHref } from "@/lib/project-content";
import {
  approvedImage,
  featuredProgress,
  presentationEntry,
  projectIdentity,
  university,
} from "@/lib/presentation";
import { progressDate } from "@/lib/progress";
import { sd1Content } from "@/lib/senior-design";
import { teamVideoEntry } from "@/lib/team-video";
import PresentationImage from "./presentation-image";
import { Provenance } from "./project-library";
import TeamIntroductionVideo from "./team-introduction-video";
import TeamProfiles, { type ProfileActions } from "./team-profiles";
import styles from "./project-presentation.module.css";
import { CurrentDesignMedia } from "./current-cad";

const navigation = [
  ["project-introduction", "Introduction"],
  ["design-specifications", "Specifications"],
  ["why-project-matters", "Why it matters"],
  ["project-objectives", "Objectives"],
  ["proposed-tester", "Current design"],
  ["engineering-subsystems", "Subsystems"],
  ["design-evolution", "Evolution"],
  ["engineering-analysis", "Analysis"],
  ["overview-progress", "Timeline"],
  ["recent-developments", "Recent developments"],
  ["sd2-roadmap", "Roadmap"],
  ["project-introduction-video", "Video"],
  ["meet-sixth-gear", "Team"],
  ["faculty-advisors", "Advisors"],
  ["project-gallery", "Gallery"],
];
const systemIcons = [RotateCw, ArrowDown, Layers3, Gauge, Activity, CircuitBoard];
const specIcons = [Gauge, ArrowDown, Activity, RotateCw];
const contextIcons = [BookOpen, Activity, Layers3];

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={styles.textLink} href={href}>
      {children}
      <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}

function Section({
  id,
  title,
  description,
  actions,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`${styles.section} ${className || ""}`}
    >
      <div className={styles.sectionHeading}>
        <div>
          <h2 id={`${id}-heading`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className={styles.sectionActions}>{actions}</div>}
      </div>
      {children}
    </section>
  );
}

function ResourceFigure({
  resource,
  parent,
  onOpen,
  hero = false,
}: {
  resource: Resource;
  parent?: Entry;
  onOpen: (image: Resource) => void;
  hero?: boolean;
}) {
  const date = new Date(resource.created_at);
  return (
    <figure className={`${styles.figure} ${hero ? styles.heroCad : ""}`}>
      <PresentationImage
        resource={resource}
        alt={resource.caption || resource.name}
        onOpen={onOpen}
      />
      <figcaption>
        <strong>{resource.caption || resource.name}</strong>
        {resource.citation && <small>{resource.citation}</small>}
        {!hero && Number.isFinite(date.valueOf()) && (
          <small>
            Uploaded {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(date)}
          </small>
        )}
        {parent && !parent.demo && (
          <TextLink href={entryHref(parent)}>Related engineering record</TextLink>
        )}
      </figcaption>
    </figure>
  );
}

function RecordDetails({ record, edit, children }: {
  record: Entry;
  edit?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={styles.recordDetails}>
      {record.body && (
        <div className="prose">
          <ReactMarkdown
            urlTransform={(url) => (/^https?:\/\//i.test(url) || url.startsWith("#") ? url : "")}
          >
            {record.body}
          </ReactMarkdown>
        </div>
      )}
      {record.provenance?.length ? <Provenance sources={record.provenance} /> : null}
      {edit}
      {children}
    </div>
  );
}

export default function ProjectPresentation({
  mode,
  entries,
  resources,
  onEdit,
  onUpload,
  onNewProfile,
  onEditVideo,
  onOpen,
  editable = false,
}: {
  mode: "home" | "overview";
  entries: Entry[];
  resources: Resource[];
  onEditVideo?: () => void;
} & ProfileActions) {
  const {
    introduction,
    specifications,
    design,
    subsystems,
    evolution,
    analyses,
    timeline,
    recent,
    roadmap,
    profiles,
  } = sd1Content(entries, editable);
  const publishedHome = presentationEntry(entries, "home", editable);
  const publishedOverview = presentationEntry(entries, "overview", editable);
  const presentation = introduction.details?.presentation;
  const video = teamVideoEntry(entries, editable);
  const stage = introduction.details?.stage ||
    "Senior Design I — Preliminary Design Development | Preparing for Senior Design II";
  const rows = specifications.details?.rows ?? [];
  const sources = [presentation, publishedHome?.details?.presentation, publishedOverview?.details?.presentation];
  const getApproved = (id?: string) => approvedImage(id, resources, entries, editable);
  const hero = sources.map((source) => getApproved(source?.hero_image_id)).find(Boolean);
  const reference = sources.map((source) => getApproved(source?.bogie_image_id)).find(Boolean);
  const earlierUpdates = featuredProgress(entries, presentation?.featured_update_ids)
    .filter((update) => ![...timeline, recent].some((record) => record.id === update.id));
  const sections = navigation.filter(
    ([id]) => id !== "project-introduction-video" || video?.details?.team_video?.enabled !== false,
  );
  const linkedPortfolio = [design, ...subsystems, ...evolution, ...analyses, recent];
  const recordById = new Map(entries.map((record) => [record.id, record]));
  const imageGroups = new Map<string, Resource[]>();
  const selected = new Map<string, Resource>();
  for (const source of sources) {
    for (const id of source?.gallery_image_ids || []) {
      const asset = getApproved(id);
      if (asset) selected.set(asset.id, asset);
    }
  }
  for (const resource of resources) {
    if (linkedPortfolio.some((record) => record.id === resource.entry_id) && getApproved(resource.id))
      selected.set(resource.id, resource);
  }
  for (const asset of selected.values()) {
    const id = asset.entry_id;
    const group = id === design.id
      ? "Current CAD assembly"
      : id === recent.id
        ? "Passenger bearing components"
        : analyses.some((record) => record.id === id)
          ? /fea|structural/i.test(recordById.get(id || "")?.title || "")
            ? "Structural analysis and FEA"
            : "Engineering calculations"
          : asset.category || "Project photographs and drawings";
    imageGroups.set(group, [...(imageGroups.get(group) || []), asset]);
  }
  const documents = resources.filter((asset) =>
    !asset.mime.startsWith("image/") &&
    asset.status === "published" &&
    (asset.rights === "team-owned" || asset.rights === "permission-granted") &&
    linkedPortfolio.some((record) => !record.demo && record.id === asset.entry_id),
  );
  function edit(record?: Entry, label = "Edit content") {
    if (!onEdit || !record || record.demo) return null;
    return <button type="button" className="text-button" onClick={() => onEdit(record)}>{label}</button>;
  }
  function attachments(record: Entry) {
    return [...selected.values()]
      .filter((asset) => asset.entry_id === record.id && asset.id !== hero?.id)
      .map((asset) => <ResourceFigure key={asset.id} resource={asset} onOpen={onOpen} />);
  }
  const introEditor = entries.find((record) => record.id === introduction.id) || publishedHome || publishedOverview;
  const legacy = entries.filter((record) =>
    !record.demo && record.kind === "project" && (!record.section || record.section === "overview") &&
    !record.details?.presentation && (editable || record.status === "published"),
  );

  return (
    <div className={`${styles.portfolio} portfolio-page`}>
      <section className={styles.hero} id="project-introduction" aria-labelledby="project-heading">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>Passenger rail engineering</span>
          <h1 id="project-heading">{introduction.title}</h1>
          <p className={styles.teamLine}>{projectIdentity}</p>
          <p className={styles.institution}>
            {university}<br />University Transportation Center for Railway Safety
          </p>
          <p className={styles.heroDescription}>{introduction.summary}</p>
          <div className={styles.heroActions}>
            <a href="#proposed-tester" className={styles.primaryLink}>
              Explore Our Project <ArrowDown size={15} aria-hidden="true" />
            </a>
            <TextLink href="#meet-sixth-gear">Meet the Team</TextLink>
          </div>
          <p className={styles.stage}><span />{stage}</p>
          {editable && introEditor?.status === "draft" && (
            <p className={styles.sectionNote}>Editorial draft preview</p>
          )}
          {edit(introEditor, "Edit page content")}
          {editable && !introEditor && <TextLink href="/admin">Manage portfolio content</TextLink>}
        </div>
        {hero ? (
          <ResourceFigure resource={hero} onOpen={onOpen} hero />
        ) : (
          <CurrentDesignMedia hero />
        )}
      </section>

      <nav className={styles.jumpNav} aria-label="On this page">
        <span>On this page</span>
        <div className={styles.jumpLinks}>
          {sections.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
        </div>
      </nav>

      <Section id="design-specifications" title="Key Engineering Specifications" actions={edit(specifications, "Edit specifications")}>
        <div className={styles.specGrid}>
          {rows.slice(0, 4).map((row, index) => {
            const Icon = specIcons[index];
            return <article key={row.label} className={styles.specCard}>
              <Icon size={19} aria-hidden="true" />
              <strong>{row.value}</strong>
              <h3>{row.label}</h3>
            </article>;
          })}
        </div>
        <p className={styles.sectionNote}>{specifications.summary}</p>
        <details className={styles.details}>
          <summary>Working design requirements<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className={styles.detailBody}>
            <dl className={styles.requirements}>
              {rows.slice(4).map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
            </dl>
            <RecordDetails record={specifications} />
          </div>
        </details>
      </Section>

      <Section
        id="why-project-matters"
        title="Why This Project Matters"
        description={presentation?.why_intro}
        actions={onUpload && introEditor && (
          <button type="button" className="text-button" onClick={() => onUpload(introEditor.id)}>
            Upload reference for review
          </button>
        )}
      >
        <div className={`${styles.contextGrid} portfolio-why-grid`}>
          {presentation?.why_cards?.map((card, index) => {
            const Icon = contextIcons[index % contextIcons.length];
            return <article key={card.title} className={styles.contextCard}>
              <span className={styles.sectionIcon}><Icon size={20} aria-hidden="true" /></span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>;
          })}
        </div>
        {reference && <div className={styles.reference}>
          <ResourceFigure resource={reference} onOpen={onOpen} />
          <div>
            <h3>{presentation?.bogie_caption || "Passenger bogie reference"}</h3>
            <p>{presentation?.bogie_note || "Reference arrangement for studying passenger bearing and primary suspension interfaces."}</p>
          </div>
        </div>}
      </Section>

      <Section id="project-objectives" title="Project Objectives">
        <div className={`${styles.objectives} portfolio-objective-grid`}>
          {introduction.details?.objectives?.map((objective) => <article key={objective}>
            <ArrowRight size={17} aria-hidden="true" />
            <h3>{objective}</h3>
          </article>)}
        </div>
      </Section>

      <Section
        id="proposed-tester"
        title="Our Current Tester Design"
        description={design.summary}
        actions={<><TextLink href="/engineering">Engineering Design</TextLink>{edit(design, "Edit current design")}</>}
      >
        <CurrentDesignMedia leading={hero && <ResourceFigure resource={hero} onOpen={onOpen} />} />
        <p className={styles.sectionNote}>The CAD documents the preliminary design. The installed suspension, load cell, mounting, and clearances will determine the overall envelope.</p>
      </Section>

      <Section id="engineering-subsystems" title="Major Engineering Subsystems">
        <div className={styles.subsystemGrid}>
          {subsystems.map((record, index) => {
            const Icon = systemIcons[index % systemIcons.length];
            return <details className={styles.subsystem} key={record.id}>
              <summary>
                <span className={styles.sectionIcon}><Icon size={21} aria-hidden="true" /></span>
                <h3>{record.title}</h3>
                <ChevronDown size={16} aria-hidden="true" />
                <p>{record.summary}</p>
              </summary>
              <RecordDetails record={record} edit={edit(record)} />
            </details>;
          })}
        </div>
      </Section>

      <Section id="design-evolution" title="Design Evolution and Prototypes">
        <div className={styles.evolutionGrid}>
          {evolution.map((record) => <article key={record.id} className={styles.evolutionCard}>
            <h3>{record.title}</h3>
            <p>{record.summary}</p>
            {attachments(record)}
            {record.body && <details className={styles.inlineDetails}>
              <summary>Development details <ChevronDown size={14} aria-hidden="true" /></summary>
              <RecordDetails record={record} edit={edit(record)} />
            </details>}
          </article>)}
        </div>
      </Section>

      <Section id="engineering-analysis" title="Engineering Calculations and Analysis" actions={<TextLink href="/calculations">Engineering Calculations</TextLink>}>
        <div className={styles.analysisList}>
          {analyses.map((record) => <details className={styles.analysis} key={record.id}>
            <summary>
              <h3>{record.title}</h3>
              <ChevronDown size={16} aria-hidden="true" />
              <p>{record.summary}</p>
            </summary>
            <RecordDetails record={record} edit={edit(record)}>
              <div className={styles.galleryGrid}>{attachments(record)}</div>
            </RecordDetails>
          </details>)}
        </div>
      </Section>

      <Section id="overview-progress" title="Senior Design I Accomplishments" actions={<TextLink href="/progress">Full project timeline</TextLink>} className="portfolio-progress">
        <ol className={styles.timeline}>
          {timeline.map((record) => <li className={`${styles.milestone} portfolio-update`} key={record.id}>
            <time dateTime={record.details?.event_date}><CalendarDays size={15} aria-hidden="true" />{progressDate(record)}</time>
            <h3>{record.title}</h3>
            {record.summary && <p>{record.summary}</p>}
            {(record.details?.progress?.accomplishments?.length ?? 0) > 0 && <ul>
              {record.details?.progress?.accomplishments?.map((item) => <li key={item}>{item}</li>)}
            </ul>}
            {edit(record)}
          </li>)}
        </ol>
        {earlierUpdates.length > 0 && <details className={styles.details}>
          <summary>More project milestones<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className={styles.detailBody}>
            {earlierUpdates.map((record) => <article className={styles.extraMilestone} key={record.id}>
              <time dateTime={record.details?.event_date}>{progressDate(record)}</time>
              <TextLink href={entryHref(record)}>{record.title}</TextLink>
              <p>{record.summary}</p>
            </article>)}
          </div>
        </details>}
      </Section>

      <Section id="recent-developments" title="Recent Project Developments" actions={edit(recent, "Edit recent development")}>
        <article className={styles.recent}>
          <div>
            <time dateTime={recent.details?.event_date}><CalendarDays size={16} aria-hidden="true" />{progressDate(recent)}</time>
            <h3>{recent.title}</h3>
            <p>{recent.summary}</p>
            <RecordDetails record={recent} />
            {onUpload && !recent.demo && <button type="button" className="text-button" onClick={() => onUpload(recent.id)}>Upload component photographs</button>}
          </div>
          {attachments(recent)}
        </article>
      </Section>

      <Section id="sd2-roadmap" title="What’s Next — Senior Design II, Spring 2027" description="Planned work from component verification through commissioning." className={styles.roadmapSection}>
        <ol className={styles.roadmap}>
          {roadmap.map((record, index) => <li key={record.id}>
            <details className={styles.roadmapItem}>
              <summary>
                <span>Stage {index + 1}</span>
                <h3>{record.title}</h3>
                <ChevronDown size={16} aria-hidden="true" />
                <p>{record.summary}</p>
              </summary>
              <div className={styles.roadmapDetails}>
                <ul>{record.details?.progress?.tasks?.map((task) => <li key={task}>{task}</li>)}</ul>
                {edit(record)}
              </div>
            </details>
          </li>)}
        </ol>
      </Section>

      <div className={styles.video}>
        <TeamIntroductionVideo entry={video} entries={entries} resources={resources} editable={editable} />
        {onEditVideo && <div className="team-video-manage">
          {video?.details?.team_video?.enabled === false && <span className="muted">Video section disabled</span>}
          <button type="button" className="text-button" onClick={onEditVideo}>Edit video section</button>
        </div>}
      </div>

      <div className={styles.team}>
        <TeamProfiles
          entries={entries}
          resources={resources}
          fallbackProfiles={profiles.filter((record) => record.demo)}
          editable={editable}
          onEdit={onEdit}
          onUpload={onUpload}
          onNewProfile={onNewProfile}
          onOpen={onOpen}
        />
      </div>

      <Section id="project-gallery" title="Project Gallery and Technical Documents" actions={<>
        <TextLink href="/resources">Documents &amp; Gallery</TextLink>
        {edit(introEditor, "Select featured images")}
      </>} className="portfolio-gallery">
        <a className={styles.galleryCadLink} href="#proposed-tester">
          <Layers3 size={24} aria-hidden="true" />
          <span><strong>Current CAD assembly</strong><small>Isometric, front, top, and side views</small></span>
          <ArrowRight size={18} aria-hidden="true" />
        </a>
        {[...imageGroups].map(([group, assets]) => <div className={styles.galleryGroup} key={group}>
          <h3>{group}</h3>
          <div className={styles.galleryGrid}>
            {assets.map((asset) => <ResourceFigure key={asset.id} resource={asset} parent={recordById.get(asset.entry_id || "")} onOpen={onOpen} />)}
          </div>
        </div>)}
        {documents.length > 0 && <ul className={styles.documentList}>
          {documents.map((document) => <li key={document.id}>
            <button type="button" onClick={() => onOpen(document)}>
              <FileText size={18} aria-hidden="true" /> <span>{document.caption || document.name}</span> <ArrowRight size={15} aria-hidden="true" />
            </button>
          </li>)}
        </ul>}
      </Section>

      {mode === "overview" && (introduction.provenance?.length || legacy.length > 0) ? (
        <details className={styles.details}>
          <summary>Project sources and related records<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className={styles.detailBody}>
            <Provenance sources={introduction.provenance} />
            {legacy.map((record) => <article className={styles.extraMilestone} key={record.id}>
              <TextLink href={entryHref(record)}>{record.title}</TextLink>
              <p>{record.summary}</p>
              {edit(record)}
            </article>)}
          </div>
        </details>
      ) : null}
    </div>
  );
}
