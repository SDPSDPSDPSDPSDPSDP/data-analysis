import dynamic from "next/dynamic";
import CodeBlock from "@/components/ui/code-block/CodeBlock";
import DataFormatTable from "@/components/ui/data-format-table/DataFormatTable";
import TerminalBlock from "@/components/ui/terminal-block/TerminalBlock";
import MoreExamples from "@/components/domain/more-examples/MoreExamples";
import RunnableCode from "@/components/domain/runnable-code/RunnableCode";
import { exampleSetup } from "@/lib/exampleSetup";
import { useDarkMode } from "@/lib/darkMode";
import { sectionId, type DataFormat, type Example, type PlotSectionData, type SetupCell } from "@/lib/sections";

// Only the Tools page shows a skill; keeps react-markdown out of every other page bundle.
const SkillViewer = dynamic(() => import("@/components/domain/skill-viewer/SkillViewer"));

function SetupCellBody({ cell, dark }: { cell: SetupCell; dark: boolean }) {
  if (cell.kind === "skill") return <SkillViewer skill={cell.skill} dark={dark} />;
  if (cell.kind === "terminal") {
    const chart = cell.chart && (dark ? cell.chart.dark : cell.chart.light);
    return <TerminalBlock transcript={cell.code} chart={chart} />;
  }
  return <CodeBlock value={cell.code} dark={dark} />;
}

function SetupCells({ setup, dark }: { setup: SetupCell[]; dark: boolean }) {
  return setup.map((cell, i) => (
    <section key={i} className="setup-cell">
      {cell.explanation && <p>{cell.explanation}</p>}
      <SetupCellBody cell={cell} dark={dark} />
    </section>
  ));
}

function DataFormats({ dataFormats }: { dataFormats: DataFormat[] }) {
  return dataFormats.map((dataFormat, k) => (
    <div key={k} className="setup-cell">
      <p>{dataFormat.description}</p>
      <DataFormatTable columns={dataFormat.columns} rows={dataFormat.rows} />
    </div>
  ));
}

type Props = PlotSectionData & {
  globalSetup: string;
  // Only section of its category: takes the category's heading level instead.
  standalone: boolean;
  expanded: boolean;
};

export default function PlotSection({
  title,
  icon,
  dataFormats,
  setup,
  examples,
  globalSetup,
  standalone,
  expanded,
}: Props) {
  const dark = useDarkMode();
  const runnable = (example: Example, key?: number) => (
    <RunnableCode
      key={key}
      title={title}
      initialCode={example.code}
      preview={example.preview && example.darkPreview ? { light: example.preview, dark: example.darkPreview } : null}
      setup={exampleSetup(globalSetup, setup, example)}
    />
  );
  const moreExamples = examples.slice(1).map((example, i) => runnable(example, i));
  const Heading = standalone ? "h2" : "h3";
  const SubHeading = standalone ? "h3" : "h4";
  const heading = (
    <>
      <Heading id={sectionId(title)}>{title}</Heading>
      <SetupCells setup={setup} dark={dark} />
    </>
  );
  // Tools: no data format, every example shown.
  if (dataFormats.length === 0) {
    return (
      <>
        {heading}
        <div className="tool-examples">{examples.map((example, i) => runnable(example, i))}</div>
      </>
    );
  }
  return (
    <>
      {heading}
      <section className="data-format">
        <div className="setup-cell">
          <SubHeading>{dataFormats.length > 1 ? "Data formats" : "Data format"}</SubHeading>
          <DataFormats dataFormats={dataFormats} />
        </div>
        <div className="setup-cell">
          <SubHeading>Example</SubHeading>
          {runnable(examples[0])}
        </div>
      </section>
      <MoreExamples icon={icon} count={examples.length - 1} expanded={expanded}>
        {moreExamples}
      </MoreExamples>
    </>
  );
}
