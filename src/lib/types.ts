export type Category =
  | "uncategorized"
  | "went_well"
  | "could_be_better"
  | "learned"
  | "try_next";

export type Note = {
  id: string;
  roomId: string;
  authorName: string;
  content: string;
  category: Category;
  likes: number;
  createdAt: string;
  updatedAt: string;
};

export type ActionItem = {
  id: string;
  roomId: string;
  content: string;
  owner: string;
  createdAt: string;
};

export type Room = {
  id: string;
  title: string;
  teamName: string;
  createdAt: string;
  notes: Note[];
  actionItems: ActionItem[];
};

export type Participant = {
  nickname: string;
  isAdmin: boolean;
};

export type ServerMessage =
  | {
      type: "room_created";
      room: Room;
      adminToken: string;
    }
  | {
      type: "room_joined";
      room: Room;
      isAdmin: boolean;
      connectedCount: number;
      participants: Participant[];
    }
  | {
      type: "room_state";
      room: Room;
      connectedCount: number;
      participants: Participant[];
    }
  | {
      type: "error";
      message: string;
    };

export type ClientMessage =
  | {
      type: "create_room";
      title: string;
      teamName: string;
    }
  | {
      type: "join_room";
      roomId: string;
      nickname?: string;
      adminToken?: string;
    }
  | {
      type: "create_note";
      roomId: string;
      authorName: string;
      content: string;
    }
  | {
      type: "move_note";
      roomId: string;
      noteId: string;
      category: Category;
    }
  | {
      type: "update_note";
      roomId: string;
      noteId: string;
      content: string;
    }
  | {
      type: "delete_note";
      roomId: string;
      noteId: string;
    }
  | {
      type: "like_note";
      roomId: string;
      noteId: string;
    }
  | {
      type: "create_action_item";
      roomId: string;
      content: string;
      owner: string;
    }
  | {
      type: "update_action_item";
      roomId: string;
      actionItemId: string;
      content: string;
      owner: string;
    }
  | {
      type: "delete_action_item";
      roomId: string;
      actionItemId: string;
    };
