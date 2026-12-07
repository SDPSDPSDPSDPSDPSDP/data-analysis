"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import IconButton from "@/components/ui/icon-button/IconButton";
import RunnableCode from "@/components/domain/runnable-code/RunnableCode";
import SectionIcon from "@/components/domain/section-icon/SectionIcon";
import { isModifiedClick } from "@/lib/isModifiedClick";
import type { IconName } from "@/lib/sections";

type Props = {
  title: string;
  setup: string;
  code: string;
  preview: { light: string; dark: string };
  // Card that opened the modal, the chart flies between it and its own spot.
  card: HTMLElement;
  // Full page with this chart's examples.
  href: string;
  // Section the chart belongs to, names the documentation button.
  section: { title: string; icon: IconName };
  // Chart starts flying back: its card shows again underneath so the two crossfade.
  onReturn: () => void;
  onClose: () => void;
};

// FLIP: figure laid out in place, CSS animates it between the card's rect and its own.
// Measuring while already flying would read the card's spot, not the target, so the flight is dropped first.
// Card measured each time: its hover growth from the click is gone by the time the chart flies back.
function aim(chart: HTMLElement, card: HTMLElement) {
  chart.classList.remove("flying");
  const origin = card.getBoundingClientRect();
  const target = chart.getBoundingClientRect();
  chart.style.setProperty("--fly-x", `${origin.left - target.left}px`);
  chart.style.setProperty("--fly-y", `${origin.top - target.top}px`);
  chart.style.setProperty("--fly-scale", `${origin.width / target.width}`);
  chart.classList.add("flying");
}

// Plain clicks animate the modal out first; modified clicks open a new tab and the modal stays.
function DocsLink({ href, section, onNavigate }: { href: string; section: Props["section"]; onNavigate: () => void }) {
  return (
    <Link
      href={href}
      className="chart-modal-docs"
      onClick={(event) => {
        if (isModifiedClick(event)) return;
        event.preventDefault();
        onNavigate();
      }}
    >
      <SectionIcon icon={section.icon} />
      <span className="chart-modal-docs-text">
        <span className="chart-modal-docs-eyebrow">Documentation</span>
        {section.title}
      </span>
    </Link>
  );
}

export default function ChartModal({ title, setup, code, preview, card, href, section, onReturn, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const figure = () => dialog.current!.querySelector<HTMLElement>(".output .chart")!;

  // Runs the closing animation (CSS picks it by `kind`), then `then` once the slowest part, the chart, is done.
  // Computed times are always in seconds; reduced motion drops the animation, so they read 0.
  function leave(kind: "to-card" | "to-docs", then: () => void) {
    const modal = dialog.current!;
    if (modal.classList.contains("closing")) return;
    if (kind === "to-card") {
      aim(figure(), card);
      onReturn();
    }
    modal.classList.add("closing", kind);
    const slowest = kind === "to-card" ? figure() : modal.querySelector(".output")!;
    const { animationDelay, animationDuration } = getComputedStyle(slowest);
    setTimeout(then, (parseFloat(animationDelay) + parseFloat(animationDuration)) * 1000);
  }

  const close = () => leave("to-card", () => dialog.current!.close());

  // Layout effect: figure must start at the card's spot before first paint.
  useLayoutEffect(() => {
    const modal = dialog.current!;
    if (!modal.open) modal.showModal();
    const chart = figure();
    // StrictMode runs this twice in dev, aim drops the first flight.
    aim(chart, card);
    // A close mid-flight reuses the class for the way back, it must stay on.
    const land = () => {
      if (!modal.classList.contains("closing")) chart.classList.remove("flying");
    };
    chart.addEventListener("animationend", land, { once: true });
  }, [card]);

  return (
    <dialog
      ref={dialog}
      className="chart-modal"
      aria-label={title}
      onClose={onClose}
      // Clicks on the backdrop land on the dialog itself.
      onClick={(event) => event.target === dialog.current && close()}
      // CodeMirror swallows Escape while the editor has focus, so the native cancel never fires.
      onKeyDown={(event) => event.key === "Escape" && close()}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="chart-modal-actions">
        <IconButton className="chart-modal-button" onClick={close} aria-label="Close">
          <X size="1em" />
        </IconButton>
      </div>
      <RunnableCode title={title} initialCode={code} setup={setup} preview={preview} />
      <DocsLink href={href} section={section} onNavigate={() => leave("to-docs", () => router.push(href))} />
    </dialog>
  );
}
