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
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { ALL_CATEGORIES, CATEGORIES, getCategoryMeta, UNCATEGORIZED } from "@/lib/categories";
import type { Category, Note } from "@/lib/types";
import { useRetroSocket } from "@/lib/use-retro-socket";
import { StickyNote } from "@/components/sticky-note";
import {
  Button,
  SecondaryButton,
  SecondaryLink,
  StatusPill,
  TextArea,
  TextInput
} from "@/components/ui";

const SUMMARY_SECTIONS: { category: Category; heading: string }[] = [
  { category: "went_well", heading: "좋았던 점" },
  { category: "could_be_better", heading: "아쉬운 점" },
  { category: "learned", heading: "배운 점" },
  { category: "try_next", heading: "다음에 시도" }
];

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && ALL_CATEGORIES.some((item) => item.id === value);
}

function normalizeSummaryLine(content: string) {
  return content.replace(/\s+/g, " ").trim();
}

function fallbackCopyToClipboard(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

async function copyTextToClipboard(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      fallbackCopyToClipboard(text);
    }
  } catch {
    fallbackCopyToClipboard(text);
  }
}

function BoardColumn({
  category,
  notes,
  activeOver,
  canDrag,
  canManage,
  canAdd,
  onLike,
  onEdit,
  onDelete,
  onAdd
}: {
  category: Category;
  notes: Note[];
  activeOver: Category | null;
  canDrag: boolean;
  canManage: boolean;
  canAdd?: boolean;
  onLike: (note: Note) => void;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onAdd?: () => void;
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
      className={`min-h-[34rem] rounded-2xl border p-4 transition ${meta.columnClass} ${
        highlighted ? `ring-4 ${meta.ringClass}` : ""
      }`}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-950">{meta.label}</h2>
          <p className="mt-2 text-xs font-bold leading-5 text-slate-500">{meta.description}</p>
        </div>
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-black text-slate-600 shadow-sm">
          {notes.length}
        </span>
      </div>

      {onAdd && (
        <Button
          className="mb-4 h-11 w-full rounded-xl"
          disabled={!canAdd}
          onClick={onAdd}
          type="button"
        >
          추가하기
        </Button>
      )}

      <div className="grid gap-4">
        {notes.map((note) => (
          <StickyNote
            key={note.id}
            note={note}
            draggable={canDrag}
            onLike={onLike}
            onEdit={canManage ? onEdit : undefined}
            onDelete={canManage ? onDelete : undefined}
          />
        ))}
        {notes.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white/55 p-7 text-center text-sm font-bold text-slate-400">
            비어있음
          </div>
        )}
      </div>
    </section>
  );
}

