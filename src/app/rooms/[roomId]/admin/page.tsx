import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminRoomPage({
  params,
  searchParams
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { roomId } = await params;
  const { token = "" } = await searchParams;

  redirect(`/rooms/${roomId}?token=${encodeURIComponent(token)}`);
}
