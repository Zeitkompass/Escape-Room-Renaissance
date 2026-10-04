import type { Task } from './escapeRoomData';

export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
}

export function isTaskCorrect(task: Task, response: string[]): boolean {
  if (task.type === 'keyword') {
    if (response.length !== 1) return false;
    const input = normalizeAnswer(response[0]);
    return (task.acceptedAnswers ?? task.correct).some(
      (answer) => normalizeAnswer(answer) === input,
    );
  }

  const expected = task.correct;
  const actualNormalized = response.map(normalizeAnswer);
  const expectedNormalized = expected.map(normalizeAnswer);

  if (task.type === 'multi') {
    actualNormalized.sort();
    expectedNormalized.sort();
  }

  return JSON.stringify(actualNormalized) === JSON.stringify(expectedNormalized);
}