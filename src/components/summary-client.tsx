"use client";

import { FormEvent, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { useRetroSocket } from "@/lib/use-retro-socket";
import type { ActionItem } from "@/lib/types";
import { Button, SecondaryButton, SecondaryLink, StatusPill, TextInput } from "@/components/ui";

export function SummaryClient({ roomId }: { roomId: string }) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const nickname = searchParams.get("nickname") ?? "";
  const { room, connectedCount, error, send } = useRetroSocket({
    roomId,
    adminToken: token,
    nickname
  });
  const [content, setContent] = useState("");
  const [owner, setOwner] = useState("");

  const sortedNotes = useMemo(() => {
    return CATEGORIES.map((category) => ({
      ...category,
      notes: [...(room?.notes.filter((note) => note.category === category.id) ?? [])].sort(
        (a, b) => b.likes - a.likes
      )
    }));
  }, [room?.notes]);

  function createActionItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;

    const ok = send({
      type: "create_action_item",
      roomId,
      content,
      owner
    });

    if (ok) {
      setContent("");
      setOwner("");
    }
  }

  function editActionItem(item: ActionItem) {
    const nextContent = window.prompt("액션 아이템 수정", item.content);
    if (!nextContent?.trim()) return;

    const nextOwner = window.prompt("담당자", item.owner) ?? item.owner;

    send({
      type: "update_action_item",
      roomId,
      actionItemId: item.id,
      content: nextContent,
      owner: nextOwner
    });
  }

  function deleteActionItem(item: ActionItem) {
    if (!window.confirm("이 액션 아이템을 삭제할까요?")) return;

    send({
      type: "delete_action_item",
      roomId,
      actionItemId: item.id
    });
  }

  return (
    <main className="min-h-screen px-5 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-black text-blue-600">{room?.teamName ?? "팀 회고"}</p>
            <h1 className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">
              {room?.title ?? "정리 화면"}
            </h1>
            <p className="mt-2 text-sm font-bold text-slate-500">방 코드 {roomId.toUpperCase()}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill tone="green">{connectedCount}명 접속</StatusPill>
            <SecondaryLink
              href={`/rooms/${roomId}?token=${encodeURIComponent(
                token
              )}&nickname=${encodeURIComponent(nickname)}`}
            >
              보드로
            </SecondaryLink>
          </div>
        </header>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            {error}
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-2">
          {sortedNotes.map((category) => (
            <article
              key={category.id}
              className={`rounded-2xl border p-5 ${category.columnClass}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-slate-950">{category.label}</h2>
                  <p className="mt-1 text-xs font-bold text-slate-500">공감 많은 순</p>
                </div>
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-black text-slate-600">
                  {category.notes.length}
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {category.notes.map((note) => (
                  <div
                    key={note.id}
                    className={`rounded-xl border p-4 ${category.noteClass}`}
                  >
                    <p className="whitespace-pre-wrap break-words text-[15px] font-bold leading-6">
                      {note.content}
                    </p>
                    <div className="mt-4 flex justify-between gap-3 text-xs font-black opacity-70">
                      <span>@{note.authorName}</span>
                      <span>{note.likes} 공감</span>
                    </div>
                  </div>
                ))}
                {category.notes.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white/60 p-6 text-center text-sm font-bold text-slate-400">
                    아직 없음
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>

        <section className="soft-card mt-6 rounded-2xl p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-2xl font-black text-slate-950">최종 액션 아이템</h2>
            <p className="mt-1 text-sm font-bold text-slate-500">
              회고에서 바로 다음 행동으로 가져갈 항목입니다.
            </p>
          </div>
          <form className="grid gap-3 md:grid-cols-[1fr_14rem_auto]" onSubmit={createActionItem}>
            <TextInput
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="액션 아이템"
              required
            />
            <TextInput
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              placeholder="담당자"
            />
            <Button>추가</Button>
          </form>
          <div className="mt-5 grid gap-3">
            {room?.actionItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3"
              >
                <div>
                  <p className="font-black text-slate-950">{item.content}</p>
                  <p className="mt-1 text-xs font-bold text-slate-500">
                    {item.owner ? `담당 ${item.owner}` : "담당자 미정"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <SecondaryButton onClick={() => editActionItem(item)} type="button">
                    수정
                  </SecondaryButton>
                  <SecondaryButton onClick={() => deleteActionItem(item)} type="button">
                    삭제
                  </SecondaryButton>
                </div>
              </div>
            ))}
            {(!room || room.actionItems.length === 0) && (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm font-bold text-slate-400">
                아직 액션 아이템이 없습니다.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
