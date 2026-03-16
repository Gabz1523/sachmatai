import { CheckState, Color, FENChar } from "../chess-logic/models";

export const multiplayerEvents = {
    createRoom: 'create-room',
    joinRoom: 'join-room',
    roomCreated: 'room-created',
    roomJoined: 'room-joined',
    roomState: 'room-state',
    movePiece: "move-piece",
    roomError: "room-error",
    opponentLeft: 'opponent-left'
} as const;

export type SerializableLastMove = {
    piece: FENChar;
    prevX: number;
    prevY: number;
    currX: number;
    currY: number;
};

export type SerializableSafeSquares = Record<
  string,
  { x: number; y: number }[]
>;

export type MultiplayerBoardState = {
  board: (FENChar | null)[][];
  playerToMove: Color;
  lastMove: SerializableLastMove | null;
  checkState: CheckState;
  isGameOver: boolean;
  gameOverMessage: string | null;
  safeSquares: SerializableSafeSquares;
};

export type RoomCreatedPayload = {
  roomCode: string;
  playerColor: Color;
  state: MultiplayerBoardState;
};

export type JoinRoomPayload = {
  roomCode: string;
};

export type RoomJoinedPayload = {
  roomCode: string;
  playerColor: Color;
  state: MultiplayerBoardState;
  waitingForOpponent: boolean;
};

export type MovePiecePayload = {
  roomCode: string;
  prevX: number;
  prevY: number;
  newX: number;
  newY: number;
  promotedPiece: FENChar | null;
};

export type RoomStatePayload = {
  roomCode: string;
  state: MultiplayerBoardState;
};

export type ServerErrorPayload = {
  message: string;
};