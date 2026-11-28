import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('creates a playable 9 by 9 board', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.sudoku-cell').length).toBe(81);
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('A little space');
  });

  it('accepts a correct number and can undo the move', () => {
    const fixture = TestBed.createComponent(App);
    const game = fixture.componentInstance;
    const selected = game.selectedIndex!;

    game.enterDigit(4);
    expect(game.cells[selected].value).toBe(4);

    game.undo();
    expect(game.cells[selected].value).toBeNull();
  });

  it('tracks an incorrect answer and supports pencil notes', () => {
    const fixture = TestBed.createComponent(App);
    const game = fixture.componentInstance;
    const selected = game.selectedIndex!;

    game.enterDigit(1);
    expect(game.mistakes).toBe(1);
    expect(game.cells[selected].error).toBeTrue();

    game.eraseCell();
    game.toggleNotes();
    game.enterDigit(2);
    expect(game.cells[selected].notes).toEqual([2]);
  });

  it('marks a completed puzzle as solved', () => {
    const fixture = TestBed.createComponent(App);
    const game = fixture.componentInstance;
    const solution = [
      '534678912', '672195348', '198342567',
      '859761423', '426853791', '713924856',
      '961537284', '287419635', '345286179',
    ].join('');

    game.cells.forEach((cell, index) => {
      if (!cell.given) {
        game.selectCell(index);
        game.enterDigit(Number(solution[index]));
      }
    });

    expect(game.completed).toBeTrue();
    expect(game.message).toContain('Puzzle complete');
  });

  it('restarts the current randomized puzzle without changing its clues', () => {
    const fixture = TestBed.createComponent(App);
    const game = fixture.componentInstance;

    game.newPuzzle();
    const startingClues = game.cells.map((cell) => cell.value);
    game.useHint();
    game.restartPuzzle();

    expect(game.cells.map((cell) => cell.value)).toEqual(startingClues);
    expect(game.hintsUsed).toBe(0);
    expect(game.seconds).toBe(0);
  });
});
