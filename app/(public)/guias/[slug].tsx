import { useLocalSearchParams } from "expo-router";
import GuidePage from "@/components/guides/GuidePage";
import { editorialGuides } from "@/lib/seo/pages";
export function generateStaticParams() {
  return editorialGuides
    .filter((g) => g.language === "es")
    .map((g) => ({ slug: g.path.split("/").pop()! }));
}
export default function Page() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <GuidePage slug={slug} language="es" />;
}
