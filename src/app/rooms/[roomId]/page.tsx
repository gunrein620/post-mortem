import { RoomBoardClient } from "@/components/room-board-client";

export const dynamic = "force-dynamic";

export default async function RoomPage({
  params
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;

  return <RoomBoardClient roomId={roomId} />;
}
