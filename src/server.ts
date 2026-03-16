import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { Server, Socket } from 'socket.io';
import {
  JoinRoomPayload,
  MovePiecePayload,
  ServerErrorPayload,
  multiplayerEvents,
} from './app/multiplayer/model';
import { RoomManager } from './app/multiplayer/room-manager';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const httpServer = createServer(app);
const angularApp = new AngularNodeAppEngine();
const roomManager = new RoomManager();

const io = new Server(httpServer, {
  cors: {
    origin: true,
    credentials: true,
  },
});

function emitError(socket: Socket, message: string): void {
  const payload: ServerErrorPayload = { message };
  socket.emit(multiplayerEvents.roomError, payload);
}

io.on('connection', (socket: Socket) => {
  socket.on(multiplayerEvents.createRoom, () => {
    try {
      const createdRoom = roomManager.createRoom(socket.id);
      socket.join(createdRoom.roomCode);
      socket.emit(multiplayerEvents.roomCreated, createdRoom);
    } catch (error) {
      emitError(
        socket,
        error instanceof Error ? error.message : 'Could not create room',
      );
    }
  });

  socket.on(multiplayerEvents.joinRoom, (payload: JoinRoomPayload) => {
    try {
      const joinedRoom = roomManager.joinRoom(socket.id, payload.roomCode);
      socket.join(joinedRoom.roomCode);
      socket.emit(multiplayerEvents.roomJoined, joinedRoom);

      io.to(joinedRoom.roomCode).emit(multiplayerEvents.roomState, {
        roomCode: joinedRoom.roomCode,
        state: joinedRoom.state,
      });
    } catch (error) {
      emitError(
        socket,
        error instanceof Error ? error.message : 'Could not join room',
      );
    }
  });

  socket.on(multiplayerEvents.movePiece, (payload: MovePiecePayload) => {
    try {
      const moveResult = roomManager.movePiece(socket.id, payload);

      io.to(moveResult.roomCode).emit(multiplayerEvents.roomState, {
        roomCode: moveResult.roomCode,
        state: moveResult.state,
      });
    } catch (error) {
      emitError(
        socket,
        error instanceof Error ? error.message : 'Could not make move',
      );
    }
  });

  socket.on('disconnect', () => {
    const disconnectResult = roomManager.removeSocket(socket.id);

    if (disconnectResult?.opponentSocketId) {
      io.to(disconnectResult.opponentSocketId).emit(
        multiplayerEvents.opponentLeft,
      );
    }
  });
});

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] || 4000);

  httpServer.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
