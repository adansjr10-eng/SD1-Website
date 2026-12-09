"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import styles from "./project-presentation.module.css";

const cadViews = [
  {
    key: "isometric",
    title: "Isometric view",
    alt: "Isometric SolidWorks view of the preliminary passenger rail bearing tester",
    caption: "Current single-support assembly · Senior Design I final presentation, slide 20",
    width: 437,
    height: 675,
  },
  {
    key: "front",
    title: "Front view",
    alt: "Front view of the SolidWorks assembly with the hydraulic cylinder above the spring arrangement",
    caption: "Current assembly · Senior Design I final presentation, slide 20",
    width: 398,
    height: 789,
  },
  {
    key: "top",
    title: "Top view",
    alt: "Top view of the SolidWorks assembly showing the structural plates and mounting arrangement",
    caption: "Current assembly · Senior Design I final presentation, slide 20",
    width: 846,
    height: 660,
  },
  {
    key: "side",
    title: "Side elevation",
    alt: "Dimensioned side elevation of the preliminary SolidWorks assembly",
    caption: "Modeled height approximately 2.02 m · Senior Design I final presentation, slide 22",
    width: 714,
    height: 793,
  },
];
type CadView = (typeof cadViews)[number];
const cadUrl = (view: CadView) => `/pbt/cad/${view.key}.png`;
function CadFigure({
  view,
  onOpen,
  hero = false,
}: {
  view: CadView;
  onOpen: (view: CadView) => void;
  hero?: boolean;
}) {
  return (
    <figure className={`${styles.figure} ${hero ? styles.heroCad : ""}`}>
      <button
        type="button"
        className={styles.cadButton}
        onClick={() => onOpen(view)}
        aria-label={`Enlarge ${view.title.toLowerCase()}`}
      >
        <img
          src={cadUrl(view)}
          width={view.width}
          height={view.height}
          alt={view.alt}
          loading={hero ? "eager" : "lazy"}
        />
        <span className={styles.imageZoom} aria-hidden="true">
          <Maximize2 size={15} />
        </span>
      </button>
      <figcaption>
        <strong>{hero ? "Preliminary SolidWorks assembly" : view.title}</strong>
        <small>{view.caption}</small>
      </figcaption>
    </figure>
  );
}

function CadDialog({ view, onClose }: { view: CadView; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.cadDialog}
      aria-labelledby="cad-preview-heading"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div>
        <header>
          <h2 id="cad-preview-heading">{view.title}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={() => ref.current?.close()}
            aria-label="Close CAD image"
          >
            <X size={20} />
          </button>
        </header>
        <img src={cadUrl(view)} width={view.width} height={view.height} alt={view.alt} />
        <p>{view.caption}</p>
      </div>
    </dialog>
  );
}

export function CurrentDesignMedia({ hero = false, leading }: {
  hero?: boolean;
  leading?: ReactNode;
}) {
  const [active, setActive] = useState<CadView>();
  return (
    <>
      {hero ? (
        <CadFigure view={cadViews[0]} onOpen={setActive} hero />
      ) : (
        <div className={styles.cadGrid}>
          {cadViews.map((view) => (
            view.key === "isometric" && leading
              ? <div key={view.key}>{leading}</div>
              : <CadFigure key={view.key} view={view} onOpen={setActive} />
          ))}
        </div>
      )}
      {active && <CadDialog view={active} onClose={() => setActive(undefined)} />}
    </>
  );
}
