import type { Entry } from "./data";
import { presentationEntry, profileEntries, projectIdentity, projectTitle } from "./presentation";
import { isArchived } from "./progress";
import type { Citation } from "./project-content";

export const sd1AsOf = "2026-12-08";
const finalPresentation = "Sixth Gear Senior Design I final presentation";
const finalDate = "2026-12-04";
const presentation = (locator: string): Citation => ({
  document: finalPresentation,
  date: finalDate,
  locator,
  availability: "provided",
  priority: "baseline",
});
const owner = (locator: string): Citation => ({
  document: "Sixth Gear project update",
  date: sd1AsOf,
  locator,
  availability: "provided",
  priority: "current",
});
const railBogie = {
  label: "D. Saha, LHB FIAT Bogie (Indian Railways training presentation, p. 2)",
  url: "https://rskr.irimee.in/sites/default/files/FIAT%20PDF.pdf",
};
const heatResearch = {
  label: "Foltz et al. (2023), Thermoelectric energy harvesting for wireless onboard rail condition monitoring",
  url: "https://doi.org/10.1080/23248378.2023.2201247",
};
const skfSelect = {
  label: "SKF Product Select",
  url: "https://productselect.skf.com/",
};

type ContentEntry = Entry & { import_key: string };
type ContentInput = Pick<Entry, "title" | "summary"> &
  Partial<Pick<Entry, "body" | "kind" | "section" | "category" | "details" | "review_state" | "sources">> & {
    citations: Citation[];
    importKey?: string;
  };

function record(slug: string, input: ContentInput): ContentEntry {
  const { citations, importKey, ...fields } = input;
  return {
    id: `sd1-${slug}`,
    import_key: importKey ?? `pbt:sd1:${slug}`,
    organization: projectIdentity,
    kind: "project",
    section: "engineering",
    category: "",
    body: "",
    specs: {},
    tags: [],
    sources: [],
    status: "published",
    visibility: "public",
    demo: true,
    updated_at: `${sd1AsOf}T00:00:00Z`,
    review_state: "preliminary",
    provenance: citations,
    ...fields,
  };
}

const introduction = record("home", {
  importKey: "pbt:presentation:home",
  section: "home",
  category: "Project presentation",
  title: projectTitle,
  summary: "Sixth Gear is developing a laboratory testing platform for passenger rail bearings at the University Transportation Center for Railway Safety (UTCRS). The proposed system combines controlled bearing rotation, vertical loading, and a representative primary suspension to expand UTCRS research into passenger rail applications.",
  body: "This portfolio summarizes our preliminary design at the end of Senior Design I and our plan to fabricate and validate a tester in Senior Design II.",
  details: {
    stage: "Senior Design I — Preliminary Design Development | Preparing for Senior Design II",
    objectives: [
      "Expand UTCRS bearing research into passenger rail applications.",
      "Develop a single passenger rail bearing testing platform.",
      "Incorporate representative primary suspension components.",
      "Reproduce relevant loading and rotational speed conditions.",
      "Integrate instrumentation and data acquisition.",
      "Provide safe operation and access for maintenance.",
      "Fabricate, assemble, and validate the tester during Senior Design II.",
    ],
    presentation: {
      kind: "home",
      why_intro: "Passenger bearing assemblies and suspension geometry change how load reaches the test bearing. Our platform represents that interface while controlling the load and speed.",
      why_cards: [
        {
          title: "Existing research capabilities",
          text: "UTCRS studies freight railroad bearings under controlled laboratory conditions and brings experience in bearing instrumentation and experimental research.",
        },
        {
          title: "Passenger rail research opportunity",
          text: "Passenger rail assemblies introduce different bearing housings, suspension arrangements, speeds, and loads that need to be represented in laboratory tests.",
        },
        {
          title: "Our proposed solution",
          text: "A single passenger bearing platform will combine controlled rotation and vertical loading with a representative coil-spring primary suspension.",
        },
      ],
    },
  },
  citations: [owner("Homepage, research motivation, and project objectives"), presentation("Slides 4–9 and 16")],
});

