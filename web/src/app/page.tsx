import HomeGallery from "@/components/domain/home-gallery/HomeGallery";
import { getNavCategories } from "@/app/_lib/categories";
import { getHomeCharts } from "@/app/_lib/homeCharts";

export default function Home() {
  return <HomeGallery categories={getNavCategories()} charts={getHomeCharts()} />;
}
