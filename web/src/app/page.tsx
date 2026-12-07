import HomeGallery from "@/components/domain/HomeGallery";
import { getCategories } from "@/app/_lib/categories";
import { getHomeCharts } from "@/app/_lib/homeCharts";

export default function Home() {
  return <HomeGallery categories={getCategories()} charts={getHomeCharts()} />;
}