const specifications = record("specifications", {
  importKey: "pbt:engineering-design-specifications",
  title: "Current working requirements",
  category: "Design specifications",
  summary: "Working targets updated December 8, 2026. The 25,000 lbf design target guides sizing and verification. The anticipated passenger bearing test load is about 18,740 lbf.",
  body: "The design is preliminary. Actual load capability and operating speed are pending commissioning and validation. The 84 × 42 × 30 in working dimensions are provisional. The final height depends on the installed springs, load cell assembly, mounting, guarding, and clearances. Slide 22 shows a modeled height of approximately 2.02 m (6.63 ft) for the illustrated arrangement.",
  details: {
    rows: [
      { label: "Target Equivalent Speed", value: "160 km/h", state: "preliminary" },
      { label: "Target Design Load", value: "25 kips", state: "preliminary" },
      { label: "Anticipated Testing Load", value: "18.74 kips", state: "preliminary" },
      { label: "Equivalent Shaft Speed", value: "928 RPM", state: "preliminary" },
      { label: "Reference wheel diameter", value: "915 mm", state: "preliminary" },
      { label: "Available motor", value: "30 HP Baldor", state: "confirmed" },
      { label: "Test configuration", value: "Single passenger rail bearing", state: "preliminary" },
      { label: "Primary suspension", value: "Representative coil springs", state: "preliminary" },
      { label: "Preliminary working dimensions", value: "84 × 42 × 30 in", state: "preliminary" },
    ],
  },
  citations: [owner("December 8 working requirements, superseding earlier targets"), presentation("Slides 9, 22, and 26")],
});

const design = record("current-design", {
  importKey: "pbt:engineering-cad-drawings-and-models",
  title: "Current SolidWorks assembly",
  category: "CAD drawings and models",
  summary: "One test bearing, one pillow-block support station, and a drive below the main plate. The loading cylinder sits above the representative primary suspension.",
  body: "The December CAD shows the arrangement in isometric, front, top, and side views. The test bearing and suspension fixture are at the accessible end. The support station sits between the test and drive ends. The pulley is on the opposite end of the shaft, above the motor. This model records the preliminary design for detailed verification in Senior Design II.",
  citations: [presentation("Slides 19–24 and 43")],
});

const subsystems = [
  record("rotational-drive", {
    title: "Rotational drive system",
    category: "Embodiment design",
    summary: "A VFD and V-belt transmission control shaft speed using the available 30 HP Baldor motor below the main support plate.",
    body: "The variable frequency drive adjusts motor speed. The belt and pulley ratio maps that speed to the shaft, and speed measurement will verify the selected setting. At the 915 mm reference diameter, 160 km/h corresponds to about 928 RPM. The 30 HP rating is available motor capacity. Actual demand depends on friction, transmission losses, starting torque, and other loads.",
    citations: [owner("Current motor and speed requirements"), presentation("Slides 16, 20–21, 26–28, 39–40 and 43")],
  }),
  record("hydraulic-loading", {
    title: "Hydraulic loading system",
    category: "Embodiment design",
    summary: "A cylinder, loading plate, Enerpac pump, and load cell form the preliminary vertical loading arrangement.",
    body: "The cylinder sits above the suspension. Force passes through the loading plate and representative coil springs to the test bearing assembly. The load cell will measure applied force. The final structural reaction path, component mounting, stroke, pump compatibility, and clearances require verification. The P462 is the pump reference on the presentation’s purchasing form.",
    citations: [owner("Updated design and anticipated testing loads"), presentation("Slides 21, 24–25, and 39–40")],
  }),
  record("bearing-suspension", {
    title: "Passenger bearing and primary suspension",
    category: "Embodiment design",
    summary: "A representative coil-spring arrangement transmits load through an axlebox or equivalent fixture to the single test bearing.",
    body: "Including the suspension brings the passenger-side load interface into the test setup. The team received six physical bearings and accompanying metal components on December 7. The reference bogie and CAD illustrate candidate geometry. The received parts will guide verification of seal, wear-ring, housing, and shaft interfaces.",
    citations: [owner("December 7 acquisition and preliminary subsystem requirements"), presentation("Slides 6, 16, 24, 28 and 56")],
    sources: [railBogie],
  }),
  record("shaft-support", {
    title: "Shaft and bearing support",
    category: "Component selection",
    summary: "A 27 in preliminary stepped shaft places the passenger bearing at one end and the pulley at the other, with one support station between them.",
    body: "The Ø130 mm test-bearing section is 292.10 mm long, the Ø165 mm shoulder is 72.90 mm long, and the Ø160 mm support section is 320.80 mm long. Modeled overall length is 685.80 mm. The steps locate the interfaces and support assembly and replacement from the test end. The preliminary support pairs an SKF SNL 3138 housing with a 22236 CCK/W33 spherical roller bearing and an H 3136 adapter sleeve for the Ø160 mm seat. Fits, tolerances, material, loads, and fatigue performance still require engineering verification.",
    citations: [presentation("Slides 19, 23 and 28–30")],
  }),
  record("structural-frame", {
    title: "Structural frame",
    category: "Embodiment design",
    summary: "A welded square-tube frame, structural plates, and four vertical rods support the upper loading and lower drive arrangements.",
    body: "The frame is modeled at 36 × 30 × 24 in. The main/lower plate is 36 × 30 × 2 in, with four Ø1.50 in connection holes and four Ø1.00 in pillow-block mounting holes. The plate material candidate is ASTM A36 and the frame tubing candidate is ASTM A500 Grade C. The layout supports stiffness, component mounting and maintenance access. Final connections, installed dimensions, and stiffness at the current load target require review.",
    citations: [presentation("Slides 20–23, 31–33, 36 and 51")],
  }),
  record("instrumentation-controls", {
    title: "Instrumentation and controls",
    category: "Component selection",
    summary: "The planned system measures load, temperature, vibration, displacement, and speed, with data acquisition and emergency-stop controls.",
    body: "The preliminary BOM includes a load cell, a type-K thermocouple, a linear potentiometer, and an NI cDAQ chassis. Accelerometers and motor-speed measurement are planned. The team will select and integrate the measurement channels, evaluate LabVIEW integration, calibrate the instrumentation, and verify guarding and emergency stops during Senior Design II.",
    citations: [owner("Instrumentation and controls plan"), presentation("Slides 8, 16, 38–40 and 44")],
  }),
];

