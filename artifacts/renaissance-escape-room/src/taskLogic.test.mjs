import assert from 'node:assert/strict';
import test from 'node:test';
import { chapters } from './escapeRoomData.ts';
import { isTaskCorrect } from './taskLogic.ts';
import { randomizeChapterTasks, randomizeTask, tasksInSavedOrder } from './taskRandomization.ts';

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

function seededRandom(seed) {
  let state = Math.imul(seed, 0x9e3779b9) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('Alle zufälligen Darstellungen behalten die fachlich korrekten Antworten', () => {
  for (const { task } of tasks) {
    const unchanged = JSON.stringify(task);
    for (let seed = 1; seed <= 30; seed += 1) {
      const presentation = randomizeTask(task, seededRandom(seed));
      let answer;
      if (task.type === 'single' || task.type === 'multi') {
        const correctTexts = task.correct.map((value) => task.items[Number(value)]);
        answer = correctTexts.map((text) => String(presentation.items.indexOf(text)));
        const incorrectIndex = presentation.items.findIndex((text) => !correctTexts.includes(text));
        assert.equal(isTaskCorrect(presentation, [String(incorrectIndex)]), false, task.title);
      } else if (task.type === 'match' || task.type === 'fill' || task.type === 'boolean') {
        answer = presentation.items.map((text) => task.correct[task.items.indexOf(text)]);
        if (task.type === 'match' || task.type === 'fill') {
          assert.deepEqual([...presentation.choices].sort((a, b) => a.value.localeCompare(b.value)),
            [...task.choices].sort((a, b) => a.value.localeCompare(b.value)), task.title);
        }
      } else {
        answer = task.correct;
      }
      assert.equal(isTaskCorrect(presentation, answer), true, task.title);
      assert.equal(isTaskCorrect(presentation, []), false, task.title);
      assert.deepEqual([...presentation.items].sort(), [...task.items].sort(), task.title);
      if (task.type === 'order') {
        assert.equal(isTaskCorrect(presentation, presentation.items), false, task.title);
      }
    }
    assert.equal(JSON.stringify(task), unchanged, task.title);
  }
});

test('Wiederholungen variieren Fragen, Antwortpositionen, Zuordnungen und Bausteine', () => {
  for (const type of ['single', 'multi', 'match', 'order', 'chain', 'boolean']) {
    const task = tasks.find(({ task }) => task.type === type).task;
    const variants = new Set();
    for (let seed = 1; seed <= 30; seed += 1) {
      const presentation = randomizeTask(task, seededRandom(seed));
      variants.add(JSON.stringify({ items: presentation.items, choices: presentation.choices }));
    }
    assert.ok(variants.size > 1, type);
  }
});

test('Kapitel mischen freie Aufgaben, erhalten Kolumbus auf Platz 2 und zusammengehörige Prüfungen', () => {
  for (const chapter of chapters) {
    const variants = new Set();
    for (let seed = 1; seed <= 30; seed += 1) {
      const run = randomizeChapterTasks(chapter, seededRandom(seed));
      assert.equal(run[0], chapter.tasks[0]);
      assert.deepEqual(run.filter(({ sealExam }) => sealExam),
        chapter.tasks.filter(({ sealExam }) => sealExam));
      assert.equal(run.at(-1).sealExam, true);
      assert.deepEqual(run.map(({ title }) => title).sort(),
        chapter.tasks.map(({ title }) => title).sort());
      if (chapter.id === 'fahrten') {
        assert.equal(run[1].correct[0], 'Kolumbus');
        const magellanIndex = run.findIndex(({ title }) => title === 'Magellans Expedition');
        assert.equal(run[magellanIndex - 1].title, 'Richtig oder falsch?');
      }
      const titles = run.map(({ title }) => title);
      assert.deepEqual(tasksInSavedOrder(chapter, titles), run);
      variants.add(JSON.stringify(titles));
    }
    assert.ok(variants.size > 1, chapter.title);
    assert.equal(tasksInSavedOrder(chapter, ['veraltete Aufgabe']), chapter.tasks);
  }
});