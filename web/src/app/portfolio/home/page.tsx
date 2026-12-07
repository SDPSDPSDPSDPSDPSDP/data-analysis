import type { Metadata } from "next";
import HomeGallery from "@/components/domain/home-gallery/HomeGallery";
import { getNavCategories } from "@/app/_lib/categories";
import { getHomeCharts } from "@/app/_lib/homeCharts";
import { HOME_PINNED, getPinnedCharts } from "../_lib/pinned";
import DemoCursor from "./DemoCursor";
import "@/styles/portfolio.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PortfolioHome() {
  const charts = getHomeCharts();
  return (
    <div className="portfolio-home">
      <HomeGallery categories={getNavCategories()} charts={charts} pinned={getPinnedCharts(charts, HOME_PINNED)} />
      <DemoCursor />
    </div>
  );
}
