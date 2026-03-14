import { Piece } from "./pieces/piece";

export enum Color{
    White,
    Black
}

export type Coords = {
    x: number;
    y: number;
}

export enum FENChar{
    WhitePawn="P",
    WhiteKnight="N",
    WhiteBishop="B",
    WhiteRook="R",
    WhiteQueen="Q",
    WhiteKing="K",
    BlackPawn="p",
    BlackKnight="n",
    BlackBishop="b",
    BlackRook="r",
    BlackQueen="q",
    BlackKing="k",
}

export const pieceImagePaths: Readonly<Record<FENChar, string>> = {
    [FENChar.WhitePawn]: "../assets/pieces/white/wp.svg",
    [FENChar.WhiteKnight]: "../assets/pieces/white/wn.svg",
    [FENChar.WhiteBishop]: "../assets/pieces/white/wb.svg",
    [FENChar.WhiteRook]: "../assets/pieces/white/wr.svg",
    [FENChar.WhiteQueen]: "../assets/pieces/white/wq.svg",
    [FENChar.WhiteKing]: "../assets/pieces/white/wk.svg",
    [FENChar.BlackPawn]: "../assets/pieces/black/bp.svg",
    [FENChar.BlackKnight]: "../assets/pieces/black/bn.svg",
    [FENChar.BlackBishop]: "../assets/pieces/black/bb.svg",
    [FENChar.BlackRook]: "../assets/pieces/black/br.svg",
    [FENChar.BlackQueen]: "../assets/pieces/black/bq.svg",
    [FENChar.BlackKing]: "../assets/pieces/black/bk.svg"
}

export type SafeSquares = Map<string, Coords[]>;

export type LastMove = {
    piece: Piece;
    prevX: number;
    prevY: number;
    currX: number;
    currY: number;
}

type KingChecked = {
    isInCheck: true;
    x: number;
    y: number;
}

type KingNOtChecked = {
    isInCheck: false;
}

export type CheckState = KingChecked | KingNOtChecked;