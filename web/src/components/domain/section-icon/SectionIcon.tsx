import {
  Bot,
  ChartArea,
  ChartBarBig,
  ChartColumn,
  ChartLine,
  ChartPie,
  ChartScatter,
  ChartSpline,
  Database,
  Hash,
  Sigma,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/sections";

const ICONS: Record<IconName, LucideIcon> = {
  ChartColumn,
  ChartBarBig,
  ChartArea,
  ChartPie,
  ChartLine,
  ChartSpline,
  ChartScatter,
  Wrench,
  Hash,
  Sigma,
  Database,
  Bot,
};

export default function SectionIcon({ icon }: { icon: IconName }) {
  const Icon = ICONS[icon];
  return <Icon size="1em" aria-hidden />;
}
