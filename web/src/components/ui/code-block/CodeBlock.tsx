"use client";

import { useMemo, type KeyboardEvent } from "react";
import CodeMirror, { EditorSelection, keymap, Prec, type EditorView, type Extension } from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { oneDarkTheme } from "@codemirror/theme-one-dark";
import { tags } from "@lezer/highlight";
import CopyButton from "@/components/ui/copy-button/CopyButton";
import { colorSwatches } from "@/components/ui/code-block/colorSwatches";

// oneDark editor chrome in dark mode, default chrome in light; syntax colors come from --code-* tokens in colors.css.
const highlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--code-keyword)" },
  { tag: [tags.name, tags.propertyName], color: "var(--code-name)" },
  { tag: [tags.function(tags.variableName), tags.labelName], color: "var(--code-function)" },
  {
    tag: [
      tags.constant(tags.name),
      tags.standard(tags.name),
      tags.atom,
      tags.bool,
      tags.number,
      tags.special(tags.variableName),
    ],
    color: "var(--code-constant)",
  },
  { tag: [tags.definition(tags.name), tags.separator, tags.punctuation], color: "var(--text-code)" },
  { tag: [tags.typeName, tags.className, tags.self, tags.namespace], color: "var(--code-class)" },
  { tag: [tags.operator, tags.operatorKeyword, tags.escape, tags.special(tags.string)], color: "var(--code-operator)" },
  { tag: tags.string, color: "var(--code-string)" },
  { tag: [tags.meta, tags.comment], color: "var(--code-comment)" },
]);

const lightTheme = syntaxHighlighting(highlightStyle);
const darkTheme = [oneDarkTheme, lightTheme];

// Python's smart indent re-aligns inside parens; users expect Enter to copy the line's own indent.
const keepIndentOnEnter = Prec.high(
  keymap.of([
    {
      key: "Enter",
      run: ({ state, dispatch }) => {
        const changes = state.changeByRange((range) => {
          const insert = "\n" + /^\s*/.exec(state.doc.lineAt(range.from).text)![0];
          return {
            changes: { from: range.from, to: range.to, insert },
            range: EditorSelection.cursor(range.from + insert.length),
          };
        });
        dispatch(state.update(changes, { scrollIntoView: true, userEvent: "input" }));
        return true;
      },
    },
  ]),
);

const NO_EXTENSIONS: Extension[] = [];

type Props = {
  value: string;
  onChange?: (value: string) => void;
  // Called with the editor's code on Mod-Enter.
  onRun?: (value: string) => void;
  extensions?: Extension[];
  dark: boolean;
};

// Read-only unless onChange is given.
export default function CodeBlock({ value, onChange, onRun, extensions = NO_EXTENSIONS, dark }: Props) {
  const editable = Boolean(onChange);
  const allExtensions = useMemo(
    () => [python(), ...(editable ? [colorSwatches, keepIndentOnEnter] : []), ...extensions],
    [editable, extensions],
  );
  // Capture phase runs before CodeMirror's own Mod-Enter (insertBlankLine); value is controlled, so it is current.
  const runOnModEnter = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onRun || e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    e.stopPropagation();
    onRun(value);
  };
  return (
    <div className="code-block copyable" onKeyDownCapture={runOnModEnter}>
      <CodeMirror
        value={value}
        onChange={onChange}
        editable={editable}
        readOnly={!editable}
        theme={dark ? darkTheme : lightTheme}
        extensions={allExtensions}
        height="100%"
      />
      <CopyButton copy={() => navigator.clipboard.writeText(value)} />
    </div>
  );
}
