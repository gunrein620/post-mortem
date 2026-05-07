"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { StickyNote } from "@/components/sticky-note";
import { Button, SecondaryLink, StatusPill, TextArea, TextInput } from "@/components/ui";
import { useRetroSocket } from "@/lib/use-retro-socket";

export function WriteRoomClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialNickname = searchParams.get("nickname") ?? "";
  const [nicknameInput, setNicknameInput] = useState(initialNickname);
  const [content, setContent] = useState("");
  const nickname = initialNickname.trim();
  const { room, status, connectedCount, error, send } = useRetroSocket({
    roomId,
    nickname
  });

  const myNotes = useMemo(
    () => room?.notes.filter((note) => note.authorName === nickname) ?? [],
    [nickname, room?.notes]
  );

  function setNickname(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = nicknameInput.trim();
    if (value) {
      router.replace(`/rooms/${roomId}/write?nickname=${encodeURIComponent(value)}`);
    }
  }

  function createNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nickname || !content.trim()) return;

    const ok = send({
      type: "create_note",
      roomId,
      authorName: nickname,
      content
    });

    if (ok) setContent("");
  }

  if (!nickname) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <form className="soft-card w-full max-w-md rounded-2xl p-6" onSubmit={setNickname}>
          <h1 className="text-2xl font-black text-slate-950">닉네임 입력</h1>
          <p className="mt-2 text-sm font-medium text-slate-500">{roomId} 방에 참여합니다.</p>
          <div className="mt-6 space-y-3">
            <TextInput
              value={nicknameInput}
              onChange={(event) => setNicknameInput(event.target.value)}
              placeholder="닉네임"
              required
            />
            <Button className="w-full">입장</Button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-5 py-6 sm:px-8">
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[0.86fr_1.14fr]">
        <section className="soft-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-blue-600">{room?.teamName ?? "팀 회고"}</p>
              <h1 className="mt-1 text-3xl font-black text-slate-950">
                {room?.title ?? "회고방 연결 중"}
              </h1>
            </div>
            <StatusPill tone={status === "open" ? "green" : "gray"}>
              {connectedCount}명 접속
            </StatusPill>
          </div>

          <form className="mt-8 space-y-4" onSubmit={createNote}>
            <div className="rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-600">
              @{nickname}
            </div>
            <TextArea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="지금 떠오르는 회고를 자유롭게 적어주세요."
              maxLength={260}
              required
            />
            <Button className="w-full" disabled={!room || status !== "open"}>
              작성
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            <SecondaryLink href="/">홈</SecondaryLink>
          </div>

          {error && (
            <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
              {error}
            </div>
          )}
        </section>

        <section className="paper-wall min-h-[calc(100vh-3rem)] rounded-2xl border border-amber-100 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black text-amber-700">내가 작성한 포스트잇</p>
              <h2 className="text-2xl font-black text-slate-950">{myNotes.length}개</h2>
            </div>
            <StatusPill tone="gray">방 코드 {roomId.toUpperCase()}</StatusPill>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {myNotes.map((note) => (
              <StickyNote
                key={note.id}
                note={note}
                onLike={() => send({ type: "like_note", roomId, noteId: note.id })}
              />
            ))}
            {myNotes.length === 0 && (
              <div className="rounded-xl border border-dashed border-amber-200 bg-white/55 p-8 text-center text-sm font-bold text-slate-500">
                아직 붙인 포스트잇이 없습니다.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
