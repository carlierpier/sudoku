import { Component, OnDestroy, OnInit } from '@angular/core';

interface SudokuCell {
  value: number | null;
  given: boolean;
  notes: number[];
  error: boolean;
}

interface BoardSnapshot {
  index: number;
  cell: SudokuCell;
}

const BASE_PUZZLE = [
  '530070000',
  '600195000',
  '098000060',
  '800060003',
  '400803001',
  '700020006',
  '060000280',
  '000419005',
  '000080079',
];

const BASE_SOLUTION = [
  '534678912',
  '672195348',
  '198342567',
  '859761423',
  '426853791',
  '713924856',
  '961537284',
  '287419635',
  '345286179',
];

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  readonly digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  cells: SudokuCell[] = [];
  selectedIndex: number | null = 40;
  notesMode = false;
  seconds = 0;
  mistakes = 0;
  hintsUsed = 0;
  message = 'Choose a square and make your first move.';
  completed = false;

  private solution: number[] = [];
  private startingCells: SudokuCell[] = [];
  private startingSolution: number[] = [];
  private history: BoardSnapshot[] = [];
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    this.loadBoard();
  }

  ngOnInit(): void {
    this.timer = setInterval(() => {
      if (!this.completed) this.seconds += 1;
    }, 1000);
    window.addEventListener('keydown', this.handleKeydown);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    window.removeEventListener('keydown', this.handleKeydown);
  }

  get formattedTime(): string {
    const minutes = Math.floor(this.seconds / 60).toString().padStart(2, '0');
    const seconds = (this.seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  get dateLabel(): string {
    return new Intl.DateTimeFormat('en', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  }

  get selectedDigit(): number | null {
    return this.selectedIndex === null ? null : this.cells[this.selectedIndex]?.value ?? null;
  }

  get filledCount(): number {
    return this.cells.filter((cell) => cell.value !== null).length;
  }

  get canUndo(): boolean {
    return this.history.length > 0;
  }

  gridRow(index: number): number {
    return Math.floor(index / 9) + 1;
  }

  gridColumn(index: number): number {
    return index % 9 + 1;
  }

  isBoxBottom(index: number): boolean {
    const row = Math.floor(index / 9);
    return row === 2 || row === 5;
  }

  countPlaced(digit: number): number {
    return this.cells.filter((cell) => cell.value === digit).length;
  }

  selectCell(index: number): void {
    this.selectedIndex = index;
  }

  enterDigit(digit: number): void {
    if (this.completed || this.selectedIndex === null) return;
    const cell = this.cells[this.selectedIndex];
    if (cell.given) return;

    if (this.notesMode) {
      if (cell.value !== null) {
        this.message = 'Erase the square before adding pencil notes.';
        return;
      }
      this.saveHistory(this.selectedIndex);
      const notes = cell.notes.includes(digit)
        ? cell.notes.filter((note) => note !== digit)
        : [...cell.notes, digit].sort();
      this.cells[this.selectedIndex] = { ...cell, notes, error: false };
      this.message = 'Pencil notes updated.';
      return;
    }

    this.saveHistory(this.selectedIndex);
    const isIncorrect = this.solution[this.selectedIndex] !== digit;
    this.cells[this.selectedIndex] = { ...cell, value: digit, notes: [], error: isIncorrect };
    if (isIncorrect) {
      this.mistakes += 1;
      this.message = 'That number doesn’t fit here. Try another one.';
      return;
    }

    this.message = 'Nice move. Keep going!';
    this.checkForCompletion();
  }

  eraseCell(): void {
    if (this.completed || this.selectedIndex === null) return;
    const cell = this.cells[this.selectedIndex];
    if (cell.given || (cell.value === null && cell.notes.length === 0)) return;
    this.saveHistory(this.selectedIndex);
    this.cells[this.selectedIndex] = { ...cell, value: null, notes: [], error: false };
    this.message = 'Square cleared.';
  }

  undo(): void {
    const previous = this.history.pop();
    if (!previous) return;
    this.cells[previous.index] = previous.cell;
    this.selectedIndex = previous.index;
    this.message = 'Last move undone.';
    this.completed = false;
  }

  toggleNotes(): void {
    this.notesMode = !this.notesMode;
    this.message = this.notesMode ? 'Pencil mode is on.' : 'Pencil mode is off.';
  }

  useHint(): void {
    if (this.completed || this.selectedIndex === null) return;
    const cell = this.cells[this.selectedIndex];
    if (cell.given || cell.value === this.solution[this.selectedIndex]) {
      this.message = 'Select an empty square to use a hint.';
      return;
    }
    this.saveHistory(this.selectedIndex);
    this.cells[this.selectedIndex] = {
      ...cell,
      value: this.solution[this.selectedIndex],
      notes: [],
      error: false,
    };
    this.hintsUsed += 1;
    this.message = 'A little help, just for you.';
    this.checkForCompletion();
  }

  checkPuzzle(): void {
    if (this.completed) return;
    if (this.cells.some((cell) => cell.value === null)) {
      this.message = `You’re ${this.filledCount} of 81 squares in. Keep it up!`;
      return;
    }
    this.checkForCompletion();
    if (!this.completed) this.message = 'A few numbers are off. You’ve got this!';
  }

  newPuzzle(): void {
    this.loadBoard(true);
    this.message = 'A fresh puzzle, just for you.';
  }

  restartPuzzle(): void {
    this.cells = this.startingCells.map((cell) => ({ ...cell, notes: [...cell.notes] }));
    this.solution = [...this.startingSolution];
    this.selectedIndex = this.cells.findIndex((cell) => !cell.given);
    this.history = [];
    this.seconds = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.completed = false;
    this.message = 'Puzzle restarted. Take your time.';
  }

  isRelated(index: number): boolean {
    if (this.selectedIndex === null) return false;
    const row = Math.floor(index / 9);
    const col = index % 9;
    const selectedRow = Math.floor(this.selectedIndex / 9);
    const selectedCol = this.selectedIndex % 9;
    return row === selectedRow || col === selectedCol ||
      (Math.floor(row / 3) === Math.floor(selectedRow / 3) &&
       Math.floor(col / 3) === Math.floor(selectedCol / 3));
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (/^[1-9]$/.test(event.key)) {
      this.enterDigit(Number(event.key));
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      this.eraseCell();
      return;
    }
    if (event.key.toLowerCase() === 'n') {
      this.toggleNotes();
      return;
    }
    if (this.selectedIndex === null) return;
    const row = Math.floor(this.selectedIndex / 9);
    const col = this.selectedIndex % 9;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      const nextRow = (row + move[0] + 9) % 9;
      const nextCol = (col + move[1] + 9) % 9;
      this.selectedIndex = nextRow * 9 + nextCol;
    }
  };

  private saveHistory(index: number): void {
    const cell = this.cells[index];
    this.history.push({ index, cell: { ...cell, notes: [...cell.notes] } });
  }

  private checkForCompletion(): void {
    this.completed = this.cells.every((cell, index) => cell.value === this.solution[index]);
    if (this.completed) this.message = 'Puzzle complete! Beautifully done.';
  }

  private loadBoard(randomize = false): void {
    const rowOrder = randomize ? this.randomizedIndexes() : this.digits.map((_, index) => index);
    const colOrder = randomize ? this.randomizedIndexes() : this.digits.map((_, index) => index);
    const digitOrder = randomize ? this.shuffled(this.digits) : this.digits;
    const digitMap = new Map(this.digits.map((digit, index) => [digit, digitOrder[index]]));

    this.solution = rowOrder.flatMap((sourceRow) =>
      colOrder.map((sourceCol) => digitMap.get(Number(BASE_SOLUTION[sourceRow][sourceCol]))!),
    );
    this.cells = rowOrder.flatMap((sourceRow) =>
      colOrder.map((sourceCol) => {
        const value = Number(BASE_PUZZLE[sourceRow][sourceCol]);
        const mappedValue = value === 0 ? null : digitMap.get(value)!;
        return { value: mappedValue, given: mappedValue !== null, notes: [], error: false };
      }),
    );
    this.startingCells = this.cells.map((cell) => ({ ...cell }));
    this.startingSolution = [...this.solution];
    this.selectedIndex = this.cells.findIndex((cell) => !cell.given);
    this.history = [];
    this.seconds = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.completed = false;
  }

  private randomizedIndexes(): number[] {
    const bands = this.shuffled([0, 1, 2]);
    return bands.flatMap((band) => this.shuffled([0, 1, 2]).map((row) => band * 3 + row));
  }

  private shuffled<T>(items: T[]): T[] {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }
}
