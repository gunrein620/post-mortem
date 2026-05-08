import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function WriteRoomPage({
  params,
  searchParams
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ nickname?: string }>;
}) {
  const { roomId } = await params;
  const { nickname = "" } = await searchParams;

  redirect(`/rooms/${roomId}?nickname=${encodeURIComponent(nickname)}`);
}