const functional = record("functional-decomposition", {
  importKey: "pbt:engineering-functional-decomposition",
  title: "Functional decomposition",
  category: "Functional decomposition",
  summary: "Rotate the shaft, apply and transfer load, represent suspension behavior, and measure the bearing response.",
  body: "The functional diagram follows inputs through drive, loading and measurement. The loading example traces applied force through the suspension and test-bearing interface and treats measured response as an output. Safety, support, and access constrain the arrangement.",
  citations: [presentation("Slides 8 and 11–12")],
});
const morphology = record("morphological-chart", {
  importKey: "pbt:engineering-morphological-chart",
  title: "Morphological chart",
  category: "Morphological chart",
  summary: "Candidate components were compared by function, including motor/drive, transmission, hydraulic loading, suspension, and sensing.",
  body: "The comparison considered AC/VFD and DC motors, belts and chains, candidate pumps and cylinders, suspension arrangements, and sensor options. The original chart reflects earlier sizing and procurement assumptions. Current design targets appear in the design specifications.",
  citations: [presentation("Slides 13–14")],
});
const concepts = record("concept-generation", {
  importKey: "pbt:engineering-concept-generation",
  title: "Concept generation",
  category: "Concept generation",
  summary: "Twelve configurations combined competing drive, loading, bearing-support and measurement options.",
  body: "The concept matrix combines subsystem options from the morphological chart. The candidates include belt and chain drives, manual and powered hydraulics, and different approaches to representing primary suspension. The team refined the alternatives in successive rounds before detailing a single-bearing arrangement.",
  citations: [presentation("Slides 13–15 and 43")],
});
const selection = record("concept-selection", {
  importKey: "pbt:engineering-concept-evaluation-and-selection",
  title: "Concept evaluation and selection",
  category: "Concept evaluation and selection",
  summary: "Sixth Gear narrowed 12 concepts to six, then three, then one.",
  body: "The selected concept uses a motor, VFD and belt drive for rotation, a cylinder to apply vertical load through the primary suspension, and instrumentation for load, speed, bearing temperature and vibration. The presentation records the down-selection and final arrangement. Detailed selection scores were not published in the deck.",
  citations: [presentation("Slides 15–16 and 43")],
});
const prototypes = record("prototype-evolution", {
  title: "Physical demonstration prototypes",
  category: "Concept generation",
  summary: "Two physical demonstration models show the initial and revised layouts.",
  body: "The final review includes Prototype 1 (initial layout) and Prototype 2 (revised layout). They illustrate component placement and assembly concepts at demonstration scale. Full-scale fabrication and operational testing are planned for Senior Design II.",
  citations: [presentation("Slides 18, 21 and 43")],
});
const evolutionCad = record("cad-evolution", {
  title: "Two supports to one",
  category: "CAD drawings and models",
  summary: "An earlier two-support CAD study preceded the current single-support layout.",
  body: "The current version leaves an accessible test end, locates the single pillow-block support between the bearing fixture and the drive end, and places the pulley and adapter opposite the test bearing. The deck identifies maintenance access as a layout consideration. The earlier configuration remains useful as a design-history reference.",
  citations: [presentation("Slides 19–20 and 23")],
});

