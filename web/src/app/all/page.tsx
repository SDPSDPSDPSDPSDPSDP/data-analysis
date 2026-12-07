import Nav from "@/components/domain/nav/Nav";
import Playground from "@/components/domain/playground/Playground";
import type { Metadata } from "next";
import { getCategories, getNavCategories, getSetup } from "@/app/_lib/categories";

export const metadata: Metadata = {
  title: "All examples",
  description: "Every shirin chart type with runnable Python examples.",
};

export default function All() {
  return (
    <>
      <Nav categories={getNavCategories()} />
      <Playground title="All examples" setup={getSetup()} categories={getCategories()} showSetup expanded={false} />
    </>
  );
}
