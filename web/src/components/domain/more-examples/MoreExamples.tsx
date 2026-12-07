import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import SectionIcon from "@/components/domain/section-icon/SectionIcon";
import type { IconName } from "@/lib/sections";

type Props = { icon: IconName; count: number; expanded: boolean; children: ReactNode };

export default function MoreExamples({ icon, count, expanded, children }: Props) {
  if (expanded) return <div className="more-examples">{children}</div>;
  return (
    <details className="more-examples">
      <summary>
        <span className="more-examples-button">
          <SectionIcon icon={icon} />
          <span className="more-examples-closed">
            {count} more {count === 1 ? "example" : "examples"}
          </span>
          <span className="more-examples-open">Hide examples</span>
          <ChevronDown size="1em" className="more-examples-chevron" aria-hidden />
        </span>
      </summary>
      {children}
    </details>
  );
}
