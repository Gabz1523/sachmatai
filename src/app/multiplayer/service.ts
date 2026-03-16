import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { Color, FENChar } from '../chess-logic/models';
import type { Socket } from 'socket.io-client';
import {
  JoinRoomPayload,
  MovePiecePayload,
  MultiplayerBoardState,
  RoomCreatedPayload,
  RoomJoinedPayload,
  RoomStatePayload,
  ServerErrorPayload,
  multiplayerEvents,
} from './model';

@Injectable({
  providedIn: 'root',
})
export class MultiplayerService {
  private socket: Socket | null = null;
  private currentRoomCode: string | null = null;
  private readonly platformId = inject(PLATFORM_ID);

  public readonly roomCode = signal<string | null>(null);
  public readonly playerColor = signal<Color | null>(null);
  public readonly boardState = signal<MultiplayerBoardState | null>(null);
  public readonly waitingForOpponent = signal<boolean>(false);
  public readonly isConnected = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly opponentLeft = signal<boolean>(false);

  public async connect(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (this.socket) {
      return;
    }

    const { io } = await import('socket.io-client');

    this.socket = io(window.location.origin, {
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      this.isConnected.set(true);
      this.errorMessage.set(null);
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });

    this.socket.on(
      multiplayerEvents.roomCreated,
      (payload: RoomCreatedPayload) => {
        this.currentRoomCode = payload.roomCode;
        this.roomCode.set(payload.roomCode);
        this.playerColor.set(payload.playerColor);
        this.boardState.set(payload.state);
        this.waitingForOpponent.set(true);
        this.opponentLeft.set(false);
        this.errorMessage.set(null);
      },
    );

    this.socket.on(
      multiplayerEvents.roomJoined,
      (payload: RoomJoinedPayload) => {
        this.currentRoomCode = payload.roomCode;
        this.roomCode.set(payload.roomCode);
        this.playerColor.set(payload.playerColor);
        this.boardState.set(payload.state);
        this.waitingForOpponent.set(payload.waitingForOpponent);
        this.opponentLeft.set(false);
        this.errorMessage.set(null);
      },
    );

    this.socket.on(
      multiplayerEvents.roomState,
      (payload: RoomStatePayload) => {
        this.boardState.set(payload.state);
        this.waitingForOpponent.set(false);
        this.errorMessage.set(null);
      },
    );

    this.socket.on(
      multiplayerEvents.roomError,
      (payload: ServerErrorPayload) => {
        this.errorMessage.set(payload.message);
      },
    );

    this.socket.on(multiplayerEvents.opponentLeft, () => {
      this.opponentLeft.set(true);
      this.waitingForOpponent.set(true);
    });
  }

  public async createRoom(): Promise<void> {
    await this.connect();
    this.socket?.emit(multiplayerEvents.createRoom);
  }

  public async joinRoom(roomCode: string): Promise<void> {
    await this.connect();

    const payload: JoinRoomPayload = {
      roomCode,
    };

    this.socket?.emit(multiplayerEvents.joinRoom, payload);
  }

  public movePiece(
    prevX: number,
    prevY: number,
    newX: number,
    newY: number,
    promotedPiece: FENChar | null,
  ): void {
    if (!this.currentRoomCode) {
      this.errorMessage.set('Room is not selected');
      return;
    }

    const payload: MovePiecePayload = {
      roomCode: this.currentRoomCode,
      prevX,
      prevY,
      newX,
      newY,
      promotedPiece,
    };

    this.socket?.emit(multiplayerEvents.movePiece, payload);
  }

  public resetError(): void {
    this.errorMessage.set(null);
  }
}
