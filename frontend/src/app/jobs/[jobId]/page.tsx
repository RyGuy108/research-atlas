import { ReviewWorkspace } from "@/components/review-workspace";

export default async function JobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <ReviewWorkspace jobId={jobId} key={jobId} />;
}
