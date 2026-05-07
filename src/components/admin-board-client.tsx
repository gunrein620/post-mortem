"use client";

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ALL_CATEGORIES, CATEGORIES, getCategoryMeta, UNCATEGORIZED } from "@/lib/categories";
import type { Category, Note } from "@/lib/types";
import { useRetroSocket } from "@/lib/use-retro-socket";
import { StickyNote } from "@/components/sticky-note";
import { SecondaryLink, StatusPill } from "@/components/ui";

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && ALL_CATEGORIES.some((item) => item.id === value);
}

function BoardColumn({
  category,
  notes,
  activeOver,
  onEdit,
  onDelete
}: {
  category: Category;
  notes: Note[];
  activeOver: Category | null;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
}) {
  const meta = getCategoryMeta(category);
  const { setNodeRef, isOver } = useDroppable({
    id: category,
    data: { category }
  });
  const highlighted = isOver || activeOver === category;

  return (
    <section
      ref={setNodeRef}
      className={`min-h-[32rem] rounded-2xl border p-4 transition ${meta.columnClass} ${
        highlighted ? `ring-4 ${meta.ringClass}` : ""
      }`}
    >
      <div className="mb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-950">{meta.label}</h2>
            <p className="mt-1 text-xs font-bold leading-5 text-slate-500">{meta.description}</p>
          </div>
          <span className="rounded-full bg-white/75 px-2.5 py-1 text-xs font-black text-slate-600">
            {notes.length}
          </span>
        </div>
      </div>
      <div className="grid gap-4">
        {notes.map((note) => (
          <StickyNote
            key={note.id}
            note={note}
            draggable
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
        {notes.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white/55 p-6 text-center text-sm font-bold text-slate-400">
            비어있음
          </div>
        )}
      </div>
    </section>
  );
}

export function AdminBoardClient({ roomId }: { roomId: string }) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { room, status, connectedCount, isAdmin, error, send } = useRetroSocket({
    roomId,
    adminToken: token
  });
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [overCategory, setOverCategory] = useState<Category | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 }
    })
  );

  const notesByCategory = useMemo(() => {
    const groups = new Map<Category, Note[]>();
    for (const category of ALL_CATEGORIES) {
      groups.set(category.id, []);
    }

    for (const note of room?.notes ?? []) {
      groups.get(note.category)?.push(note);
    }

    return groups;
  }, [room?.notes]);

  function onDragStart(event: DragStartEvent) {
    const note = event.active.data.current?.note as Note | undefined;
    if (note) {
      setActiveNote(note);
      setOverCategory(note.category);
    }
  }

  function onDragOver(event: DragOverEvent) {
    const category = event.over?.data.current?.category ?? event.over?.id;
    setOverCategory(isCategory(category) ? category : null);
  }

  function onDragEnd(event: DragEndEvent) {
    const category = event.over?.data.current?.category ?? event.over?.id;
    const targetCategory = isCategory(category) ? category : null;
    const note = activeNote;

    setActiveNote(null);
    setOverCategory(null);

    if (!note || !targetCategory || note.category === targetCategory) return;

    send({
      type: "move_note",
      roomId,
      noteId: note.id,
      category: targetCategory
    });
  }

  function editNote(note: Note) {
    const content = window.prompt("포스트잇 수정", note.content);
    if (!content?.trim()) return;

    send({
      type: "update_note",
      roomId,
      noteId: note.id,
      content
    });
  }

  function deleteNote(note: Note) {
    if (!window.confirm("이 포스트잇을 삭제할까요?")) return;

    send({
      type: "delete_note",
      roomId,
      noteId: note.id
    });
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="soft-card max-w-md rounded-2xl p-6 text-center">
          <h1 className="text-2xl font-black text-slate-950">진행자 토큰이 필요합니다.</h1>
          <p className="mt-3 text-sm font-bold leading-6 text-slate-500">
            회고방을 생성한 브라우저에서 제공된 진행자 URL로 접속해주세요.
          </p>
          <SecondaryLink className="mt-6" href="/">
            홈으로
          </SecondaryLink>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-5 py-5 sm:px-7">
      <div className="mx-auto max-w-[96rem]">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-black text-blue-600">{room?.teamName ?? "팀 회고"}</p>
            <h1 className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">
              {room?.title ?? "회고방 연결 중"}
            </h1>
            <p className="mt-2 text-sm font-bold text-slate-500">방 코드 {roomId.toUpperCase()}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={status === "open" ? "green" : "gray"}>
              {connectedCount}명 접속
            </StatusPill>
            <StatusPill tone={isAdmin ? "blue" : "red"}>
              {isAdmin ? "진행자" : "권한 확인 중"}
            </StatusPill>
            <SecondaryLink href={`/rooms/${roomId}/summary?token=${encodeURIComponent(token)}`}>
              정리 화면
            </SecondaryLink>
          </div>
        </header>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            {error}
          </div>
        )}

        <DndContext
          sensors={sensors}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragCancel={() => {
            setActiveNote(null);
            setOverCategory(null);
          }}
          onDragEnd={onDragEnd}
        >
          <div className="paper-wall grid gap-4 rounded-3xl border border-slate-200 p-4 xl:grid-cols-[0.9fr_repeat(4,1fr)]">
            <BoardColumn
              category={UNCATEGORIZED.id}
              notes={notesByCategory.get(UNCATEGORIZED.id) ?? []}
              activeOver={overCategory}
              onEdit={editNote}
              onDelete={deleteNote}
            />
            {CATEGORIES.map((category) => (
              <BoardColumn
                key={category.id}
                category={category.id}
                notes={notesByCategory.get(category.id) ?? []}
                activeOver={overCategory}
                onEdit={editNote}
                onDelete={deleteNote}
              />
            ))}
          </div>
          <DragOverlay>
            {activeNote ? (
              <div className="w-64">
                <StickyNote note={activeNote} previewCategory={overCategory ?? activeNote.category} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </main>
  );
}
