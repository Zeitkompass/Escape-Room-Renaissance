import type { Chapter, Task } from './escapeRoomData';

/** Shuffle a copy; never change the shared lesson data. */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

/** Create one stable presentation when a task is opened, not on every render. */
export function randomizeTask(task: Task, random: () => number = Math.random): Task {
  const result: Task = {
    ...task,
    items: [...task.items],
    correct: [...task.correct],
    choices: task.choices?.map((choice) => ({ ...choice })),
  };

  if (task.type === 'single' || task.type === 'multi') {
    const options = shuffle(task.items.map((text, index) => ({ text, originalValue: String(index) })), random);
    result.items = options.map(({ text }) => text);
    result.correct = task.correct.map((value) =>
      String(options.findIndex(({ originalValue }) => originalValue === value)),
    );
  } else if (task.type === 'match' || task.type === 'fill' || task.type === 'boolean') {
    // A question and its expected answer must always move together.
    const rows = shuffle(task.items.map((text, index) => ({ text, answer: task.correct[index] })), random);
    result.items = rows.map(({ text }) => text);
    result.correct = rows.map(({ answer }) => answer);
    if (task.type === 'boolean') {
      result.choices = shuffle([
        { text: 'Richtig', value: 'true' },
        { text: 'Falsch', value: 'false' },
      ], random);
    } else {
      // Keep the original values even when dropdown positions change.
      result.choices = task.choices ? shuffle(task.choices, random) : undefined;
    }
  } else if (task.type === 'order' || task.type === 'chain') {
    result.items = shuffle(task.items, random);
    // A sorting exercise must not start with the completed solution.
    if (task.type === 'order' && result.items.length > 1 &&
        result.items.every((text, index) => text === task.correct[index])) {
      result.items.push(result.items.shift()!);
    }
  }

  return result;
}

/** Keep introductory/scaffolded steps and final seal tests in their intended order. */
export function randomizeChapterTasks(chapter: Chapter, random: () => number = Math.random): Task[] {
  const regular = chapter.tasks.filter((task) => !task.sealExam);
  const seals = chapter.tasks.filter((task) => task.sealExam);
  const fixedCount = chapter.id === 'fahrten' ? 2 : 1;
  const fixed = regular.slice(0, fixedCount);
  const groups: Task[][] = [];

  for (const task of regular.slice(fixedCount)) {
    if (chapter.id === 'fahrten' && task.title === 'Magellans Expedition' &&
        groups.at(-1)?.[0].title === 'Richtig oder falsch?') {
      // The feedback on the true/false question explicitly introduces this follow-up.
      groups[groups.length - 1].push(task);
    } else {
      groups.push([task]);
    }
  }

  return [...fixed, ...shuffle(groups, random).flat(), ...seals];
}

/** Resume a saved run rather than reshuffling completed/pending task positions. */
export function tasksInSavedOrder(chapter: Chapter, titles?: string[]): Task[] {
  const byTitle = new Map(chapter.tasks.map((task) => [task.title, task]));
  if (!titles || titles.length !== chapter.tasks.length ||
      new Set(titles).size !== titles.length || titles.some((title) => !byTitle.has(title))) {
    return chapter.tasks;
  }
  return titles.map((title) => byTitle.get(title)!);
}