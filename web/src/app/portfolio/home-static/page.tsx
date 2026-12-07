import type { Metadata } from "next";
import HomeGallery from "@/components/domain/home-gallery/HomeGallery";
import { getNavCategories } from "@/app/_lib/categories";
import { getHomeCharts } from "@/app/_lib/homeCharts";
import { STILL_PINNED, getPinnedCharts } from "../_lib/pinned";
import "@/styles/portfolio.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Three full rows of --portfolio-still-columns.
const LIMIT = 15;

/** Gallery still only; the iframe frames /portfolio/home with its nav. */
export default function PortfolioHomeStatic() {
  const charts = getHomeCharts();
  return (
    <div className="portfolio-still">
      <HomeGallery
        categories={getNavCategories()}
        charts={charts}
        showNav={false}
        pinned={getPinnedCharts(charts, STILL_PINNED)}
        limit={LIMIT}
      />
    </div>
  );
}
