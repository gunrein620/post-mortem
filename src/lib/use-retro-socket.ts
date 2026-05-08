"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ClientMessage, Participant, Room, ServerMessage } from "@/lib/types";

type Options = {
  roomId?: string;
  nickname?: string;
  adminToken?: string;
};

type Status = "connecting" | "open" | "closed";

function getWebSocketUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

export function useRetroSocket(options: Options = {}) {
  const [status, setStatus] = useState<Status>("connecting");
  const [room, setRoom] = useState<Room | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState(options.adminToken ?? "");
  const [connectedCount, setConnectedCount] = useState(0);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState("");
  const socketRef = useRef<WebSocket | null>(null);

  const joinPayload = useMemo(
    () => ({
      roomId: options.roomId,
      nickname: options.nickname,
      adminToken: options.adminToken
    }),
    [options.roomId, options.nickname, options.adminToken]
  );

  useEffect(() => {
    let cancelled = false;
    const socket = new WebSocket(getWebSocketUrl());
    socketRef.current = socket;
    setStatus("connecting");

    socket.addEventListener("open", () => {
      if (cancelled) return;
      setStatus("open");
      setError("");

      if (joinPayload.roomId) {
        socket.send(
          JSON.stringify({
            type: "join_room",
            roomId: joinPayload.roomId,
            nickname: joinPayload.nickname,
            adminToken: joinPayload.adminToken
          } satisfies ClientMessage)
        );
      }
    });

    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as ServerMessage;

      if (message.type === "error") {
        setError(message.message);
        return;
      }

      if (message.type === "room_created") {
        setRoom(message.room);
        setAdminToken(message.adminToken);
        setIsAdmin(true);
        return;
      }

      if (message.type === "room_joined") {
        setRoom(message.room);
        setIsAdmin(message.isAdmin);
        setConnectedCount(message.connectedCount);
        setParticipants(message.participants);
        return;
      }

      if (message.type === "room_state") {
        setRoom(message.room);
        setConnectedCount(message.connectedCount);
        setParticipants(message.participants);
      }
    });

    socket.addEventListener("close", () => {
      if (!cancelled) {
        setStatus("closed");
      }
    });

    socket.addEventListener("error", () => {
      if (!cancelled) {
        setError("WebSocket 연결을 확인해주세요.");
      }
    });

    return () => {
      cancelled = true;
      socket.close();
    };
  }, [joinPayload]);

  const send = useCallback((message: ClientMessage) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError("서버에 아직 연결되지 않았습니다.");
      return false;
    }

    socket.send(JSON.stringify(message));
    return true;
  }, []);

  return {
    status,
    room,
    isAdmin,
    adminToken,
    connectedCount,
    participants,
    error,
    clearError: () => setError(""),
    send
  };
}