function MarkdownSummaryCard({ markdown }: { markdown: string }) {
  const [copied, setCopied] = useState(false);

  async function copyMarkdown() {
    await copyTextToClipboard(markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <section className="soft-card mt-5 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-black text-blue-600">Markdown</p>
          <h2 className="mt-1 text-2xl font-black text-slate-950">회고 요약</h2>
          <p className="mt-2 text-sm font-bold leading-6 text-slate-500">
            분류된 포스트잇 내용이 바로 반영됩니다.
          </p>
        </div>
        <Button className="h-10 px-4" onClick={copyMarkdown} type="button">
          {copied ? "복사됨" : "복사"}
        </Button>
      </div>

      <pre className="mt-5 max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm font-bold leading-7 text-slate-700">
        {markdown}
      </pre>
    </section>
  );
}

function NicknameDialog({
  roomId,
  nicknameInput,
  onNicknameChange,
  onSubmit
}: {
  roomId: string;
  nicknameInput: string;
  onNicknameChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-5 backdrop-blur-sm">
      <form className="soft-card w-full max-w-md rounded-2xl p-6" onSubmit={onSubmit}>
        <p className="text-sm font-black text-blue-600">방 코드 {roomId.toUpperCase()}</p>
        <h1 className="mt-2 text-2xl font-black text-slate-950">닉네임으로 입장</h1>
        <p className="mt-2 text-sm font-bold leading-6 text-slate-500">
          같은 보드에 들어와서 포스트잇을 추가하고 공감할 수 있습니다.
        </p>
        <div className="mt-6 space-y-3">
          <TextInput
            autoFocus
            value={nicknameInput}
            onChange={(event) => onNicknameChange(event.target.value)}
            placeholder="닉네임"
            required
          />
          <Button className="w-full">입장</Button>
        </div>
      </form>
    </div>
  );
}

function AddNoteDialog({
  authorName,
  content,
  onContentChange,
  onClose,
  onSubmit
}: {
  authorName: string;
  content: string;
  onContentChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-5 backdrop-blur-sm">
      <form className="soft-card w-full max-w-lg rounded-2xl p-6" onSubmit={onSubmit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-black text-blue-600">@{authorName}</p>
            <h2 className="mt-2 text-2xl font-black text-slate-950">포스트잇 추가</h2>
          </div>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-lg font-black text-slate-500 transition hover:bg-slate-200"
            onClick={onClose}
            type="button"
            aria-label="닫기"
          >
            x
          </button>
        </div>

        <TextArea
          autoFocus
          className="mt-5"
          value={content}
          onChange={(event) => onContentChange(event.target.value)}
          placeholder="카테고리는 나중에 진행자가 정리해요. 지금은 자유롭게 적어주세요."
          maxLength={260}
          required
        />
        <div className="mt-4 flex justify-end gap-2">
          <SecondaryButton onClick={onClose} type="button">
            취소
          </SecondaryButton>
          <Button>추가하기</Button>
        </div>
      </form>
    </div>
  );
}

export function RoomBoardClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const initialNickname = searchParams.get("nickname") ?? "";
  const [nickname, setNickname] = useState(initialNickname.trim());
  const [nicknameInput, setNicknameInput] = useState(initialNickname.trim());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [content, setContent] = useState("");
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [overCategory, setOverCategory] = useState<Category | null>(null);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const displayName = nickname;
  const { room, status, connectedCount, participants, isAdmin, error, send } = useRetroSocket({
    roomId: nickname ? roomId : undefined,
    adminToken: token,
    nickname
  });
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

  const markdownSummary = useMemo(() => {
    const lines = ["[회고요약]"];

    for (const section of SUMMARY_SECTIONS) {
      lines.push(`**${section.heading}**`);

      for (const note of notesByCategory.get(section.category) ?? []) {
        const contentLine = normalizeSummaryLine(note.content);
        if (contentLine) {
          lines.push(`  - ${contentLine}`);
        }
      }

      lines.push("");
    }

    return lines.join("\n").trimEnd();
  }, [notesByCategory]);

  function submitNickname(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = nicknameInput.trim();
    if (!value) return;

    setNickname(value);

    const params = new URLSearchParams();
    if (token) {
      params.set("token", token);
    }
    params.set("nickname", value);

    router.replace(`/rooms/${roomId}?${params.toString()}`);
  }

  async function copyRoomCode() {
    await copyTextToClipboard(roomId.toUpperCase());
    setCopiedRoomCode(true);
    window.setTimeout(() => setCopiedRoomCode(false), 1400);
  }

  async function copyInviteLink() {
    await copyTextToClipboard(`${window.location.origin}/rooms/${roomId.toUpperCase()}`);
    setCopiedInviteLink(true);
    window.setTimeout(() => setCopiedInviteLink(false), 1400);
  }

  function createNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!displayName || !content.trim()) return;

    const ok = send({
      type: "create_note",
      roomId,
      authorName: displayName,
      content
    });

    if (ok) {
      setContent("");
      setIsAddOpen(false);
    }
  }

  function onDragStart(event: DragStartEvent) {
    if (!isAdmin) return;
    const note = event.active.data.current?.note as Note | undefined;
    if (note) {
      setActiveNote(note);
      setOverCategory(note.category);
    }
  }

  function onDragOver(event: DragOverEvent) {
    if (!isAdmin) return;
    const category = event.over?.data.current?.category ?? event.over?.id;
    setOverCategory(isCategory(category) ? category : null);
  }

  function onDragEnd(event: DragEndEvent) {
    if (!isAdmin) return;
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
    const nextContent = window.prompt("포스트잇 수정", note.content);
    if (!nextContent?.trim()) return;

    send({
      type: "update_note",
      roomId,
      noteId: note.id,
      content: nextContent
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

  const needsNickname = !nickname;

  return (
    <main className="min-h-screen px-5 py-5 sm:px-7">
      <div className="mx-auto max-w-[118rem]">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-black text-blue-600">{room?.teamName ?? "팀 회고"}</p>
            <h1 className="mt-2 text-4xl font-black text-slate-950 sm:text-5xl">
              {room?.title ?? "회고방 연결 중"}
            </h1>
            <div className="mt-4 flex flex-col items-start gap-2">
              <SecondaryButton
                className="h-9 !border-orange-200 !bg-orange-50 px-4 text-sm !text-orange-700 hover:!bg-orange-100"
                onClick={copyInviteLink}
                type="button"
              >
                {copiedInviteLink ? "복사됨" : "입장 링크 복사"}
              </SecondaryButton>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-black text-slate-500">
                  방 코드 {roomId.toUpperCase()}
                </p>
                <SecondaryButton
                  className="h-8 !border-lime-200 !bg-lime-50 px-3 text-xs !text-lime-700 hover:!bg-lime-100"
                  onClick={copyRoomCode}
                  type="button"
                >
                  {copiedRoomCode ? "복사됨" : "방 코드 복사"}
                </SecondaryButton>
              </div>
            </div>
          </div>

          <div className="flex max-w-xl flex-col items-end gap-3 pt-2">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <StatusPill tone={status === "open" ? "green" : "gray"}>
                {connectedCount}명 접속
              </StatusPill>
              <StatusPill tone={isAdmin ? "blue" : "gray"}>
                {isAdmin ? "진행자" : displayName || "참여자"}
              </StatusPill>
              {isAdmin && (
                <SecondaryLink
                  href={`/rooms/${roomId}/summary?token=${encodeURIComponent(
                    token
                  )}&nickname=${encodeURIComponent(nickname)}`}
                >
                  정리 화면
                </SecondaryLink>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {participants.length > 0 ? (
                participants.map((participant, index) => (
                  <span
                    key={`${participant.nickname}-${index}`}
                    className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-bold ${
                      participant.isAdmin
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {participant.nickname}
                  </span>
                ))
              ) : (
                <span className="text-xs font-bold text-slate-400">입장 대기 중</span>
              )}
            </div>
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
          <div className="paper-wall overflow-x-auto rounded-3xl border border-slate-200 p-5 shadow-[0_24px_70px_rgba(25,31,40,0.08)]">
            <div className="grid min-w-[88rem] grid-cols-5 gap-4">
              <BoardColumn
                category={UNCATEGORIZED.id}
                notes={notesByCategory.get(UNCATEGORIZED.id) ?? []}
                activeOver={overCategory}
                canDrag={isAdmin}
                canManage={isAdmin}
                canAdd={!!room && status === "open" && !needsNickname}
                onLike={(note) => send({ type: "like_note", roomId, noteId: note.id })}
                onEdit={editNote}
                onDelete={deleteNote}
                onAdd={() => setIsAddOpen(true)}
              />
              {CATEGORIES.map((category) => (
                <BoardColumn
                  key={category.id}
                  category={category.id}
                  notes={notesByCategory.get(category.id) ?? []}
                  activeOver={overCategory}
                  canDrag={isAdmin}
                  canManage={isAdmin}
                  onLike={(note) => send({ type: "like_note", roomId, noteId: note.id })}
                  onEdit={editNote}
                  onDelete={deleteNote}
                />
              ))}
            </div>
          </div>

          <DragOverlay>
            {activeNote ? (
              <div className="w-64">
                <StickyNote note={activeNote} previewCategory={overCategory ?? activeNote.category} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        <MarkdownSummaryCard markdown={markdownSummary} />
      </div>

      {needsNickname && (
        <NicknameDialog
          roomId={roomId}
          nicknameInput={nicknameInput}
          onNicknameChange={setNicknameInput}
          onSubmit={submitNickname}
        />
      )}
      {isAddOpen && displayName && (
        <AddNoteDialog
          authorName={displayName}
          content={content}
          onContentChange={setContent}
          onClose={() => setIsAddOpen(false)}
          onSubmit={createNote}
        />
      )}
    </main>
  );
}