const analyses = [
  record("wheel-rpm", {
    importKey: "pbt:calculation-wheel-speed-to-bearing-rotational-speed",
    kind: "research",
    title: "Equivalent shaft speed",
    section: "calculations",
    category: "Rotational speed conversion",
    summary: "A 915 mm reference rolling diameter at 160 km/h gives about 928 RPM.",
    body: "**n = v / (πD)**, where v is linear speed and D is rolling diameter. Use consistent length and time units: 160,000 m/h ÷ 60 ÷ (π × 0.915 m) ≈ 928 rev/min. This assumes pure rolling at the representative diameter. The rotational speed is a design input to verify during commissioning.",
    details: { calculation: "wheel-rpm" },
    citations: [owner("Reference wheel size and target equivalent speed"), presentation("Slide 26")],
    sources: [railBogie],
  }),
  record("hydraulic-pressure", {
    title: "Hydraulic cylinder sizing",
    section: "calculations",
    category: "Hydraulics",
    summary: "An assumed 7 in bore gives approximately 650 psi at 25,000 lbf and 487 psi at 18,740 lbf.",
    body: "Full piston area **A = πd² / 4 = 38.48 in²**. Ideal pressure **P = F / A** gives approximately **650 psi** at the current 25,000 lbf design target and **487 psi** at the anticipated 18,740 lbf test load. The calculation uses full piston area and neglects losses. Confirm cylinder series and model, stroke, pump compatibility, operating pressure, and mounting before selection. The final presentation’s earlier **20,000 lbf → 520 psi** calculation is historical.",
    citations: [owner("December 8 load update and 7 in bore calculation"), presentation("Slides 24–25, 39 and 40")],
  }),
  record("power-torque", {
    title: "Motor power, torque and bearing heat",
    section: "calculations",
    category: "Rotational drive",
    summary: "The slides report a preliminary 786 W test-bearing friction estimate at 928 RPM, 20 kip radial load, and 84.55 °C.",
    body: "**P = Tω**. The 786 W workpoint represents about 8.1 N·m of friction torque for the test bearing alone. The paper cited in the slides reports roughly 200–600 W of bearing heat generation under different service conditions. The appendix’s **28 W** pillow-block estimate uses a separate 20 kip, approximately 1,120 RPM case and a substitute test bearing. Keep those cases separate. The available 30 HP motor rating is distinct from required system power, which must account for both bearings, transmission losses, other friction, acceleration and starting torque, plus thermal management.",
    citations: [presentation("Slides 27, 47 and 53–54"), owner("Available motor rating")],
    sources: [heatResearch, skfSelect],
  }),
  record("shaft-analysis", {
    title: "Shaft and bearing-support analysis",
    section: "calculations",
    category: "Shaft and support",
    summary: "An initial SKF SimPro model estimated 89.95 kN at the test bearing and 0.063 mm maximum shaft displacement. It flagged insufficient support-bearing load.",
    body: "The 27 in stepped shaft was modeled at 20 kip applied load and approximately 1,120 RPM with a substitute test bearing. The appendix lists **89.95 kN** radial load at the simulated test bearing, **62 N** radial load and **0.239 N·m** running torque at the support, and **0.063 mm** maximum vertical shaft displacement. The separate support minimum-load check reports **64.71 N** actual against **15,600 N** required. Resolve why the radial load and minimum-load check values differ, verify the selected bearings and installed geometry, then evaluate shaft stress, fatigue, deflection, and support reactions at the current requirements. Life and safety factors from the substitute-bearing case do not transfer to the received components.",
    citations: [presentation("Slides 28–30 and 53–54")],
    sources: [skfSelect],
  }),
  record("structural-fea", {
    title: "Frame and plate finite element analysis",
    section: "calculations",
    category: "Structural analysis and FEA",
    summary: "Preliminary SolidWorks von Mises contours show the upper and lower plates and welded frame.",
    body: "The supplied stress plot uses a **0–36 ksi legend**. The legend limit does not establish the maximum stress. The deck does not identify the applied force, fixtures, boundary conditions, mesh or peak displacement for this frame run. A36 plate and A500 Grade C tubing are separately documented design material assumptions. Re-run the frame and plate analysis with documented fixture and load conditions at the 25-kip design target, including joints and connections.",
    citations: [presentation("Slides 31–32, 36 and 51"), owner("Updated 25-kip design load")],
  }),
  record("rod-arm-analysis", {
    title: "Vertical rods and loading arm",
    section: "calculations",
    category: "Structural analysis and FEA",
    summary: "Earlier hand calculations evaluated equal axial rod loading and estimated reactions for the loading arm.",
    body: "**Rods:** The slide assumes 20 kip equally shared by four ASTM A36 rods, each Ø1.50 in with 6 threads per inch. With about **1.405 in²** threaded tensile area, the estimated **5 kip** per rod produces **3.56 ksi** axial tensile stress. Estimated axial yield is **50.6 kip** per rod, or a **10.1** yield-only ratio in that model. **Arm:** The separate free-body diagram uses 20,000 lbf and modeled weight groups of 93.80 lb and 27.06 lb, giving reactions **F₁ ≈ 15,942.86 lbf** and **F₂ ≈ 4,178.10 lbf**. Verify both studies with the final load distribution, supports, and connections at the updated design load.",
    citations: [presentation("Slides 33–35"), owner("Updated 25-kip design load")],
  }),
  record("weights-and-purchasing", {
    title: "Component weights, BOM and purchasing",
    section: "calculations",
    category: "Cost and mass estimates",
    summary: "The steel subtotal is about 1,079.36 lb. The listed purchasing items total $19,381.24.",
    body: "Modeled weights: **600.17 lb** for the main/lower A36 plate, **189.04 lb** for the upper A36 plate, and **290.15 lb** for the welded A500 Grade C frame. The purchasing estimate includes drive, hydraulic, instrumentation, and structure/safety line items and two donated items listed at $0. Custom plates, shaft, SKF supports, machining, and shipping are not fully priced. The preliminary total does not represent the build cost.",
    citations: [presentation("Slides 32 and 39–41")],
  }),
  record("fmea", {
    title: "Failure modes and effects analysis",
    section: "calculations",
    category: "Risk and safety",
    summary: "The team documented hydraulic, suspension, shaft support, drive, and frame failure modes with proposed controls.",
    body: "Proposed measures include pressure protection and travel limits, positive spring seating and retention, alignment and shaft checks, belt guarding and emergency stop, and structural checks and sensor calibration. Verify safety controls in the detailed design and through commissioning.",
    citations: [presentation("Slides 37–38 and 52")],
  }),
];

