import assert from 'node:assert/strict';
import test from 'node:test';
import { chapters } from './escapeRoomData.ts';
import { isTaskCorrect } from './taskLogic.ts';

const tasks = chapters.flatMap((chapter) =>
  chapter.tasks.map((task) => ({ chapter, task })),
);

for (const { chapter, task } of tasks) {
  test(`${chapter.short}: ${task.title} – gespeicherte Lösung wird akzeptiert`, () => {
    assert.equal(isTaskCorrect(task, task.correct), true);
    assert.equal(isTaskCorrect(task, []), false);
  });
}

test('Schlüsselwörter akzeptieren Groß-/Kleinschreibung und zusätzliche Leerzeichen', () => {
  const gutenberg = tasks.find(({ task }) => task.title.includes('der Erfinder')).task;
  assert.equal(isTaskCorrect(gutenberg, ['  JOHANNES   GUTENBERG  ']), true);
  assert.equal(isTaskCorrect(gutenberg, ['Gutenberg']), true);
  assert.equal(isTaskCorrect(gutenberg, ['Gutenber']), false);
});

test('Schlüsselwortaufgaben haben keine Auswahl und mindestens drei gestufte Schreibhilfen', () => {
  const keywordTasks = tasks.filter(({ task }) => task.type === 'keyword');
  assert.ok(keywordTasks.length >= 6);
  for (const { task } of keywordTasks) {
    assert.equal(task.choices, undefined, task.title);
    assert.equal(task.hints.length, 3, task.title);
    assert.ok(task.acceptedAnswers.includes(task.correct[0]), task.title);
  }
});

test('Kapitelübergreifender Abruf des Buchdrucks erhält nach dem ersten Fehlversuch einen Hinweis', () => {
  const task = tasks.find(({ task }) => task.title === 'Schlüsselwort: Wissen verbreiten').task;
  assert.equal(task.autoHintAfter, 1);
  assert.match(task.hints[0], /Wissen verbreitet sich/);
});

test('Jedes Kapitel nutzt mindestens drei Aufgabenformate und verlässt sich nicht mehrheitlich auf Auswahlfragen', () => {
  for (const chapter of chapters) {
    assert.ok(new Set(chapter.tasks.map((task) => task.type)).size >= 3, chapter.title);
    const choiceTasks = chapter.tasks.filter((task) => task.type === 'single' || task.type === 'multi').length;
    assert.ok(choiceTasks < chapter.tasks.length / 2, chapter.title);
  }
});

test('Mehrfachauswahl ist reihenfolgeunabhängig', () => {
  const choice = tasks.find(({ task }) => task.type === 'multi').task;
  assert.equal(isTaskCorrect(choice, [...choice.correct].reverse()), true);
});

test('Die erste Buchdruck-Sortieraufgabe hat drei klare Schritte und keine Ablenkungen', () => {
  const first = chapters.find(({ id }) => id === 'druck').tasks[0];
  assert.equal(first.type, 'order');
  assert.equal(first.items.length, 3);
  assert.deepEqual([...first.items].sort(), [...first.correct].sort());
  assert.notDeepEqual(first.items, first.correct);
});

test('Weltbild-Seite 3 fragt Fachwörter ab, ohne die Mittelpunkte in den Beschriftungen zu verraten', () => {
  const task = chapters.find(({ id }) => id === 'weltbild').tasks[2];
  assert.equal(task.type, 'match');
  assert.deepEqual(task.items, ['Heliozentrisch', 'Geozentrisch']);
  assert.deepEqual(task.choices.map(({ text }) => text), ['Erde', 'Sonne']);
  assert.equal(isTaskCorrect(task, ['1', '0']), true);
  assert.equal(isTaskCorrect(task, ['0', '1']), false);
});

test('Weltbild-Korrekturen sind gemischt und enthalten zwei falsche Alternativen', () => {
  const task = tasks.find(({ task }) => task.title === 'Im Manuskript haben sich Fehler eingeschlichen').task;
  assert.equal(task.choices.length, task.items.length + 2);
  assert.deepEqual(task.correct.map((value) => task.choices.find((choice) => choice.value === value).text), [
    'Kopernikus beschrieb das heliozentrische Weltbild.',
    'In diesem Modell steht die Sonne im Mittelpunkt.',
    'Das Modell widersprach der damaligen kirchlichen Lehre.',
    'Galileo unterstützte das neue Weltbild später mit Beobachtungen.',
  ]);
  assert.equal(isTaskCorrect(task, ['0', '1', '2', '3']), false);
  for (const distractor of task.choices.filter(({ value }) => !task.correct.includes(value))) {
    for (let index = 0; index < task.items.length; index += 1) {
      const attempt = [...task.correct];
      attempt[index] = distractor.value;
      assert.equal(isTaskCorrect(task, attempt), false);
    }
  }
});

test('Seite 4 fragt Kolumbus’ erste Landung auf den Bahamas ohne Karten ab', () => {
  const chapter = chapters.find(({ id }) => id === 'fahrten');
  const task = chapter.tasks[0];
  assert.equal(task.type, 'keyword');
  assert.match(task.prompt, /erste[n]? Landung/);
  assert.equal(isTaskCorrect(task, ['Bahamas']), true);
  assert.equal(isTaskCorrect(task, [' Inseln der Bahamas ']), true);
  assert.equal(isTaskCorrect(task, ['Indien']), false);
  assert.equal(isTaskCorrect(task, ['Asien']), false);
  assert.equal(chapter.tasks.some(({ visual }) => visual === 'routes' || visual === 'columbus-route'), false);
  assert.equal(chapter.tasks.some(({ prompt }) => /hervorgehobenen|auf der Karte/.test(prompt)), false);
});

test('Reihenfolge- und Kettenaufgaben bleiben reihenfolgeabhängig', () => {
  for (const { task } of tasks.filter(({ task }) => task.type === 'order' || task.type === 'chain')) {
    assert.equal(isTaskCorrect(task, [...task.correct].reverse()), false, task.title);
    assert.equal(isTaskCorrect(task, [...task.correct, 'Ablenkung']), false, task.title);
  }
});

test('Jedes Kapitel endet mit einer Siegelprüfung und vergibt genau zwei Symbole', () => {
  for (const chapter of chapters) {
    assert.equal(chapter.tasks.at(-1).sealExam, true, chapter.title);
    assert.equal(chapter.symbols.length, 2, chapter.title);
  }
});