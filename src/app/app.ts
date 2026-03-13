import { Component, signal } from '@angular/core';

import { ChessBoardComponent } from "./modules/chess-board/chess-board.component";

@Component({
  selector: 'app-root',
  imports: [ ChessBoardComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('sachmatai');
}
