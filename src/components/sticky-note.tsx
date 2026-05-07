"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { getCategoryMeta } from "@/lib/categories";
import type { Category, Note } from "@/lib/types";

type StickyNoteProps = {
  note: Note;
  previewCategory?: Category;
  draggable?: boolean;
  compact?: boolean;
  onLike?: (note: Note) => void;
  onEdit?: (note: Note) => void;
  onDelete?: (note: Note) => void;
};

export function StickyNote({ draggable = false, ...props }: StickyNoteProps) {
  if (draggable) {
    return <DraggableStickyNote {...props} />;
  }

  return <StickyNoteCard {...props} />;
}

function DraggableStickyNote(props: Omit<StickyNoteProps, "draggable">) {
  const { note } = props;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: note.id,
    data: { note }
  });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "opacity-30" : ""}
      {...listeners}
      {...attributes}
    >
      <StickyNoteCard {...props} />
    </div>
  );
}

function StickyNoteCard({
  note,
  previewCategory,
  compact = false,
  onLike,
  onEdit,
  onDelete
}: Omit<StickyNoteProps, "draggable">) {
  const category = previewCategory ?? note.category;
  const meta = getCategoryMeta(category);

  return (
    <article
      className={`note-shadow relative min-h-36 rounded-md border p-4 transition ${meta.noteClass} ${
        compact ? "min-h-28" : ""
      }`}
    >
      <div className="absolute left-1/2 top-2 h-2 w-10 -translate-x-1/2 rounded-full bg-white/45" />
      <p className="whitespace-pre-wrap break-words pt-3 text-[15px] font-semibold leading-6">
        {note.content}
      </p>
      <div className="mt-5 flex items-center justify-between gap-3 text-xs font-bold opacity-75">
        <span className="truncate">@{note.authorName}</span>
        <span>{note.likes} 공감</span>
      </div>
      {(onLike || onEdit || onDelete) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {onLike && (
            <button
              className="rounded-md bg-white/60 px-2.5 py-1 text-xs font-bold transition hover:bg-white"
              onClick={(event) => {
                event.stopPropagation();
                onLike(note);
              }}
              type="button"
            >
              공감
            </button>
          )}
          {onEdit && (
            <button
              className="rounded-md bg-white/60 px-2.5 py-1 text-xs font-bold transition hover:bg-white"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(note);
              }}
              type="button"
            >
              수정
            </button>
          )}
          {onDelete && (
            <button
              className="rounded-md bg-white/60 px-2.5 py-1 text-xs font-bold transition hover:bg-white"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(note);
              }}
              type="button"
            >
              삭제
            </button>
          )}
        </div>
      )}
    </article>
  );
}
