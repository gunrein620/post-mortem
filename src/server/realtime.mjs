import { randomUUID } from "node:crypto";
import { WebSocket } from "ws";

const CATEGORIES = new Set([
  "uncategorized",
  "went_well",
  "could_be_better",
  "learned",
  "try_next"
]);

/** @type {Map<string, {room: any, clients: Set<WebSocket>}>} */
const rooms = new Map();
/** @type {WeakMap<WebSocket, {roomId?: string, nickname?: string, isAdmin?: boolean}>} */
const sessions = new WeakMap();

const makeId = (prefix) =>
  `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 10)}`;

const now = () => new Date().toISOString();

function publicRoom(room) {
  return {
    id: room.id,
    title: room.title,
    teamName: room.teamName,
    createdAt: room.createdAt,
    notes: room.notes,
    actionItems: room.actionItems
  };
}

function send(ws, message) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function sendError(ws, message) {
  send(ws, { type: "error", message });
}

function getRoom(roomId) {
  return rooms.get(String(roomId || "").trim().toUpperCase());
}

function getParticipants(entry) {
  return [...entry.clients]
    .map((client) => sessions.get(client))
    .filter((session) => session?.nickname)
    .map((session) => ({
      nickname: session.nickname,
      isAdmin: Boolean(session.isAdmin)
    }));
}

function broadcastRoom(roomId) {
  const entry = getRoom(roomId);
  if (!entry) return;
  const participants = getParticipants(entry);

  const payload = {
    type: "room_state",
    room: publicRoom(entry.room),
    connectedCount: participants.length,
    participants
  };

  for (const client of entry.clients) {
    send(client, payload);
  }
}

function requireRoom(ws, roomId) {
  const entry = getRoom(roomId);
  if (!entry) {
    sendError(ws, "회고방을 찾을 수 없습니다.");
    return null;
  }
  return entry;
}

function requireAdmin(ws, room) {
  const token = sessions.get(ws)?.isAdmin;
  if (token) return true;

  sendError(ws, "진행자 권한이 필요합니다.");
  return false;
}

function createRoom(ws, payload) {
  const title = String(payload.title || "").trim();
  const teamName = String(payload.teamName || "").trim();

  if (!title || !teamName) {
    sendError(ws, "회고 제목과 팀명을 입력해주세요.");
    return;
  }

  const roomId = makeId("ROOM").replace("ROOM_", "").toUpperCase();
  const adminToken = makeId("ADMIN");
  const createdAt = now();
  const room = {
    id: roomId,
    title,
    teamName,
    adminToken,
    createdAt,
    notes: [],
    actionItems: []
  };

  rooms.set(roomId, {
    room,
    clients: new Set([ws])
  });
  sessions.set(ws, { roomId, isAdmin: true });

  send(ws, {
    type: "room_created",
    room: publicRoom(room),
    adminToken
  });
  broadcastRoom(roomId);
}

function joinRoom(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry) return;

  const nickname = String(payload.nickname || "").trim();
  const token = String(payload.adminToken || "").trim();
  const isAdmin = Boolean(token && token === entry.room.adminToken);

  if (!nickname) {
    sendError(ws, "닉네임을 입력해주세요.");
    return;
  }

  const previous = sessions.get(ws)?.roomId;
  if (previous && previous !== roomId) {
    getRoom(previous)?.clients.delete(ws);
    broadcastRoom(previous);
  }

  entry.clients.add(ws);
  sessions.set(ws, {
    roomId,
    nickname,
    isAdmin
  });
  const participants = getParticipants(entry);

  send(ws, {
    type: "room_joined",
    room: publicRoom(entry.room),
    isAdmin,
    connectedCount: participants.length,
    participants
  });
  broadcastRoom(roomId);
}