const primaryDesignTopics = [
  specifications,
  functional,
  morphology,
  concepts,
  selection,
  record("preliminary-calculations", {
    importKey: "pbt:engineering-preliminary-design-calculations",
    title: "Preliminary design calculations",
    category: "Preliminary design calculations",
    summary: "Sizing studies established a shaft speed, estimated cylinder pressure and bearing losses, and identified structural verification work.",
    body: "See Engineering Calculations for the 928 RPM conversion, revised 7 in bore pressure estimates, and earlier studies of shaft deflection, bearing loads, threaded rods, loading arm reactions, component weights, FEA, and risk.",
    citations: [owner("Updated working design requirements"), presentation("Slides 25–27, 32–38 and 53–54")],
  }),
  record("embodiment-design", {
    importKey: "pbt:engineering-embodiment-design",
    title: "Embodiment design",
    category: "Embodiment design",
    summary: "The team integrated motor, bearing, support and hydraulic loading into one SolidWorks assembly.",
    body: "The single-support design places the motor below the plate and the cylinder above the suspension. The modeled geometry gives a starting point for access studies and a preliminary mounting layout. Final assembly height depends on the spring, load cell, attachments and clearances.",
    citations: [presentation("Slides 19–24 and 43")],
  }),
  design,
  record("component-selection", {
    importKey: "pbt:engineering-component-selection",
    title: "Preliminary component selection",
    category: "Component selection",
    summary: "The BOM identifies candidate drive, hydraulic, SKF support and instrumentation hardware.",
    body: "The available Baldor motor, VFD and belt drive, Enerpac pump, SKF housing/bearing/adapter, and proposed sensing and safety equipment give the team an initial procurement list. Confirm vendor models, lead times, load suitability, and interface dimensions before purchase.",
    citations: [presentation("Slides 30, 39–41 and 44")],
  }),
  record("manufacturing", {
    importKey: "pbt:engineering-manufacturing-and-assembly",
    title: "Manufacturing and assembly",
    category: "Manufacturing and assembly",
    summary: "The team prepared CAD and a preliminary BOM. Manufacturing drawings, procurement, machining, and full-scale assembly are planned.",
    body: "Senior Design II will verify geometry, release drawings, source components, fabricate the frame and plates, machine the shaft, and assemble the drive, support, suspension fixture and hydraulic loading arrangement.",
    review_state: "planned",
    citations: [presentation("Slides 40–44"), owner("Spring 2027 manufacturing and assembly roadmap")],
  }),
  record("validation", {
    importKey: "pbt:engineering-validation-and-testing",
    title: "Validation and testing",
    category: "Validation and testing",
    summary: "Commissioning will verify speed, load, sensor response, safety and repeatability.",
    body: "The team plans to calibrate sensors and verify interlocks and guarding before commissioning. Verify controlled shaft speed and applied load, measure temperature and vibration, and document limitations in the final report.",
    review_state: "planned",
    citations: [presentation("Slides 38 and 44"), owner("Spring 2027 instrumentation and commissioning roadmap")],
  }),
];

const progressSummary = record("progress-summary", {
  importKey: "pbt:progress:current-status",
  title: "Senior Design I final review complete",
  section: "progress",
  category: "Project progress",
  summary: "Sixth Gear completed the preliminary design review and is preparing for detailed design, fabrication and validation.",
  body: "The team completed the Senior Design I presentation on December 4, 2026. The December 7 bearing acquisition provides physical interfaces to inspect before the next design release.",
  details: {
    stage: "Senior Design I complete · Preparing for Senior Design II",
    progress: {
      type: "summary",
      status: "in-progress",
      as_of: sd1AsOf,
      term: "Fall 2026 → Spring 2027",
      objective: "Develop a test platform for a single passenger rail bearing and representative primary suspension.",
      focus: "Inspect the received bearings and verify the preliminary load, speed, geometry, and support selections.",
      next_milestone: "Review detailed design and release manufacturing drawings.",
    },
  },
  citations: [presentation("Slides 1, 43–44"), owner("December 7–8 project update")],
});

