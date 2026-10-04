import { useEffect, useMemo, useState } from 'react';
import { chapters, finalCopy, introCopy, type Chapter, type Task } from './escapeRoomData';
import { isTaskCorrect } from './taskLogic';
import { randomizeChapterTasks, randomizeTask, tasksInSavedOrder } from './taskRandomization';

type Save = {
  opened: boolean;
  completed: string[];
  current: string | null;
  taskIndex: Record<string, number>;
  taskOrder: Record<string, string[]>;
  unlocked: boolean;
  finale: boolean;
};

type View = 'welcome' | 'overview' | 'chapter' | 'code' | 'finale';

const STORAGE_KEY = 'manuskript-escape-room-v2';
const PREVIOUS_STORAGE_KEY = 'manuskript-escape-room-v1';
const initialSave: Save = {
  opened: false,
  completed: [],
  current: null,
  taskIndex: {},
  taskOrder: {},
  unlocked: false,
  finale: false,
};

function loadSave(): Save {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...initialSave, ...JSON.parse(saved) } : initialSave;
  } catch {
    return initialSave;
  }
}

function App() {
  const [save, setSave] = useState<Save>(loadSave);
  const [view, setView] = useState<View>(
    save.finale ? 'finale' : save.unlocked ? 'code' : save.opened ? 'overview' : 'welcome',
  );
  const [attempt, setAttempt] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [hint, setHint] = useState(0);
  const [orderList, setOrderList] = useState<string[]>([]);
  const [presentedTask, setPresentedTask] = useState<Task | null>(null);
  const [code, setCode] = useState<string[]>(Array(8).fill(''));
  const [codeError, setCodeError] = useState(false);
  const [helpLevel, setHelpLevel] = useState(0);
  const [reflection, setReflection] = useState('');
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Keep the current session usable if browser storage is unavailable.
    }
  }, [save]);

  const chapter = useMemo(() => {
    const source = chapters.find((item) => item.id === save.current);
    return source ? { ...source, tasks: tasksInSavedOrder(source, save.taskOrder[source.id]) } : null;
  }, [save.current, save.taskOrder]);
  const taskIndex = chapter ? Math.min(save.taskIndex[chapter.id] ?? 0, chapter.tasks.length - 1) : 0;
  const task = presentedTask ?? chapter?.tasks[taskIndex] ?? null;
  const completedCount = save.completed.length;

  function updateSave(patch: Partial<Save>) {
    setSave((previous) => ({ ...previous, ...patch }));
  }

  function resetTaskState(nextTask: Task | null) {
    const randomized = nextTask ? randomizeTask(nextTask) : null;
    setPresentedTask(randomized);
    setAttempt([]);
    setTries(0);
    setFeedback(null);
    setHint(0);
    setOrderList(randomized?.type === 'order' ? [...randomized.items] : []);
  }

  function openChapter(nextChapter: Chapter) {
    const nextIndex = save.completed.includes(nextChapter.id)
      ? 0
      : Math.min(save.taskIndex[nextChapter.id] ?? 0, nextChapter.tasks.length - 1);
    const nextTasks = nextIndex === 0 &&
      (save.completed.includes(nextChapter.id) || !save.taskOrder[nextChapter.id])
      ? randomizeChapterTasks(nextChapter)
      : tasksInSavedOrder(nextChapter, save.taskOrder[nextChapter.id]);
    updateSave({
      opened: true,
      current: nextChapter.id,
      taskIndex: { ...save.taskIndex, [nextChapter.id]: nextIndex },
      taskOrder: { ...save.taskOrder, [nextChapter.id]: nextTasks.map(({ title }) => title) },
    });
    setView('chapter');
    resetTaskState(nextTasks[nextIndex] ?? null);
  }

  function backToOverview() {
    setView('overview');
    setAttempt([]);
    setTries(0);
    setFeedback(null);
    setHint(0);
  }

  function reset() {
    if (!window.confirm('Möchtest du wirklich neu starten? Dein gespeicherter Fortschritt wird gelöscht.')) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(PREVIOUS_STORAGE_KEY);
    } catch {
      // Reset the visible session even if browser storage is unavailable.
    }
    setSave(initialSave);
    setView('welcome');
    resetTaskState(null);
    setCode(Array(8).fill(''));
    setCodeError(false);
    setHelpLevel(0);
    setReflection('');
    setShowSolution(false);
  }

  function start() {
    updateSave({ opened: true });
    setView('overview');
  }

  function checkTask() {
    if (!task) return;
    const response = task.type === 'order' || task.type === 'chain' ? orderList : attempt;

    if (isTaskCorrect(task, response)) {
      setFeedback({ ok: true, text: task.success });
      return;
    }

    const nextTries = tries + 1;
    setTries(nextTries);
    const attemptMessage = task.attemptFeedback?.[
      Math.min(nextTries - 1, (task.attemptFeedback?.length ?? 1) - 1)
    ];
    setFeedback({
      ok: false,
      text: attemptMessage ?? task.error,
    });

    // After a second unsuccessful attempt, make the next step of the scaffold visible.
    if (nextTries >= (task.autoHintAfter ?? 2)) {
      setHint((level) => Math.min(level + 1, task.hints.length));
    }
  }

  function continueTask() {
    if (!chapter || !task || !feedback?.ok) return;

    const nextIndex = taskIndex + 1;
    if (nextIndex >= chapter.tasks.length) {
      const completed = [...new Set([...save.completed, chapter.id])];
      const allCompleted = completed.length === chapters.length;
      updateSave({
        completed,
        taskIndex: { ...save.taskIndex, [chapter.id]: nextIndex },
        unlocked: allCompleted,
        current: chapter.id,
      });
      resetTaskState(null);
      setView(allCompleted ? 'code' : 'overview');
      return;
    }

    const nextTask = chapter.tasks[nextIndex];
    updateSave({ taskIndex: { ...save.taskIndex, [chapter.id]: nextIndex } });
    resetTaskState(nextTask);
  }

  function moveItem(from: number, to: number) {
    setOrderList((current) => {
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
    setFeedback(null);
  }

  function toggleChainItem(item: string) {
    if (!task) return;
    setOrderList((current) => {
      if (current.includes(item)) return current.filter((selected) => selected !== item);
      if (current.length >= (task.maxSelections ?? task.correct.length)) return current;
      return [...current, item];
    });
    setFeedback(null);
  }

  function submitCode() {
    if (code.join('').replace(/\s/g, '').toLocaleUpperCase('de') !== 'NEUEZEIT') {
      setCodeError(true);
      return;
    }
    updateSave({ finale: true });
    setView('finale');
    setCodeError(false);
    setHelpLevel(0);
    setReflection('');
    setShowSolution(false);
  }

  const header = (
    <header className="topbar">
      <button
        className="brand"
        onClick={backToOverview}
        aria-label="Zur Manuskriptübersicht"
        data-testid="button-home"
      >
        Das verschollene Manuskript
      </button>
      <nav className="progress-nav" aria-label="Kapitel-Fortschritt">
        {chapters.map((item) => (
          <button
            key={item.id}
            className={`progress-chip ${save.completed.includes(item.id) ? 'done' : ''} ${
              save.current === item.id && view === 'chapter' ? 'active' : ''
            }`}
            onClick={() => openChapter(item)}
            data-testid={`chapter-nav-${item.id}`}
          >
            {save.completed.includes(item.id) ? '✓ ' : ''}
            {item.short}
          </button>
        ))}
      </nav>
      <div className="symbols-count" aria-live="polite" data-testid="text-symbol-count">
        Geheimzeichen: {completedCount * 2} / 8
      </div>
    </header>
  );

  return (
    <main className="app">
      {header}
      <div className="shell">
        {view === 'welcome' && (
          <section className="intro">
            <div className="intro-copy">
              <div className="eyebrow">Ein Geschichts-Escape-Room · um 1500</div>
              <h1>Das verschollene Manuskript</h1>
              <p><strong>Eine neue Zeit beginnt</strong></p>
              {introCopy.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              <button className="btn wine" onClick={start} data-testid="button-open-manuscript">
                Manuskript öffnen
              </button>
            </div>
            <div
              className="manuscript-art"
              aria-label="Aufgeschlagenes Manuskript in einem Gelehrtenzimmer"
              role="img"
            >
              <div className="page-sheet">
                <div className="eyebrow">Anno Domini · 1500</div>
                <div className="orb"><i /></div>
                <div style={{ fontFamily: 'Playfair Display', fontSize: 22 }}>De mundo novo</div>
                <div style={{ marginTop: 9, color: '#75603d' }} aria-hidden="true">—— ✦ ——</div>
              </div>
            </div>
          </section>
        )}

        {view === 'overview' && (
          <section className="page">
            <div className="overview-top">
              <div>
                <div className="eyebrow">Das Manuskript · Übersicht</div>
                <h2>Vier Seiten warten auf euch</h2>
                <p className="subhead">
                  Bearbeitet die Kapitel in beliebiger Reihenfolge. Eure Lernlandkarte dürft ihr benutzen.
                </p>
              </div>
              <button className="btn secondary" onClick={reset} data-testid="button-reset-overview">
                Neu starten
              </button>
            </div>
            <div className="chapter-grid">
              {chapters.map((item, index) => {
                const started = save.current === item.id || (save.taskIndex[item.id] ?? 0) > 0;
                const complete = save.completed.includes(item.id);
                return (
                  <button
                    key={item.id}
                    className="chapter-card"
                    onClick={() => openChapter(item)}
                    data-testid={`chapter-card-${item.id}`}
                  >
                    <div>
                      <div className="chapter-mark">
                        Siegel {String(index + 1).padStart(2, '0')} · {complete ? 'abgeschlossen' : started ? 'begonnen' : 'noch nicht begonnen'}
                      </div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                    <span className="status">
                      <span className="status-dot">{complete ? '✓' : started ? '◐' : '○'}</span>
                      {complete ? 'Abgeschlossen' : 'Kapitel öffnen'}
                    </span>
                  </button>
                );
              })}
            </div>

            {completedCount > 0 && (
              <section className="seal-wrap" aria-label="Gesammelte Geheimzeichen" data-testid="display-earned-symbols">
                {chapters
                  .filter((item) => save.completed.includes(item.id))
                  .flatMap((item) => item.symbols)
                  .map((symbol, index) => (
                    <div className="seal" key={symbol}>
                      <SymbolMark file={symbol} number={index + 1} />
                      <small>{symbol}</small>
                    </div>
                  ))}
                <p>Ihr habt Zeichen des Manuskripts gefunden. Übertragt sie mit eurer Übersetzungsschablone.</p>
              </section>
            )}

            {save.unlocked && (
              <div className="completion-note" data-testid="status-final-code-unlocked">
                Alle vier Seiten sind rekonstruiert. Die letzte Seite wartet auf den Code{' '}
                <button className="btn" onClick={() => setView('code')} data-testid="button-enter-code">
                  Code eingeben
                </button>
              </div>
            )}
          </section>
        )}

        {view === 'chapter' && chapter && task && (
          <section className="page">
            <div className="page-head">
              <div>
                <div className="eyebrow">
                  {chapter.title} · {task.sealExam ? 'Siegelprüfung' : `Aufgabe ${taskIndex + 1} von ${chapter.tasks.length}`}
                </div>
                <h2>{chapter.title}</h2>
                <p className="subhead">{chapter.description}</p>
              </div>
              <button className="btn secondary" onClick={backToOverview} data-testid="button-back-overview">
                Zur Übersicht
              </button>
            </div>
            <div className="workbench">
              <section className="task-panel">
                <div className="stepper">
                  <span>{task.sealExam ? 'Siegelprüfung' : `Manuskriptseite ${chapters.findIndex(({ id }) => id === chapter.id) + 1}`}</span>
                  <span>{taskIndex + 1} / {chapter.tasks.length}</span>
                </div>
                <TaskView
                  key={`${chapter.id}-${taskIndex}`}
                  task={task}
                  attempt={attempt}
                  setAttempt={setAttempt}
                  orderList={orderList}
                  moveItem={moveItem}
                  toggleChainItem={toggleChainItem}
                  disabled={Boolean(feedback?.ok)}
                  clearFeedback={() => setFeedback(null)}
                  onSubmit={checkTask}
                />
                {feedback && (
                  <div
                    className={`feedback ${feedback.ok ? 'good' : ''}`}
                    role={feedback.ok ? 'status' : 'alert'}
                    data-testid={feedback.ok ? 'status-correct-answer' : 'status-wrong-answer'}
                  >
                    {feedback.text}
                  </div>
                )}
                {hint > 0 && (
                  <div className="hintbox" role="status" data-testid={`hint-level-${hint}`}>
                    <strong>Hinweis {hint}:</strong> {task.hints[Math.min(hint - 1, task.hints.length - 1)]}
                  </div>
                )}
                <div className="task-actions">
                  {!feedback?.ok && (
                    <button className="btn" onClick={checkTask} data-testid="button-check-answer">
                      Antwort prüfen
                    </button>
                  )}
                  {feedback?.ok && (
                    <button className="btn" onClick={continueTask} data-testid="button-continue-task">
                      {taskIndex === chapter.tasks.length - 1 ? 'Kapitel abschließen' : 'Weiter'}
                    </button>
                  )}
                  {!feedback?.ok && hint < task.hints.length && (
                    <button
                      className="btn secondary"
                      onClick={() => setHint((level) => Math.min(level + 1, task.hints.length))}
                      data-testid="button-show-hint"
                    >
                      {hint === 0 ? 'Hinweis anzeigen' : 'Noch ein Hinweis'}
                    </button>
                  )}
                  <button className="btn secondary" onClick={backToOverview} data-testid="button-leave-chapter">
                    Zur Übersicht
                  </button>
                </div>
                <details className="study-reference" data-testid="details-learning-map">
                  <summary>Lernlandkarte öffnen</summary>
                  <div>
                    {chapter.content.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                  </div>
                </details>
              </section>
              <aside className="aside-panel">
                <h3>Die vier Seiten</h3>
                <div className="mini-progress"><span style={{ width: `${completedCount * 25}%` }} /></div>
                <p>Geheimzeichen: {completedCount * 2} von 8</p>
                <div className="aside-chapters">
                  {chapters.map((item) => (
                    <button
                      className={`aside-link ${save.completed.includes(item.id) ? 'done' : ''}`}
                      key={item.id}
                      onClick={() => openChapter(item)}
                      data-testid={`chapter-sidebar-${item.id}`}
                    >
                      {save.completed.includes(item.id) ? '✓ ' : ''}{item.short}
                    </button>
                  ))}
                </div>
                <p>Jede richtige Lösung bringt euch weiter. Hilfen könnt ihr schrittweise einblenden.</p>
              </aside>
            </div>
          </section>
        )}

        {view === 'code' && (
          <section className="page task-panel code-panel">
            <div className="eyebrow">Die vier Siegel sind geöffnet</div>
            <h2>Die letzte Seite ist verschlüsselt</h2>
            <p className="task-prompt">Übertragt die acht Buchstaben mithilfe eurer Übersetzungsschablone.</p>
            <div className="seal-wrap final-seals" aria-label="Die acht Geheimzeichen in der richtigen Reihenfolge">
              {chapters.flatMap((item) => item.symbols).map((symbol, index) => (
                <div className="seal" key={symbol}>
                  <SymbolMark file={symbol} number={index + 1} />
                  <small>{symbol}</small>
                </div>
              ))}
            </div>
            <div className="code-row" aria-label="Acht Buchstaben eingeben" data-testid="input-final-code">
              {Array.from({ length: 8 }, (_, index) => (
                <span key={index} className={index === 4 ? 'code-group-gap' : ''}>
                  <input
                    aria-label={`Buchstabe ${index + 1}`}
                    data-testid={`input-code-letter-${index + 1}`}
                    autoCapitalize="characters"
                    inputMode="text"
                    autoComplete="off"
                    maxLength={1}
                    value={code[index]}
                    onChange={(event) => {
                      const next = [...code];
                      next[index] = event.target.value.slice(-1);
                      setCode(next);
                      setCodeError(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') submitCode();
                    }}
                  />
                </span>
              ))}
            </div>
            {codeError && (
              <div className="feedback" role="alert" data-testid="status-code-error">
                Der Code stimmt noch nicht. Kontrolliert die Zeichen mit eurer Schablone.
              </div>
            )}
            <button className="btn wine" onClick={submitCode} data-testid="button-submit-code">
              Letzte Seite öffnen
            </button>
            <p className="subhead">Groß- und Kleinschreibung wird nicht unterschieden.</p>
            <button className="btn secondary" onClick={backToOverview} data-testid="button-code-overview">
              Zur Übersicht
            </button>
          </section>
        )}

        {view === 'finale' && (
          <section className="page task-panel finale-panel">
            <div className="eyebrow">Das Manuskript ist geöffnet</div>
            <h2>{finalCopy.title}</h2>
            <p className="task-prompt final-prompt">{finalCopy.prompt}</p>
            <div className="final-grid">
              {finalCopy.cards.map(([title, text]) => (
                <article className="final-card" key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <p className="task-prompt">{finalCopy.lead}</p>
            <h2 className="final-question">{finalCopy.question}</h2>
            <p>{finalCopy.think}</p>
            <textarea
              className="reflection"
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              aria-label="Freier Denkbereich"
              placeholder="Denkt gemeinsam nach …"
              data-testid="input-final-reflection"
            />
            {helpLevel >= 1 && (
              <div className="hintbox final-hint" data-testid="final-hint-sentence-starters">
                <strong>Hilfe 1 · Satzanfänge</strong>
                {finalCopy.help1.map((starter) => <div key={starter}>{starter}</div>)}
              </div>
            )}
            {helpLevel >= 2 && (
              <div className="hintbox final-hint" data-testid="final-hint-key-ideas">
                <strong>Hilfe 2 · Kernaussagen</strong>
                {finalCopy.help2.map((idea) => <div key={idea}>{idea}</div>)}
              </div>
            )}
            <div className="task-actions">
              {helpLevel < 2 && (
                <button
                  className="btn secondary"
                  onClick={() => setHelpLevel((level) => Math.min(level + 1, 2))}
                  data-testid="button-finale-hint"
                >
                  {helpLevel === 0 ? 'Ich brauche Hilfe' : 'Noch eine Hilfe'}
                </button>
              )}
              {helpLevel >= 2 && (
                <button
                  className="btn"
                  onClick={() => setShowSolution(true)}
                  data-testid="button-show-model-answer"
                >
                  Mögliche Musterlösung anzeigen
                </button>
              )}
              <button className="btn secondary" onClick={backToOverview} data-testid="button-finale-overview">
                Zur Übersicht
              </button>
            </div>
            {showSolution && (
              <div className="completion-note" data-testid="text-model-answer">
                <p>{finalCopy.solution}</p>
                <strong>{finalCopy.end}</strong>
              </div>
            )}
            <div className="footer">
              <span className="subhead">Eine gemeinsame Erklärung ist wichtiger als ein einzelner Code.</span>
              <button className="btn secondary" onClick={reset} data-testid="button-reset-finale">
                Neu starten
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

type TaskViewProps = {
  task: Task;
  attempt: string[];
  setAttempt: (value: string[] | ((previous: string[]) => string[])) => void;
  orderList: string[];
  moveItem: (from: number, to: number) => void;
  toggleChainItem: (item: string) => void;
  disabled: boolean;
  clearFeedback: () => void;
  onSubmit: () => void;
};

function TaskView({
  task,
  attempt,
  setAttempt,
  orderList,
  moveItem,
  toggleChainItem,
  disabled,
  clearFeedback,
  onSubmit,
}: TaskViewProps) {
  const [matchValues, setMatchValues] = useState<Record<number, string>>({});

  useEffect(() => {
    setMatchValues({});
  }, [task]);

  const hintKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') onSubmit();
  };

  return (
    <>
      {task.sealExam && <div className="seal-exam-label">Siegelprüfung</div>}
      <h3 className="task-title">{task.title}</h3>
      <p className="task-prompt">{task.prompt}</p>
      {task.visual === 'earth-worldview' && <WorldviewModel center="earth" />}
      {task.visual === 'sun-worldview' && <WorldviewModel center="sun" />}
      {task.visual === 'routes' && <JourneyMap />}
      {task.visual === 'columbus-route' && <JourneyMap focusWest />}

      {task.type === 'keyword' && (
        <label className="keyword-entry">
          <span className="eyebrow">Schlüsselwort</span>
          <input
            className="keyword-input"
            type="text"
            value={attempt[0] ?? ''}
            onChange={(event) => {
              setAttempt([event.target.value]);
              clearFeedback();
            }}
            onKeyDown={hintKeyDown}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            placeholder="Begriff selbst eingeben"
            aria-label="Schlüsselwort eintippen"
            data-testid="input-keyword"
            disabled={disabled}
          />
          <span>Keine Auswahl: Schreibe den Begriff aus dem Gedächtnis.</span>
        </label>
      )}

      {(task.type === 'single' || task.type === 'multi') && (
        <div className="activity-list">
          {task.items.map((text, index) => {
            const value = String(index);
            const selected = attempt.includes(value);
            const selectionLimit = task.maxSelections ?? Number.POSITIVE_INFINITY;
            const atLimit = task.type === 'multi' && attempt.length >= selectionLimit;
            return (
              <button
                key={value}
                className={`option option-row ${selected ? 'selected' : ''}`}
                disabled={disabled || (!selected && atLimit)}
                aria-pressed={selected}
                onClick={() => {
                  clearFeedback();
                  setAttempt((previous) => {
                    if (task.type === 'single') return [value];
                    return previous.includes(value)
                      ? previous.filter((item) => item !== value)
                      : [...previous, value];
                  });
                }}
                data-testid={`answer-option-${task.title}-${index + 1}`}
              >
                <span className="letter">
                  {task.type === 'multi' ? (selected ? '✓' : '□') : String.fromCharCode(65 + index)}
                </span>
                {text}
              </button>
            );
          })}
        </div>
      )}

      {task.type === 'chain' && (
        <div className="chain-builder">
          <div className="chain-source">
            <div className="chain-heading">
              <strong>Bausteine</strong>
              <span>Ausgewählt: {orderList.length} / {task.maxSelections ?? task.correct.length}</span>
            </div>
            <div className="activity-list">
              {task.items.map((text, index) => {
                const selected = orderList.includes(text);
                const atLimit = orderList.length >= (task.maxSelections ?? task.correct.length);
                return (
                  <button
                    key={`${text}-${index}`}
                    className={`option option-row ${selected ? 'selected' : ''}`}
                    onClick={() => toggleChainItem(text)}
                    disabled={disabled || (!selected && atLimit)}
                    aria-pressed={selected}
                    data-testid={`chain-option-${index + 1}`}
                  >
                    <span className="letter">{selected ? '✓' : '+'}</span>
                    {text}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="chain-target">
            <strong>Deine Reihenfolge</strong>
            <ol aria-label="Ausgewählte Bausteine in deiner Reihenfolge" data-testid="chain-answer-order">
              {orderList.map((text, index) => (
                <li key={`${text}-${index}`}>
                  <span className="chain-number">{index + 1}</span>
                  <span className="chain-text">{text}</span>
                  <div className="chain-controls">
                    <button
                      className="btn secondary"
                      aria-label={`${text} nach oben`}
                      disabled={disabled || index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      data-testid={`chain-move-up-${index + 1}`}
                    >
                      ↑
                    </button>
                    <button
                      className="btn secondary"
                      aria-label={`${text} nach unten`}
                      disabled={disabled || index === orderList.length - 1}
                      onClick={() => moveItem(index, index + 1)}
                      data-testid={`chain-move-down-${index + 1}`}
                    >
                      ↓
                    </button>
                    <button
                      className="btn secondary"
                      aria-label={`${text} aus der Kette entfernen`}
                      disabled={disabled}
                      onClick={() => toggleChainItem(text)}
                      data-testid={`chain-remove-${index + 1}`}
                    >
                      Entfernen
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {task.type === 'order' && (
        <div className="activity-list" aria-label="Schritte in der gewählten Reihenfolge">
          {orderList.map((text, index) => (
            <div className="option option-row" key={`${text}-${index}`} data-testid={`ordered-step-${index + 1}`}>
              <span className="letter">{index + 1}</span>
              <span className="ordered-text">{text}</span>
              <button
                className="btn secondary reorder-button"
                aria-label={`${text} nach oben`}
                disabled={disabled || index === 0}
                onClick={() => moveItem(index, index - 1)}
                data-testid={`order-move-up-${index + 1}`}
              >
                ↑
              </button>
              <button
                className="btn secondary reorder-button"
                aria-label={`${text} nach unten`}
                disabled={disabled || index === orderList.length - 1}
                onClick={() => moveItem(index, index + 1)}
                data-testid={`order-move-down-${index + 1}`}
              >
                ↓
              </button>
            </div>
          ))}
        </div>
      )}

      {(task.type === 'match' || task.type === 'fill') && (
        <div className="activity-list">
          {task.items.map((text, index) => (
            <div className="match-row" key={`${text}-${index}`}>
              <div className="option match-prompt" data-testid={`match-prompt-${index + 1}`}>{text}</div>
              <select
                aria-label={`Zuordnung ${index + 1}`}
                disabled={disabled}
                value={matchValues[index] ?? ''}
                onChange={(event) => {
                  const next = { ...matchValues, [index]: event.target.value };
                  setMatchValues(next);
                  clearFeedback();
                  setAttempt(task.items.map((_, position) => next[position] ?? ''));
                }}
                className="option match-select"
                data-testid={`match-select-${index + 1}`}
              >
                <option value="">Auswählen …</option>
                {task.choices?.map((choice) => (
                  <option key={choice.value} value={task.type === 'fill' ? choice.value : choice.value}>
                    {choice.text}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {task.type === 'boolean' && (
        <div className="activity-list">
          {task.items.map((text, index) => (
            <div className="boolean-row" key={`${text}-${index}`}>
              <div className="option boolean-statement">{text}</div>
              <div className="boolean-actions">
                {(task.choices ?? [
                  { text: 'Richtig', value: 'true' },
                  { text: 'Falsch', value: 'false' },
                ]).map(({ text: label, value }) => (
                  <button
                    className={`btn ${attempt[index] === value ? '' : 'secondary'}`}
                    key={value}
                    disabled={disabled}
                    aria-pressed={attempt[index] === value}
                    onClick={() => {
                      clearFeedback();
                      setAttempt((previous) => {
                        const next = [...previous];
                        next[index] = value;
                        return next;
                      });
                    }}
                    data-testid={`boolean-${index + 1}-${value}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SymbolMark({ file, number }: { file: string; number: number }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="seal-placeholder" role="img" aria-label={`Platzhalter für Geheimzeichen ${number}`}>
        <span>Bild-Platzhalter</span>
        <strong>{file}</strong>
      </div>
    );
  }

  return (
    <img
      src={`${import.meta.env.BASE_URL}${file}`}
      alt={`Geheimzeichen ${number}`}
      data-testid={`symbol-image-${number}`}
      onError={() => setFailed(true)}
    />
  );
}

function WorldviewModel({ center }: { center: 'earth' | 'sun' }) {
  const isEarth = center === 'earth';
  const centerName = isEarth ? 'Erde' : 'Sonne';
  const orbitColor = isEarth ? '#315b55' : '#ad853c';

  return (
    <figure className="world-model-figure" data-testid={`worldview-model-${center}`}>
      <figcaption>Abbildung {isEarth ? 'A' : 'B'}</figcaption>
      <svg viewBox="0 0 280 190" role="img" aria-label={`Schematische Darstellung mit ${centerName} im Mittelpunkt`}>
        <ellipse cx="140" cy="95" rx="108" ry="54" fill="none" stroke="#786342" strokeWidth="2" />
        <ellipse cx="140" cy="95" rx="76" ry="38" fill="none" stroke="#ad9362" strokeWidth="1" />
        <circle cx="32" cy="95" r="7" fill={orbitColor} />
        <circle cx="248" cy="95" r="7" fill={orbitColor} />
        <circle cx="140" cy="41" r="7" fill={orbitColor} />
        <circle cx="140" cy="149" r="7" fill={orbitColor} />
        <circle cx="140" cy="95" r="26" fill={isEarth ? '#315b55' : '#ad853c'} />
        <text x="140" y="100" textAnchor="middle" fill="#fff" fontSize="13">{centerName}</text>
      </svg>
      <span>{centerName} im Mittelpunkt</span>
    </figure>
  );
}

function JourneyMap({ focusWest = false }: { focusWest?: boolean }) {
  return (
    <figure className={`journey-map ${focusWest ? 'journey-map-focus' : ''}`} data-testid="display-schematic-routes">
      <figcaption>{focusWest ? 'Westwärts über den Atlantik' : 'Drei schematische Routen'}</figcaption>
      <svg viewBox="0 0 640 280" role="img" aria-label="Schematische Karte mit Routen über den Atlantik, um Afrika und um die Welt">
        <defs>
          <marker id="route-arrow-a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#87444c" />
          </marker>
          <marker id="route-arrow-b" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#315b55" />
          </marker>
          <marker id="route-arrow-c" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#ad853c" />
          </marker>
        </defs>
        <rect x="1" y="1" width="638" height="278" rx="8" fill="#e9dfc9" stroke="#b8a481" />
        <path d="M42 48 C66 27 110 28 127 48 L145 74 L137 101 L160 123 L145 148 L133 185 L110 219 L91 199 L78 160 L56 142 L43 105 Z" fill="#d2c09b" stroke="#a88e62" />
        <path d="M227 58 C245 40 273 37 295 45 L310 57 L303 72 L282 78 L266 92 L245 84 Z" fill="#d2c09b" stroke="#a88e62" />
        <path d="M270 94 L308 84 L340 102 L347 132 L330 158 L321 196 L296 225 L276 197 L267 164 L253 138 Z" fill="#d2c09b" stroke="#a88e62" />
        <path d="M316 54 C355 37 411 34 459 42 L503 58 L536 77 L522 97 L487 98 L455 89 L426 101 L399 89 L374 93 L350 78 L323 79 Z" fill="#d2c09b" stroke="#a88e62" />
        <path d="M498 145 L520 153 L528 170 L510 179 L493 167 Z" fill="#d2c09b" stroke="#a88e62" />
        <text x="82" y="70" className="map-label">Amerika</text>
        <text x="271" y="61" className="map-label">Europa</text>
        <text x="290" y="151" className="map-label">Afrika</text>
        <text x="426" y="75" className="map-label">Asien</text>
        <path d="M290 78 C245 64 187 69 145 104" fill="none" stroke="#87444c" strokeWidth={focusWest ? 5 : 3} markerEnd="url(#route-arrow-a)" className="route-a" />
        {!focusWest && (
          <>
            <path d="M290 78 C307 116 308 152 302 204 C326 181 351 151 381 115" fill="none" stroke="#315b55" strokeWidth="3" markerEnd="url(#route-arrow-b)" />
            <path d="M290 78 C246 64 187 69 145 104 C125 126 139 164 154 201 C220 239 338 241 432 188 C471 165 471 122 429 96 C385 73 337 70 290 78" fill="none" stroke="#ad853c" strokeWidth="3" markerEnd="url(#route-arrow-c)" />
          </>
        )}
      </svg>
      {!focusWest && (
        <div className="route-legend" aria-hidden="true">
          <span><i className="route-key route-key-a" />Route A</span>
          <span><i className="route-key route-key-b" />Route B</span>
          <span><i className="route-key route-key-c" />Route C</span>
        </div>
      )}
    </figure>
  );
}

export default App;