export type Skill = {
  name: string;
  // Frontmatter description: what Claude reads to decide when to load the skill.
  description: string;
  plugin: string;
  version: string;
  files: { name: string; content: string }[];
};

// "code" cells run before every example; "terminal" (Claude Code transcript) and "skill" cells are only shown.
export type SetupCell =
  | { kind: "code"; explanation: string; code: string }
  // chart: prerendered SVGs of the transcript's code, shown at its "[chart]" line.
  | { kind: "terminal"; explanation: string; code: string; chart: { light: string; dark: string } | null }
  | { kind: "skill"; explanation: string; code: string; skill: Skill };

// lucide-react icon shown next to a category or section title. Plain names: icon components can't be passed from the server page.
export type IconName =
  | "ChartColumn"
  | "ChartBarBig"
  | "ChartArea"
  | "ChartPie"
  | "ChartLine"
  | "ChartSpline"
  | "ChartScatter"
  | "Wrench"
  | "Hash"
  | "Sigma"
  | "Database"
  | "Bot";

export type DataFormat = {
  description: string;
  columns: { name: string; role: string }[];
  rows: string[][];
};

export type Example = {
  code: string;
  // Runs after the section setup, not shown.
  hiddenSetup: string;
  // Prerendered SVG shown until Python has run, null for examples that draw no chart.
  preview: string | null;
  darkPreview: string | null;
};

export type PlotSectionData = {
  title: string;
  icon: IconName;
  dataFormats: DataFormat[];
  // Shown in the section and run before each of its examples, after the global setup.
  setup: SetupCell[];
  examples: Example[];
  homeExamples: Example[];
};

export function sectionId(title: string): string {
  return title.toLowerCase().replace(/\s+/g, "-");
}

// cardPreview is the gallery image without title, preview the full chart for the modal. dark* are the dark_mode=True versions.
export type HomeChart = {
  setup: string;
  code: string;
  title: string;
  subtitle: string | null;
  preview: string;
  darkPreview: string;
  cardPreview: string;
  darkCardPreview: string;
  section: string;
  sectionIcon: IconName;
  category: string;
};

export type Category = {
  title: string;
  icon: IconName;
  sections: PlotSectionData[];
};
