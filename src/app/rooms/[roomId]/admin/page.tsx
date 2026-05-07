import { AdminBoardClient } from "@/components/admin-board-client";

export const dynamic = "force-dynamic";

export default async function AdminRoomPage({
  params
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;

  return <AdminBoardClient roomId={roomId} />;
}