function createNote(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry) return;

  const authorName =
    String(payload.authorName || "").trim() || sessions.get(ws)?.nickname || "";
  const content = String(payload.content || "").trim();

  if (!authorName || !content) {
    sendError(ws, "닉네임과 포스트잇 내용을 입력해주세요.");
    return;
  }

  const timestamp = now();
  entry.room.notes.unshift({
    id: makeId("NOTE"),
    roomId,
    authorName,
    content,
    category: "uncategorized",
    likes: 0,
    createdAt: timestamp,
    updatedAt: timestamp
  });

  broadcastRoom(roomId);
}

function moveNote(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  const category = String(payload.category || "");
  if (!CATEGORIES.has(category)) {
    sendError(ws, "알 수 없는 카테고리입니다.");
    return;
  }

  const note = entry.room.notes.find((item) => item.id === payload.noteId);
  if (!note) {
    sendError(ws, "포스트잇을 찾을 수 없습니다.");
    return;
  }

  note.category = category;
  note.updatedAt = now();
  broadcastRoom(roomId);
}

function updateNote(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  const note = entry.room.notes.find((item) => item.id === payload.noteId);
  const content = String(payload.content || "").trim();

  if (!note || !content) {
    sendError(ws, "수정할 포스트잇 내용을 확인해주세요.");
    return;
  }

  note.content = content;
  note.updatedAt = now();
  broadcastRoom(roomId);
}

function deleteNote(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  entry.room.notes = entry.room.notes.filter((item) => item.id !== payload.noteId);
  broadcastRoom(roomId);
}

function likeNote(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry) return;

  const note = entry.room.notes.find((item) => item.id === payload.noteId);
  if (!note) {
    sendError(ws, "포스트잇을 찾을 수 없습니다.");
    return;
  }

  note.likes += 1;
  note.updatedAt = now();
  broadcastRoom(roomId);
}

function createActionItem(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  const content = String(payload.content || "").trim();
  const owner = String(payload.owner || "").trim();
  if (!content) {
    sendError(ws, "액션 아이템 내용을 입력해주세요.");
    return;
  }

  entry.room.actionItems.push({
    id: makeId("ACTION"),
    roomId,
    content,
    owner,
    createdAt: now()
  });
  broadcastRoom(roomId);
}

function updateActionItem(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  const actionItem = entry.room.actionItems.find((item) => item.id === payload.actionItemId);
  const content = String(payload.content || "").trim();
  const owner = String(payload.owner || "").trim();

  if (!actionItem || !content) {
    sendError(ws, "수정할 액션 아이템 내용을 확인해주세요.");
    return;
  }

  actionItem.content = content;
  actionItem.owner = owner;
  broadcastRoom(roomId);
}

function deleteActionItem(ws, payload) {
  const roomId = String(payload.roomId || "").trim().toUpperCase();
  const entry = requireRoom(ws, roomId);
  if (!entry || !requireAdmin(ws, entry.room)) return;

  entry.room.actionItems = entry.room.actionItems.filter(
    (item) => item.id !== payload.actionItemId
  );
  broadcastRoom(roomId);
}

const handlers = {
  create_room: createRoom,
  join_room: joinRoom,
  create_note: createNote,
  move_note: moveNote,
  update_note: updateNote,
  delete_note: deleteNote,
  like_note: likeNote,
  create_action_item: createActionItem,
  update_action_item: updateActionItem,
  delete_action_item: deleteActionItem
};

export function handleSocketConnection(ws) {
  sessions.set(ws, {});

  ws.on("message", (raw) => {
    try {
      const message = JSON.parse(String(raw));
      const handler = handlers[message.type];

      if (!handler) {
        sendError(ws, "알 수 없는 요청입니다.");
        return;
      }

      handler(ws, message);
    } catch {
      sendError(ws, "요청을 처리하지 못했습니다.");
    }
  });

  ws.on("close", () => {
    const roomId = sessions.get(ws)?.roomId;
    if (roomId) {
      getRoom(roomId)?.clients.delete(ws);
      broadcastRoom(roomId);
    }
  });
}
