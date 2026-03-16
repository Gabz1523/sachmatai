import { ChessBoard } from '../chess-logic/chess-board';
import { Color } from '../chess-logic/models';
import {MovePiecePayload, MultiplayerBoardState, RoomCreatedPayload, RoomJoinedPayload} from './model';

type GameRoom = {
    roomCode: string;
    board: ChessBoard;
    whitePlayerId: string;
    blackPlayerId: string | null;
};

export type MoveResult = {
  roomCode: string;
  state: MultiplayerBoardState;
  whitePlayerId: string;
  blackPlayerId: string;
};

export type DisconnectResult = {
  roomCode: string;
  opponentSocketId: string | null;
};

export class RoomManager {
  private rooms = new Map<string, GameRoom>();
  private socketToRoom = new Map<string, string>();

  public createRoom(socketId: string): RoomCreatedPayload {
    if (this.socketToRoom.has(socketId)) {
      throw new Error('Socket already belongs to a room');
    }

    const roomCode = this.generateRoomCode();
    const room: GameRoom = {
      roomCode,
      board: new ChessBoard(),
      whitePlayerId: socketId,
      blackPlayerId: null,
    };

    this.rooms.set(roomCode, room);
    this.socketToRoom.set(socketId, roomCode);

    return {
      roomCode,
      playerColor: Color.White,
      state: room.board.multiplayerState,
    };
  }

  public joinRoom(socketId: string, rawRoomCode: string): RoomJoinedPayload {
    if (this.socketToRoom.has(socketId)) {
      throw new Error('Socket already belongs to a room');
    }

    const roomCode = this.normalizeRoomCode(rawRoomCode);
    const room = this.rooms.get(roomCode);

    if (!room) {
      throw new Error('Room not found');
    }

    if (room.blackPlayerId) {
      throw new Error('Room is already full');
    }

    if (room.whitePlayerId === socketId) {
      throw new Error('Cannot join your own room');
    }

    room.blackPlayerId = socketId;
    this.socketToRoom.set(socketId, roomCode);

    return {
      roomCode,
      playerColor: Color.Black,
      state: room.board.multiplayerState,
      waitingForOpponent: false,
    };
  }

  public movePiece(socketId: string, payload: MovePiecePayload): MoveResult {
    const roomCode = this.socketToRoom.get(socketId);

    if (!roomCode) {
      throw new Error('Socket is not in a room');
    }

    if (this.normalizeRoomCode(payload.roomCode) !== roomCode) {
      throw new Error('Invalid room code');
    }

    const room = this.rooms.get(roomCode);

    if (!room || !room.blackPlayerId) {
      throw new Error('Waiting for opponent');
    }

    const playerColor = this.getPlayerColor(room, socketId);

    if (playerColor === null) {
      throw new Error('Player does not belong to this room');
    }

    if (room.board.playerColor !== playerColor) {
      throw new Error('It is not your turn');
    }

    room.board.move(
      payload.prevX,
      payload.prevY,
      payload.newX,
      payload.newY,
      payload.promotedPiece,
    );

    return {
      roomCode,
      state: room.board.multiplayerState,
      whitePlayerId: room.whitePlayerId,
      blackPlayerId: room.blackPlayerId,
    };
  }

  public removeSocket(socketId: string): DisconnectResult | null {
    const roomCode = this.socketToRoom.get(socketId);

    if (!roomCode) {
      return null;
    }

    const room = this.rooms.get(roomCode);
    this.socketToRoom.delete(socketId);

    if (!room) {
      return null;
    }

    const opponentSocketId =
      room.whitePlayerId === socketId ? room.blackPlayerId : room.whitePlayerId;

    this.rooms.delete(roomCode);

    if (opponentSocketId) {
      this.socketToRoom.delete(opponentSocketId);
    }

    return {
      roomCode,
      opponentSocketId,
    };
  }

  private getPlayerColor(room: GameRoom, socketId: string): Color | null {
    if (room.whitePlayerId === socketId) {
      return Color.White;
    }

    if (room.blackPlayerId === socketId) {
      return Color.Black;
    }

    return null;
  }

  private normalizeRoomCode(roomCode: string): string {
    return roomCode.trim().toUpperCase();
  }

  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let roomCode = '';

    do {
      roomCode = '';

      for (let i = 0; i < 6; i++) {
        roomCode += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(roomCode));

    return roomCode;
  }
}