function milestone(slug: string, date: string, title: string, summary: string, accomplishments: string[], citations: Citation[]) {
  return record(slug, {
    title,
    kind: "update",
    section: "progress",
    category: "Project progress",
    summary,
    body: accomplishments.map((value) => `- ${value}`).join("\n"),
    review_state: "completed",
    details: {
      event_date: date,
      progress: { type: "milestone", status: "completed", as_of: sd1AsOf, accomplishments },
    },
    citations,
  });
}
const timeline = [
  milestone("project-definition", "2026-09", "Project definition",
    "Established the passenger bearing testing problem and the scope of the semester.",
    ["Defined the problem and researched passenger bearing testing.", "Prepared the project proposal and initial functional decomposition."],
    [owner("September Project Definition"), presentation("Slides 4–9 and 11")]),
  milestone("conceptual-design", "2026-10", "Conceptual design",
    "Refined the functional diagram and compared candidate solutions.",
    ["Refined the functional diagram and created a morphological chart.", "Generated and evaluated concept alternatives.", "Developed an initial demonstration prototype."],
    [owner("October Conceptual Design"), presentation("Slides 11–18 and 43")]),
  milestone("november-embodiment", "2026-11", "Embodiment design",
    "Advanced passenger bearing and suspension research and integrated the major subsystems in CAD.",
    ["Discussed bearing and suspension interfaces with stakeholders.", "Developed shaft and pillow-block, hydraulic loading and rotational drive arrangements.", "Advanced CAD and preliminary component selection."],
    [owner("November Embodiment Design"), presentation("Slides 19–31 and 46")]),
  milestone("final-review", "2026-12-04", "Senior Design I final review",
    "Presented the updated SolidWorks model, prototype evolution, calculations, and component planning.",
    ["Presented the current single-support CAD arrangement and physical demonstration prototypes.", "Completed preliminary calculations, structural FEA and FMEA.", "Compiled the BOM and purchasing estimate.", "Delivered the Senior Design I final presentation on December 4."],
    [presentation("Slides 1, 18–22 and 25–43"), owner("December final review")]),
];

const recent = record("bearing-acquisition", {
  title: "Six passenger rail bearings received",
  kind: "update",
  section: "progress",
  category: "Passenger bearing acquisition",
  summary: "On December 7, Sixth Gear received six Indian passenger rail bearings and accompanying metal components.",
  body: "The team can now measure actual bearing dimensions and examine shaft mounting, wear rings and seals, housing interfaces, and assembly and maintenance access. Some accompanying rings still need identification. The shipment contained bearings and metal components. The presentation’s reference bogie is a separate design reference.",
  review_state: "completed",
  details: {
    event_date: "2026-12-07",
    progress: {
      type: "milestone",
      status: "completed",
      as_of: sd1AsOf,
      accomplishments: ["Received six passenger bearings and accompanying metal components."],
    },
  },
  citations: [owner("December 7 Passenger Bearing Acquisition")],
});

