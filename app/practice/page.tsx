import { Suspense } from "react";
import PracticeClient from "./PracticeClient";
import { categories } from "../utils/static-data";

type PracticePageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

async function PracticePageContent({ searchParams }: PracticePageProps) {
  const params = await searchParams;
  const requestedCategory = Array.isArray(params.category)
    ? params.category[0]
    : params.category;
  const initialCategory = categories.includes(requestedCategory ?? "")
    ? requestedCategory!
    : "All Questions";

  return <PracticeClient initialCategory={initialCategory} />;
}

export default function PracticePage({ searchParams }: PracticePageProps) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-[#9993aa]" role="status">
          Loading practice questions…
        </p>
      }
    >
      <PracticePageContent searchParams={searchParams} />
    </Suspense>
  );
}
