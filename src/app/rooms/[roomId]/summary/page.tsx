import { SummaryClient } from "@/components/summary-client";

export const dynamic = "force-dynamic";

export default async function SummaryPage({
  params
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;

  return <SummaryClient roomId={roomId} />;
}
