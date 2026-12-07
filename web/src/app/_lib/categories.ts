import type { Category, DataFormat, Example, IconName, PlotSectionData } from "@/lib/sections";
// Relative with extension: scripts/build-previews.mjs imports this file with plain Node, which knows no "@/" alias.
import { exampleSetup, withDarkMode } from "../../lib/exampleSetup.ts";
import { BAR_COUNTED, BAR_VALUES, HISTOGRAM, PIE } from "./dataFormats.ts";
import { LINE, SCATTER, TIME_DATES, TIME_VALUES } from "./xyDataFormats.ts";
import { parseExamples, previewPath } from "./exampleFiles.ts";

// Sections without a data format are tools: they draw no chart to prerender.
// Takes the global setup so it is read and parsed once per getCategories call, not once per section.
const sectionBuilder =
  (globalSetup: string) =>
  (title: string, icon: IconName, file: string, ...dataFormats: DataFormat[]): PlotSectionData => {
    const { setup, examples, homeExamples } = parseExamples(file);
    if (dataFormats.length === 0) return { title, icon, dataFormats, setup, examples, homeExamples };
    const withPreview = (example: Example) => {
      const code = `${exampleSetup(globalSetup, setup, example)}\n${example.code}`;
      return { ...example, preview: previewPath(code), darkPreview: previewPath(withDarkMode(code, true)) };
    };
    return {
      title,
      icon,
      dataFormats,
      setup,
      examples: examples.map(withPreview),
      homeExamples: homeExamples.map(withPreview),
    };
  };

export function getCategories(): Category[] {
  const section = sectionBuilder(getGlobalSetup());
  const barCharts = [
    section("Barplots", "ChartBarBig", "bar.py", BAR_COUNTED, BAR_VALUES),
    section("Histograms", "ChartArea", "histogram.py", HISTOGRAM),
  ];
  const pieCharts = [section("Pie charts", "ChartPie", "piechart.py", PIE)];
  const lineCharts = [
    section("Time plots", "ChartLine", "time.py", TIME_VALUES, TIME_DATES),
    section("Line plots", "ChartSpline", "line.py", LINE),
  ];
  const scatterCharts = [section("Scatter plots", "ChartScatter", "scatter.py", SCATTER)];
  const tools = [
    section("Number formatting", "Hash", "number_format.py"),
    section("Statistics", "Sigma", "stats.py"),
    section("DB2 connection", "Database", "sql.py"),
    section("Claude plugin", "Bot", "claude_plugin.py"),
  ];
  return [
    { title: "Bar charts", icon: "ChartColumn", sections: barCharts },
    { title: "Pie charts", icon: "ChartPie", sections: pieCharts },
    { title: "Line charts", icon: "ChartLine", sections: lineCharts },
    { title: "Scatter plots", icon: "ChartScatter", sections: scatterCharts },
    { title: "Tools", icon: "Wrench", sections: tools },
  ];
}

// Titles and icons only: Nav is a client component, so full categories would ship every example to the browser.
export function getNavCategories() {
  return getCategories().map(({ title, icon, sections }) => ({
    title,
    icon,
    sections: sections.map((section) => ({ title: section.title, icon: section.icon })),
  }));
}

export function getSetup() {
  return parseExamples("setup.py").setup;
}

export function getGlobalSetup() {
  return getSetup()
    .map((cell) => cell.code)
    .join("\n\n");
}
