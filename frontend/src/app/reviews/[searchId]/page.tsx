import { ReviewWorkspace } from "@/components/review-workspace";

export default async function ReviewPage({ params }: { params: Promise<{ searchId: string }> }) {
  const { searchId } = await params;
  return <ReviewWorkspace key={searchId} searchId={searchId} />;
}
