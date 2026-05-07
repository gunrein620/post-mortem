"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useRetroSocket } from "@/lib/use-retro-socket";
import { Button, SecondaryButton, StatusPill, TextInput } from "@/components/ui";

export function HomeClient() {
  const router = useRouter();
  const { status, room, adminToken, error, send } = useRetroSocket();
  const [title, setTitle] = useState("");
  const [teamName, setTeamName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [nickname, setNickname] = useState("");

  useEffect(() => {
    if (room && adminToken) {
      router.push(`/rooms/${room.id}/admin?token=${encodeURIComponent(adminToken)}`);
    }
  }, [adminToken, room, router]);

  function createRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send({ type: "create_room", title, teamName });
  }

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedRoomId = roomId.trim().toUpperCase();
    const normalizedNickname = nickname.trim();

    if (!normalizedRoomId || !normalizedNickname) return;

    router.push(
      `/rooms/${normalizedRoomId}/write?nickname=${encodeURIComponent(normalizedNickname)}`
    );
  }

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
            Raspberry Pi realtime board
          </div>
          <div className="space-y-5">
            <h1 className="max-w-2xl text-balance text-5xl font-black tracking-normal text-slate-950 sm:text-6xl">
              팀 회고를 포스트잇처럼 바로 붙이고 정리해요.
            </h1>
            <p className="max-w-xl text-lg font-medium leading-8 text-slate-600">
              같은 와이파이에서 같은 주소로 접속하면, 라즈베리파이 한 대가 실시간 보드가 됩니다.
              저장 없이 가볍게 열고 회고가 끝나면 깔끔하게 사라져요.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <StatusPill tone={status === "open" ? "green" : "gray"}>
              {status === "open" ? "서버 연결됨" : "연결 중"}
            </StatusPill>
            <StatusPill>DB 없음</StatusPill>
            <StatusPill>WebSocket</StatusPill>
          </div>
        </div>

        <div className="grid gap-4">
            <form className="soft-card rounded-2xl p-5" onSubmit={createRoom}>
              <div className="mb-5">
                <h2 className="text-xl font-black text-slate-950">회고방 만들기</h2>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  진행자 보드가 열리고 방 코드가 표시됩니다.
                </p>
              </div>
              <div className="space-y-3">
                <TextInput
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="회고 제목"
                  required
                />
                <TextInput
                  value={teamName}
                  onChange={(event) => setTeamName(event.target.value)}
                  placeholder="팀명"
                  required
                />
                <Button className="w-full" disabled={status !== "open"}>
                  방 생성
                </Button>
              </div>
            </form>

            <form className="soft-card rounded-2xl p-5" onSubmit={joinRoom}>
              <div className="mb-5">
                <h2 className="text-xl font-black text-slate-950">방 코드로 입장</h2>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  포스트잇은 카테고리 없이 먼저 작성합니다.
                </p>
              </div>
              <div className="space-y-3">
                <TextInput
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value.toUpperCase())}
                  placeholder="ROOM 코드"
                  required
                />
                <TextInput
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder="닉네임"
                  required
                />
                <SecondaryButton className="w-full" type="submit">
                  참여자로 입장
                </SecondaryButton>
              </div>
            </form>

            {error && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
                {error}
              </div>
            )}
        </div>
      </section>
    </main>
  );
}
