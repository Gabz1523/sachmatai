import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CheckState,
  Color,
  FENChar,
  pieceImagePaths,
} from '../../chess-logic/models';
import { ChessBoard } from '../../chess-logic/chess-board';
import { MultiplayerService } from '../../multiplayer/service';
import { SelectedSquare } from './models';

@Component({
  selector: 'app-chess-board',
  imports: [CommonModule, FormsModule],
  templateUrl: './chess-board.component.html',
  styleUrl: './chess-board.component.css',
})
export class ChessBoardComponent {
  public readonly pieceImagePaths = pieceImagePaths;
  public readonly color = Color;
  public joinRoomCode: string = '';

  private readonly emptyBoard: (FENChar | null)[][] = Array.from(
    { length: 8 },
    () => Array<FENChar | null>(8).fill(null),
  );

  private selectedSquare: SelectedSquare = { piece: null };
    private pieceSafeSquares: { x: number; y: number }[] = [];
  public isPromotionActive: boolean = false;
  private promotionCoords: { x: number; y: number } | null = null;
  private promotedPiece: FENChar | null = null;

  constructor(public multiplayerService: MultiplayerService) {}

  public get chessBoardView(): (FENChar | null)[][] {
    return this.multiplayerService.boardState()?.board ?? this.emptyBoard;
  }

  public get activeRoomCode(): string | null {
    return this.multiplayerService.roomCode();
  }

  public get playerColor(): Color | null {
    return this.multiplayerService.playerColor();
  }

  public get waitingForOpponent(): boolean {
    return this.multiplayerService.waitingForOpponent();
  }

  public get errorMessage(): string | null {
    return this.multiplayerService.errorMessage();
  }

  public get opponentLeft(): boolean {
    return this.multiplayerService.opponentLeft();
  }

  public get gameOverMessage(): string | undefined {
    return this.multiplayerService.boardState()?.gameOverMessage ?? undefined;
  }

  public createRoom(): void {
    this.unmarkingPreviouslySelectedAndSafeSquares();
    this.multiplayerService.createRoom();
  }

  public joinRoom(): void {
    const roomCode = this.joinRoomCode.trim().toUpperCase();
    if (!roomCode) return;

    this.unmarkingPreviouslySelectedAndSafeSquares();
    this.multiplayerService.joinRoom(roomCode);
  }

  public promotionPieces(): FENChar[] {
    if (this.playerColor === Color.White) {
      return [
        FENChar.WhiteKnight,
        FENChar.WhiteBishop,
        FENChar.WhiteRook,
        FENChar.WhiteQueen,
      ];
    }

    if (this.playerColor === Color.Black) {
      return [
        FENChar.BlackKnight,
        FENChar.BlackBishop,
        FENChar.BlackRook,
        FENChar.BlackQueen,
      ];
    }

    return [];
  }

  public isSquareDark(x: number, y: number): boolean {
    return ChessBoard.isSquareDark(x, y);
  }

  public isSquareSelected(x: number, y: number): boolean {
    if (!this.selectedSquare.piece) return false;
    return this.selectedSquare.x === x && this.selectedSquare.y === y;
  }

    public isSquareSafeForSelectedPiece(x: number, y: number): boolean {
    return this.pieceSafeSquares.some(
      (coords) => coords.x === x && coords.y === y,
    );
  }

  public isSquareLastMove(x: number, y: number): boolean {
    const lastMove = this.multiplayerService.boardState()?.lastMove;
    if (!lastMove) return false;

    const { prevX, prevY, currX, currY } = lastMove;
    return (x === prevX && y === prevY) || (x === currX && y === currY);
  }

  public isSquareChecked(x: number, y: number): boolean {
    const checkState: CheckState =
      this.multiplayerService.boardState()?.checkState ?? { isInCheck: false };

    return checkState.isInCheck && checkState.x === x && checkState.y === y;
  }

  public isSquarePromotionSquare(x: number, y: number): boolean {
    if (!this.promotionCoords) return false;
    return this.promotionCoords.x === x && this.promotionCoords.y === y;
  }

  public isYourTurn(): boolean {
    const boardState = this.multiplayerService.boardState();
    if (!boardState || this.playerColor === null) return false;

    return boardState.playerToMove === this.playerColor;
  }

  public move(x: number, y: number): void {
    if (!this.canInteractWithBoard()) return;

    const piece = this.chessBoardView[x][y];

    if (piece && this.isPieceOwnedByCurrentPlayer(piece)) {
      const isSameSquareClicked =
        !!this.selectedSquare.piece &&
        this.selectedSquare.x === x &&
        this.selectedSquare.y === y;

      this.unmarkingPreviouslySelectedAndSafeSquares();

      if (isSameSquareClicked) return;

      this.selectedSquare = { piece, x, y };
      this.pieceSafeSquares = this.multiplayerService.boardState()?.safeSquares[`${x},${y}`] ?? [];
      return;
    }

    this.placingPiece(x, y);
  }

  public promotePiece(piece: FENChar): void {
    if (!this.promotionCoords || !this.selectedSquare.piece) return;

    this.promotedPiece = piece;

    const { x: newX, y: newY } = this.promotionCoords;
    const { x: prevX, y: prevY } = this.selectedSquare;

    this.multiplayerService.movePiece(prevX, prevY, newX, newY, piece);
    this.unmarkingPreviouslySelectedAndSafeSquares();
  }

  public closePawnPromotionDialog(): void {
    this.unmarkingPreviouslySelectedAndSafeSquares();
  }

  private placingPiece(newX: number, newY: number): void {
    if (!this.isSquareSafeForSelectedPiece(newX, newY)) return;
    if (!this.selectedSquare.piece) return;

    const isPawnSelected =
      this.selectedSquare.piece === FENChar.WhitePawn ||
      this.selectedSquare.piece === FENChar.BlackPawn;

    const isPawnOnLastRank = isPawnSelected && (newX === 7 || newX === 0);
    const shouldOpenPromotionDialog =
      !this.isPromotionActive && isPawnOnLastRank;

    if (shouldOpenPromotionDialog) {
      this.isPromotionActive = true;
      this.promotionCoords = { x: newX, y: newY };
      return;
    }

    const { x: prevX, y: prevY } = this.selectedSquare;
    this.multiplayerService.movePiece(
      prevX,
      prevY,
      newX,
      newY,
      this.promotedPiece,
    );

    this.unmarkingPreviouslySelectedAndSafeSquares();
  }

  private canInteractWithBoard(): boolean {
    return (
      !!this.activeRoomCode &&
      !this.waitingForOpponent &&
      this.isYourTurn() &&
      !this.gameOverMessage
    );
  }

  private isPieceOwnedByCurrentPlayer(piece: FENChar): boolean {
    const isWhitePiece = piece === piece.toUpperCase();

    return (
      (this.playerColor === Color.White && isWhitePiece) ||
      (this.playerColor === Color.Black && !isWhitePiece)
    );
  }

  private unmarkingPreviouslySelectedAndSafeSquares(): void {
    this.selectedSquare = { piece: null };
    this.isPromotionActive = false;
    this.promotedPiece = null;
    this.promotionCoords = null;
    this.pieceSafeSquares = [];
  }
}
