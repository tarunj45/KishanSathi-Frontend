import { Suspense } from "react";

import { CommunityHub } from "@/components/community/community-hub";

// `CommunityHub` reads `?post=<id>` via useSearchParams, which needs a
// Suspense boundary for the app router to prerender this route.
export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-6xl flex-col gap-4">
          <div className="h-36 animate-pulse rounded-3xl border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <CommunityHub />
    </Suspense>
  );
}