const roadmapTasks = [
  {
    key: "inspect-components",
    title: "Component inspection and verification",
    summary: "Use the received hardware to establish verified interfaces and operating requirements.",
    tasks: [
      "Inspect and measure the bearings, wear rings, and seals.",
      "Confirm shaft mounting requirements and axlebox and primary suspension geometry.",
      "Determine installed spring and load-cell heights.",
      "Confirm loading and rotational speed requirements.",
    ],
  },
  {
    key: "detailed-design",
    title: "Detailed engineering design",
    summary: "Resolve shaft, support, structural, thermal, transmission, and safety design questions.",
    tasks: [
      "Finalize shaft geometry and material. Verify stress, deflection, fatigue, bearing loads, and support reactions.",
      "Update structural calculations and FEA boundary conditions at the 25-kip design target.",
      "Evaluate rods, bolts, welds, plates, and frame connections.",
      "Finalize the drive transmission and pulley selection, and evaluate bearing friction, heat generation, and dissipation.",
      "Finalize safety and guarding requirements.",
    ],
  },
  {
    key: "procurement",
    title: "Manufacturing and procurement preparation",
    summary: "Prepare the design for purchasing and fabrication.",
    tasks: [
      "Revise the SolidWorks assembly and finalize mounting arrangements.",
      "Release manufacturing drawings with confirmed dimensions, tolerances, and fits.",
      "Finalize the BOM, confirm availability, and obtain quotations.",
    ],
  },
  {
    key: "assembly",
    title: "Fabrication and assembly",
    summary: "Build the mechanical platform after drawings and components are approved.",
    tasks: [
      "Fabricate the frame and plates and machine the stepped shaft.",
      "Assemble the structure, bearing support, and test bearing.",
      "Install the suspension fixture, hydraulic loading system, motor, and belt drive.",
    ],
  },
  {
    key: "controls",
    title: "Instrumentation, controls, and safety",
    summary: "Integrate measurement, control and protection before operation.",
    tasks: [
      "Install and calibrate load, temperature, vibration, displacement, and speed sensors.",
      "Configure the data acquisition system and define speed and load control procedures.",
      "Integrate emergency stops and guarding and establish safe operating procedures.",
    ],
  },
  {
    key: "commissioning",
    title: "Commissioning and experimental validation",
    summary: "Demonstrate controlled operation and document performance and limitations.",
    tasks: [
      "Perform preliminary operational checks and verify controlled rotation and loading.",
      "Evaluate temperature, vibration, repeatability, and operational safety.",
      "Document validated capabilities, limitations, and recommendations.",
      "Prepare the Senior Design II final report and presentation.",
    ],
  },
];
const roadmap = roadmapTasks.map((stage, index) => record(`roadmap-${stage.key}`, {
  title: stage.title,
  section: "progress",
  category: "Senior Design II roadmap",
  summary: stage.summary,
  body: stage.tasks.map((task) => `- ${task}`).join("\n"),
  review_state: "planned",
  details: {
    stage: `Stage ${index + 1}`,
    progress: { type: "next-steps", status: "planned", term: "Spring 2027", tasks: stage.tasks },
  },
  citations: [owner(`Senior Design II roadmap, stage ${index + 1}`), presentation("Slide 44")],
}));

const bearings = [
  record("received-bearing-research", {
    title: "Received passenger rail bearings",
    section: "bearings",
    kind: "bearing",
    category: "Component inspection",
    summary: "The December 7 delivery gives the team six physical bearings and accompanying parts to inspect.",
    body: "Record markings and measure the bearing seats and housing interfaces. Confirm axial location, seal and wear-ring geometry, lubrication provisions, and replacement access against the actual components and their documentation. Identify the accompanying rings before assigning functions or manufacturer specifications.",
    citations: [owner("December 7 acquisition and verification plans")],
  }),
  record("bearing-interfaces", {
    title: "Passenger bearing mounting and interfaces",
    section: "bearings",
    kind: "bearing",
    category: "Axlebox and bearing geometry",
    summary: "The tester must represent the bearing, journal, and housing interfaces while allowing installation and replacement.",
    body: "The proposed shaft uses a nominal Ø130 mm passenger-bearing seat. Verify fit, shoulder dimensions, retention, housing load introduction, lubrication, seals and wear rings against the acquired assemblies. The separate SKF support bearing sits on the Ø160 mm section with an adapter sleeve.",
    citations: [presentation("Slides 4, 6, 23, 28–30 and 56"), owner("Passenger bearing and shaft requirements")],
    sources: [railBogie],
  }),
];
const suspension = [
  record("passenger-bogie-reference", {
    title: "Passenger bogie reference geometry",
    section: "suspension",
    kind: "suspension",
    category: "Bogie and axlebox research",
    summary: "An Indian Railways LHB FIAT example helps locate the bearing, axlebox and primary suspension interface.",
    body: "The team uses the training drawing as a reference for component placement and the proposed section to represent in the tester. It documents a reference geometry. Confirm the actual spring, housing and axlebox dimensions independently of this drawing.",
    citations: [presentation("Slides 6, 47 and 56")],
    sources: [railBogie],
  }),
  record("suspension-integration", {
    title: "Primary suspension integration",
    section: "suspension",
    kind: "suspension",
    category: "Load path and coil springs",
    summary: "Representative coil springs carry the proposed cylinder load toward the bearing interface.",
    body: "The preliminary sequence is cylinder → loading plate → primary suspension → test bearing. The installed spring and load-cell heights affect the final arrangement. Verify spring seats, alignment, travel, retention and actual structural reactions before finalizing the fixture.",
    citations: [presentation("Slides 16, 22, 24 and 38"), owner("Representative suspension and installed height requirements")],
  }),
];

const testers = [
  record("freight-test-context", {
    title: "UTCRS freight bearing research",
    kind: "research",
    section: "testers",
    category: "Freight bearing test research",
    summary: "UTCRS has established laboratory capability for freight railroad bearing research under controlled operating conditions.",
    body: "The final presentation cites published rail-bearing research for heat generation context. Individual rig ratings, manufacturer data, and comparable operating conditions are not established by the slides.",
    citations: [owner("UTCRS research capabilities"), presentation("Slides 4, 27 and 47")],
    sources: [heatResearch],
  }),
  record("test-system-scope", {
    title: "Testing systems and comparison scope",
    kind: "research",
    section: "testers",
    category: "Research scope",
    summary: "A passenger bearing tester studies a component and its interfaces. Bogie and spring stands address different assemblies or responses.",
    body: "For a comparable passenger bearing system, record the bearing type, loading path, speed and load conditions, instrumentation, and verified ratings from a manufacturer or research source. Freight bearing rigs provide research context. Full-bogie rigs and spring stands belong in a separate reference category because assembly scope and measured outcomes differ. The proposed Sixth Gear tester remains a preliminary design.",
    citations: [presentation("Slides 4, 6–9 and 16"), owner("Compare Systems source requirements")],
  }),
];

