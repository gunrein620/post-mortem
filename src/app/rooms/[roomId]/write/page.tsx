import { WriteRoomClient } from "@/components/write-room-client";

export const dynamic = "force-dynamic";

export default async function WriteRoomPage({
  params
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;

  return <WriteRoomClient roomId={roomId} />;
}