const profiles = [
  { name: "Adan Serrano" },
  { name: "Kenia Lopez" },
  { name: "Carlos Rodriguez" },
  { name: "Aldo Navar" },
  { name: "Jorge Figueroa" },
  { name: "Valeria Tirado" },
  { name: "Dr. Constantine Tarawneh", role: "Faculty Advisor" },
  { name: "Dr. Ala Qubbaj", role: "Course Advisor" },
  { name: "Dr. Noe Vargas", role: "Course Instructor" },
].map(({ name, role }, order) => record(`profile-${order + 1}`, {
  title: name,
  section: "team",
  category: "Team profiles",
  summary: "",
  review_state: "confirmed",
  details: { profile: { group: role ? "advisor" : "member", order, ...(role ? { role } : {}) } },
  citations: [presentation("Slides 1 and 46")],
}));

const engineering = [
  ...primaryDesignTopics,
  ...subsystems,
  prototypes,
  evolutionCad,
];
const progress = [progressSummary, ...timeline, recent, ...roadmap];
const sections: Record<string, ContentEntry[]> = {
  engineering,
  calculations: analyses,
  progress,
  bearings,
  suspension,
  testers,
};

export const sd1ImportRecords = [introduction, ...Object.values(sections).flat()];

function normalizedTitle(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function sourceEntry(entries: Entry[], fallback: ContentEntry, editable = false) {
  const eligible = entries.filter((entry) =>
    (editable || entry.status === "published") && !entry.demo && !isArchived(entry),
  );
  return eligible.find((entry) => entry.details?.sd1_key === fallback.import_key) ??
    eligible.find((entry) => entry.section === fallback.section &&
      entry.kind === fallback.kind &&
      normalizedTitle(entry.title) === normalizedTitle(fallback.title) &&
      (entry.section !== "progress" || entry.details?.event_date === fallback.details?.event_date)) ??
    fallback;
}

function introductionEntry(entries: Entry[], editable: boolean): Entry {
  const home = presentationEntry(entries, "home", editable);
  const overview = presentationEntry(entries, "overview", editable);
  const selected = home ?? overview;
  if (!selected) return introduction;
  const defaults = introduction.details!;
  return {
    ...introduction,
    ...selected,
    summary: selected.summary || introduction.summary,
    details: {
      ...defaults,
      ...overview?.details,
      ...home?.details,
      presentation: {
        ...defaults.presentation!,
        ...overview?.details?.presentation,
        ...home?.details?.presentation,
      },
    },
  };
}

function displayProfiles(entries: Entry[]): Entry[] {
  const published = profileEntries(entries);
  const roll = profiles.map((fallback) => {
    return published.find((entry) =>
      entry.details?.profile?.group === fallback.details?.profile?.group &&
      normalizedTitle(entry.title) === normalizedTitle(fallback.title)
    ) ?? fallback;
  });
  function identity(entry: Entry) {
    return `${entry.details?.profile?.group}:${normalizedTitle(entry.title)}`;
  }
  const selected = new Set(roll.map(identity));
  return [...roll, ...published.filter((entry) => !selected.has(identity(entry)))];
}

export function sd1SectionEntries(entries: Entry[], section: string): Entry[] {
  return (sections[section] ?? []).map((fallback) => sourceEntry(entries, fallback));
}

export function sd1Content(entries: Entry[], editable = false) {
  const resolve = (fallback: ContentEntry) => sourceEntry(entries, fallback, editable);
  const resolveAll = (fallbacks: ContentEntry[]) => fallbacks.map(resolve);
  return {
    introduction: introductionEntry(entries, editable),
    specifications: resolve(specifications),
    design: resolve(design),
    subsystems: resolveAll(subsystems),
    evolution: resolveAll([functional, morphology, concepts, selection, evolutionCad, prototypes]),
    analyses: resolveAll(analyses),
    timeline: resolveAll(timeline),
    recent: resolve(recent),
    progressSummary: resolve(progressSummary),
    roadmap: resolveAll(roadmap),
    profiles: displayProfiles(entries),
    bearings: resolveAll(bearings),
    suspension: resolveAll(suspension),
    testers: resolveAll(testers),
    designTopics: resolveAll(primaryDesignTopics),
  };
}
