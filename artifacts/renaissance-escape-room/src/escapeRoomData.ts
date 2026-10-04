export type Choice = { text: string; value: string };
export type Hints = [string, string, string];
export type TaskType =
  | 'order'
  | 'chain'
  | 'single'
  | 'multi'
  | 'match'
  | 'fill'
  | 'boolean'
  | 'keyword';

export type Task = {
  title: string;
  prompt: string;
  type: TaskType;
  items: string[];
  choices?: Choice[];
  correct: string[];
  acceptedAnswers?: string[];
  hints: Hints;
  attemptFeedback?: string[];
  success: string;
  error: string;
  maxSelections?: number;
  autoHintAfter?: number;
  sealExam?: boolean;
  visual?: 'earth-worldview' | 'sun-worldview' | 'routes' | 'columbus-route';
};

export type Chapter = {
  id: string;
  title: string;
  short: string;
  description: string;
  content: string[];
  symbols: string[];
  tasks: Task[];
};

const hints = {
  single: [
    'Denk an die zentrale Aussage dieses Kapitels.',
    'Schließe Antworten aus, die etwas behaupten, das im Stoff nicht vorkam.',
    'Vergleiche die zwei plausibelsten Antworten noch einmal mit der Frage.',
  ] as Hints,
  multi: [
    'Lies jede Aussage einzeln und genau.',
    'Prüfe, welche Aussagen die Frage wirklich beantworten.',
    'Gehe die noch offenen Aussagen mit deinem Wissen durch.',
  ] as Hints,
  match: [
    'Vergleiche die Begriffe und Beschreibungen sorgfältig.',
    'Ordne zuerst die Aussagen zu, bei denen du sicher bist.',
    'Prüfe am Ende jede Zuordnung einzeln.',
  ] as Hints,
  order: [
    'Suche den Anfang und das Ende der Entwicklung.',
    'Überlege, was jeweils durch den vorherigen Schritt möglich wird.',
    'Prüfe die Reihenfolge Schritt für Schritt.',
  ] as Hints,
  chain: [
    'Beginne mit dem Auslöser der Entwicklung.',
    'Frage dich nach jedem Schritt: Was wird dadurch möglich?',
    'Wähle nur Bausteine, die wirklich zur Erklärung gehören.',
  ] as Hints,
};

const single = (
  title: string,
  prompt: string,
  items: string[],
  correct: string,
  options: { help?: Hints; success: string; error: string },
): Task => ({
  title,
  prompt,
  type: 'single',
  items,
  correct: [correct],
  hints: options.help ?? hints.single,
  success: options.success,
  error: options.error,
});

const multi = (
  title: string,
  prompt: string,
  items: string[],
  correct: string[],
  options: { help?: Hints; success: string; error: string },
): Task => ({
  title,
  prompt,
  type: 'multi',
  items,
  correct,
  maxSelections: correct.length,
  hints: options.help ?? hints.multi,
  success: options.success,
  error: options.error,
});

const order = (
  title: string,
  prompt: string,
  items: string[],
  correct: string[],
  options: { help?: Hints; success: string; error: string },
): Task => ({
  title,
  prompt,
  type: 'order',
  items,
  correct,
  hints: options.help ?? hints.order,
  success: options.success,
  error: options.error,
});

const chain = (
  title: string,
  prompt: string,
  items: string[],
  correct: string[],
  options: { help?: Hints; success: string; error: string; sealExam?: boolean },
): Task => ({
  title,
  prompt,
  type: 'chain',
  items,
  correct,
  maxSelections: correct.length,
  hints: options.help ?? hints.chain,
  success: options.success,
  error: options.error,
  sealExam: options.sealExam,
});

const match = (
  title: string,
  prompt: string,
  items: string[],
  choices: string[],
  correct: string[],
  options: { help?: Hints; success: string; error: string; visual?: Task['visual'] },
): Task => ({
  title,
  prompt,
  type: 'match',
  items,
  choices: choices.map((text, index) => ({ text, value: String(index) })),
  correct,
  hints: options.help ?? hints.match,
  success: options.success,
  error: options.error,
  visual: options.visual,
});

const keyword = (
  title: string,
  prompt: string,
  answer: string,
  acceptedAnswers: string[],
  help: Hints,
  options: { visual?: Task['visual']; success: string; autoHintAfter?: number },
): Task => ({
  title,
  prompt,
  type: 'keyword',
  items: [],
  correct: [answer],
  acceptedAnswers,
  hints: help,
  attemptFeedback: [
    'Fast – überprüfe die Schreibweise noch einmal.',
    'Fast – achte genau auf die Buchstabenfolge.',
    'Nutze die stärkere Schreibhilfe und tippe das Wort selbst ein.',
    'Lies die Schreibhilfe und gib das Schlüsselwort selbst ein.',
  ],
  success: options.success,
  error: 'Das Schlüsselwort stimmt noch nicht.',
  visual: options.visual,
  autoHintAfter: options.autoHintAfter ?? 2,
});

const boolean = (
  title: string,
  prompt: string,
  items: string[],
  correct: string[],
  options: { success: string; error: string },
): Task => ({
  title,
  prompt,
  type: 'boolean',
  items,
  correct,
  hints: [
    'Prüfe genau, was die Aussage behauptet.',
    'Vergleiche sie mit den historischen Zusammenhängen.',
    'Achte besonders darauf, was Magellan selbst und was seine Expedition tat.',
  ],
  success: options.success,
  error: options.error,
});

export const introCopy = [
  'Ein altes Manuskript ist aufgetaucht. Es stammt aus einer Zeit, in der sich Vorstellungen von Wissen und Welt veränderten.',
  'Die letzte Seite ist verschlüsselt.',
  'Löst die vier Kapitel und sammelt ihre geheimen Zeichen.',
  'Eure Lernlandkarte dürft ihr jederzeit benutzen.',
];

export const chapters: Chapter[] = [
  {
    id: 'druck',
    title: 'Wissen verbreitet sich',
    short: 'Buchdruck',
    description: 'Wie konnte eine neue Erfindung Wissen und Ideen schneller verbreiten?',
    content: [
      'Johannes Gutenberg entwickelte um 1450 den Buchdruck mit beweglichen Metallbuchstaben, den Lettern. Sie wurden zu Wörtern und Texten zusammengesetzt, nach dem Druck auseinandergenommen und wiederverwendet.',
      'Texte konnten dadurch schneller und in vielen gleichen Exemplaren hergestellt werden als beim Abschreiben von Hand. Wissen, Ideen und Neuigkeiten verbreiteten sich schneller. Gedruckte Bücher konnten trotzdem Fehler enthalten; handgeschriebene Bücher verschwanden nicht sofort.',
    ],
    symbols: ['symbol_01.png', 'symbol_02.png'],
    tasks: [
      order(
        'Eine Erfindung verändert die Verbreitung von Wissen',
        'Bringe die drei Schritte in die richtige Reihenfolge: von den beweglichen Buchstaben bis zur Verbreitung von Wissen. Alle drei Schritte gehören dazu; ordne sie mit den Pfeilen.',
        [
          'Wissen und Neuigkeiten können sich deshalb schneller verbreiten.',
          'Die beweglichen Metallbuchstaben werden zu Wörtern zusammengesetzt.',
          'Texte können dadurch schneller und in vielen gleichen Exemplaren gedruckt werden.',
        ],
        [
          'Die beweglichen Metallbuchstaben werden zu Wörtern zusammengesetzt.',
          'Texte können dadurch schneller und in vielen gleichen Exemplaren gedruckt werden.',
          'Wissen und Neuigkeiten können sich deshalb schneller verbreiten.',
        ],
        {
          help: [
            'Am Anfang stehen die einzelnen beweglichen Metallbuchstaben.',
            'Überlege, was nach dem Zusammensetzen der Buchstaben möglich wird.',
            'Schneller gedruckte Texte können sich weiter verbreiten.',
          ],
          success: 'Genau: Bewegliche Buchstaben machen den Druck schneller; dadurch kann Wissen mehr Menschen erreichen.',
          error: 'Beginne mit den Buchstaben. Was kann nach dem Zusammensetzen gedruckt werden, und was folgt daraus?',
        },
      ),
      keyword(
        'Schlüsselwort: die beweglichen Buchstaben',
        'Wie nennt man die einzelnen beweglichen Metallbuchstaben beim Buchdruck?',
        'Lettern',
        ['Lettern'],
        [
          'Das Wort beginnt mit L und hat sieben Buchstaben.',
          'Achte auf die Buchstabenfolge: L – e – t – t – e – r – n.',
          'Das Wort heißt „Lettern“. Tippe es jetzt selbst in das Feld ein.',
        ],
        { success: 'Richtig: Die beweglichen Metallbuchstaben heißen Lettern.' },
      ),
      multi(
        'Ein Gelehrter kritisiert gedruckte Bücher',
        'Er findet handgeschriebene Bücher wertvoller und schöner. Welche zwei Argumente erklären trotzdem, warum sich der Buchdruck durchsetzen konnte?',
        [
          'Texte konnten schneller vervielfältigt werden.',
          'Wissen konnte mehr Menschen erreichen.',
          'Gedruckte Bücher enthielten grundsätzlich keine Fehler.',
          'Seit dem Buchdruck konnte jeder Mensch lesen.',
          'Handgeschriebene Bücher verschwanden sofort vollständig.',
        ],
        ['0', '1'],
        {
          help: [
            'Denke an die Herstellung und die Verbreitung von Büchern.',
            'Gesucht sind Vorteile, die sich aus mehreren Exemplaren ergeben.',
            'Wähle die Aussagen, die weder Fehlerfreiheit noch sofortiges Lesen für alle behaupten.',
          ],
          success: 'Gedruckte Texte ließen sich schneller vervielfältigen und konnten mehr Menschen erreichen.',
          error: 'Prüfe, welche Aussagen echte Folgen des Druckens sind und welche übertreiben.',
        },
      ),
      keyword(
        'Schlüsselwort: der Erfinder',
        'Welcher Mann entwickelte um 1450 den Buchdruck mit beweglichen Metallbuchstaben?',
        'Gutenberg',
        ['Gutenberg', 'Johannes Gutenberg'],
        [
          'Der gesuchte Nachname beginnt mit G.',
          'Erfindung und Erfinder stehen im Kapitel „Wissen verbreitet sich“.',
          'Der Name lautet Johannes Gutenberg. Tippe den Namen selbst ein.',
        ],
        { success: 'Richtig: Johannes Gutenberg entwickelte den Buchdruck mit beweglichen Lettern.' },
      ),
      chain(
        'Siegelprüfung: Eine neue Idee verbreitet sich',
        'Ein Gelehrter entwickelt um 1500 eine neue Idee. Wähle drei Bausteine und ordne sie so, dass sie erklären, warum seine Idee mehr Menschen erreichen kann als 100 Jahre zuvor.',
        [
          'Viele gleiche Exemplare können entstehen.',
          'Jeder Mensch muss seiner Idee zustimmen.',
          'Seine Idee kann gedruckt werden.',
          'Handschriften sind nun verboten.',
          'Die Idee kann sich schneller verbreiten.',
        ],
        [
          'Seine Idee kann gedruckt werden.',
          'Viele gleiche Exemplare können entstehen.',
          'Die Idee kann sich schneller verbreiten.',
        ],
        {
          success: 'Das Siegel öffnet sich: Du hast die Folgen des Buchdrucks sinnvoll verknüpft.',
          error: 'Beginne mit dem Drucken der Idee. Überlege dann, was viele gleiche Exemplare bewirken.',
          sealExam: true,
        },
      ),
    ],
  },
  {
    id: 'forschung',
    title: 'Naturwissenschaftliche Forschung',
    short: 'Forschung',
    description: 'Was verändert sich, wenn Gelehrte überliefertes Wissen selbst überprüfen?',
    content: [
      'Wissen über den menschlichen Körper wurde lange stark aus alten Büchern übernommen. Um 1500 begannen einige Gelehrte, überliefertes Wissen stärker selbst zu überprüfen.',
      'Leonardo da Vinci untersuchte Körper verstorbener Menschen, beobachtete Knochen, Muskeln, Organe und das Herz und fertigte genaue Zeichnungen an. Sein Forschungsweg: beobachten → untersuchen → überprüfen → neues Wissen.',
      'Leonardo veröffentlichte seine anatomischen Forschungen nicht. Deshalb hatten sie zunächst kaum Auswirkungen auf die Medizin. Veröffentlichtes Wissen konnte durch den Buchdruck verbreitet werden.',
    ],
    symbols: ['symbol_03.png', 'symbol_04.png'],
    tasks: [
      multi(
        'Ein historischer Forschungsfall',
        'In einem alten medizinischen Buch steht eine Erklärung über den Körper. Leonardo beobachtet bei einer Untersuchung etwas anderes. Wie würde er nach der neuen Art zu forschen vorgehen? Wähle drei passende Schritte.',
        [
          'Die eigene Beobachtung genau untersuchen.',
          'Die Aussage des alten Buches überprüfen.',
          'Die Beobachtung ignorieren, weil das Buch älter ist.',
          'Den Körper genau zeichnen und mit bisherigen Vorstellungen vergleichen.',
          'Das alte Buch verbrennen.',
        ],
        ['0', '1', '3'],
        {
          help: [
            'Gesucht ist ein Vorgehen, das eigene Beobachtung ernst nimmt.',
            'Leonardo untersuchte und zeichnete, statt eine Aussage nur zu übernehmen.',
            'Wähle die Schritte, die Beobachten, Überprüfen und genaues Festhalten verbinden.',
          ],
          success: 'Leonardo beobachtete selbst, überprüfte die alte Erklärung und hielt seine Beobachtungen in Zeichnungen fest.',
          error: 'Eine alte Aussage wird nicht einfach übernommen oder verworfen: Was sollte untersucht und überprüft werden?',
        },
      ),
      order(
        'Der neue Forschungsweg',
        'Ordne die Schritte einer Untersuchung vom genauen Beobachten bis zum Ergebnis.',
        ['Überprüfen', 'Neues Wissen', 'Beobachten', 'Untersuchen'],
        ['Beobachten', 'Untersuchen', 'Überprüfen', 'Neues Wissen'],
        {
          success: 'Der Ablauf zeigt, wie aus Beobachtungen geprüftes neues Wissen entstehen kann.',
          error: 'Was geschieht zuerst, bevor eine Beobachtung überprüft werden kann?',
        },
      ),
      match(
        'Folgen der Forschung',
        'Ordne jede Handlung ihrer Folge zu.',
        [
          'Leonardo untersucht menschliche Körper.',
          'Leonardo zeichnet seine Beobachtungen genau auf.',
          'Leonardo veröffentlicht seine anatomischen Forschungen nicht.',
        ],
        [
          'Er gewinnt neue Erkenntnisse.',
          'Sein Wissen wird festgehalten.',
          'Seine Erkenntnisse verbreiten sich zunächst kaum.',
        ],
        ['0', '1', '2'],
        {
          success: 'Die Folgen hängen davon ab, ob Wissen gewonnen, festgehalten und weitergegeben wird.',
          error: 'Unterscheide zwischen Erkenntnisse gewinnen, Wissen festhalten und Wissen verbreiten.',
        },
      ),
      keyword(
        'Schlüsselwort: Wissen verbreiten',
        'Leonardo gewinnt neues Wissen. Es erreicht aber kaum andere Mediziner. Nenne die Erfindung aus dem Kapitel „Wissen verbreitet sich“, die dabei helfen könnte.',
        'Buchdruck',
        ['Buchdruck'],
        [
          'Denke an das Kapitel „Wissen verbreitet sich“.',
          'Gesucht ist die Möglichkeit, Texte in vielen gleichen Exemplaren herzustellen.',
          'Die Erfindung heißt Buchdruck. Tippe sie selbst ein.',
        ],
        {
          success: 'Richtig: Durch den Buchdruck konnten neue Erkenntnisse mehr Menschen erreichen.',
          autoHintAfter: 1,
        },
      ),
      chain(
        'Forschung und Buchdruck verbinden',
        'Ordne die Bausteine so, dass sie erklären, wie Forschung und Buchdruck zusammenwirken. Zwei Aussagen passen nicht.',
        [
          'Neue Erkenntnisse können mehr Menschen erreichen.',
          'Forschung erzeugt neues Wissen.',
          'Bücher machen jede Erkenntnis automatisch richtig.',
          'Gedruckte Texte können Wissen verbreiten.',
          'Alle alten Bücher müssen vernichtet werden.',
        ],
        [
          'Forschung erzeugt neues Wissen.',
          'Gedruckte Texte können Wissen verbreiten.',
          'Neue Erkenntnisse können mehr Menschen erreichen.',
        ],
        {
          success: 'Du hast zwei Entwicklungen verbunden: Wissen wird gewonnen und kann verbreitet werden.',
          error: 'Überlege zuerst, was Forschung hervorbringt, und dann, was Drucktexte damit tun können.',
        },
      ),
      single(
        'Siegelprüfung · Teil 1: eine neue Art zu forschen',
        'Zwei Forscher erklären ihre Arbeit. Wer steht stärker für die Veränderungen um 1500?',
        [
          'Forscher A: „In einem alten Buch steht es so. Deshalb muss es stimmen.“',
          'Forscher B: „In einem alten Buch steht es so. Ich untersuche selbst, ob es stimmt.“',
        ],
        '1',
        {
          success: 'Forscher B überprüft das überlieferte Wissen selbst. Begründe nun deine Wahl.',
          error: 'Wer übernimmt die Aussage nicht einfach, sondern untersucht sie selbst?',
        },
      ),
      multi(
        'Siegelprüfung · Teil 2: begründen',
        'Wähle zwei Begründungen, die zu Forscher B passen.',
        [
          'Er beobachtet selbst.',
          'Er überprüft überliefertes Wissen.',
          'Er glaubt grundsätzlich nichts mehr.',
          'Er liest keine Bücher.',
          'Er kennt bereits alle richtigen Antworten.',
        ],
        ['0', '1'],
        {
          help: [
            'Denk an den Unterschied zwischen Forscher A und Forscher B.',
            'Forscher B untersucht etwas selbst und prüft eine ältere Aussage.',
            'Wähle genau diese beiden Vorgehensweisen.',
          ],
          success: 'Das Siegel öffnet sich: Forscher B verbindet eigene Beobachtung mit der Prüfung überlieferten Wissens.',
          error: 'Forscher B lehnt nicht jedes Buch ab. Was tut er stattdessen selbst?',
        },
      ),
    ].map((task, index, tasks) => index >= tasks.length - 2 ? { ...task, sealExam: true } : task),
  },
  {
    id: 'weltbild',
    title: 'Ein neues Bild vom Weltall',
    short: 'Weltbild',
    description: 'Welche Beobachtungen verändern Erklärungen über Erde, Sonne und Weltall?',
    content: [
      'Die Kugelgestalt der Erde war bereits lange bekannt. Ein Schiff verschwindet am Horizont von unten nach oben; bei einer Mondfinsternis ist der Schatten der Erde rund.',
      'Das geozentrische Weltbild stellte die Erde in den Mittelpunkt. Ptolemäus entwickelte dieses Modell in der Antike. Kopernikus beschrieb ein heliozentrisches Modell, in dem die Erde wie andere Planeten um die Sonne kreist. Er veröffentlichte seine Studien 1543.',
      'Das neue Modell widersprach der damaligen kirchlichen Lehre. Galileo Galilei unterstützte es später mit weiteren Beobachtungen.',
    ],
    symbols: ['symbol_05.png', 'symbol_06.png'],
    tasks: [
      single(
        'Beobachtungen deuten',
        'Ein Schiff fährt hinter den Horizont: Der untere Teil verschwindet zuerst, der Mast zuletzt. Bei einer Mondfinsternis ist der Schatten der Erde rund. Welche Schlussfolgerung unterstützen beide Beobachtungen?',
        [
          'Die Erde ist kugelförmig.',
          'Die Erde steht im Mittelpunkt des Weltalls.',
          'Die Sonne kreist um die Erde.',
          'Kolumbus hat Amerika erreicht.',
        ],
        '0',
        {
          help: [
            'Beide Beobachtungen geben einen Hinweis auf die Form der Erde.',
            'Achte beim Schiff darauf, welcher Teil zuerst verschwindet.',
            'Die Hinweise beziehen sich auf die Gestalt unseres Planeten, nicht auf seine Stellung im Weltall.',
          ],
          success: 'Richtig: Beide Beobachtungen stützen die Kugelgestalt der Erde, die schon lange vor Kolumbus bekannt war.',
          error: 'Die Beobachtungen handeln von der Form der Erde, nicht davon, was im Weltall im Mittelpunkt steht.',
        },
      ),
      keyword(
        'Schlüsselwort: Erde im Mittelpunkt',
        'Wie heißt das Weltbild, in dem die Erde im Mittelpunkt steht?',
        'geozentrisch',
        ['geozentrisch'],
        [
          'Das gesuchte Fachwort beginnt mit „geo“.',
          'Achte auf die Endung: „…zentrisch“.',
          'Das Wort heißt „geozentrisch“. Tippe es jetzt selbst ein.',
        ],
        { visual: 'earth-worldview', success: 'Richtig: Geozentrisch bedeutet, dass die Erde im Mittelpunkt steht.' },
      ),
      match(
        'Zwei Modelle vergleichen',
        'Welcher Himmelskörper steht im jeweiligen Weltbild in der Mitte? Ordne jedem Fachwort Erde oder Sonne zu.',
        ['Heliozentrisch', 'Geozentrisch'],
        ['Erde', 'Sonne'],
        ['1', '0'],
        {
          help: [
            'Die beiden Weltbilder unterscheiden sich darin, welcher Himmelskörper im Mittelpunkt steht.',
            'Achte auf die Wortanfänge „helio“ und „geo“.',
            '„Helio“ bedeutet Sonne, „geo“ bedeutet Erde. „Zentrisch“ bezieht sich auf den Mittelpunkt.',
          ],
          success: 'Richtig: Im heliozentrischen Weltbild steht die Sonne im Mittelpunkt, im geozentrischen die Erde.',
          error: 'Die Zuordnung stimmt noch nicht. Überlege, auf welchen Himmelskörper sich das jeweilige Fachwort bezieht.',
        },
      ),
      single(
        'Ein neues Modell und die Kirche',
        'Warum führte das neue Modell des Weltalls zu einem Konflikt mit der damaligen kirchlichen Lehre?',
        [
          'Weil es der damaligen kirchlichen Auslegung widersprach.',
          'Weil es zeigte, dass die Erde eine Kugel ist.',
          'Weil es neue Seewege nach Indien vorschlug.',
          'Weil es die Beobachtung des Himmels verbot.',
        ],
        '0',
        {
          success: 'Richtig: Das neue Modell widersprach der damaligen kirchlichen Auslegung.',
          error: 'Der Konflikt entstand durch eine unterschiedliche Erklärung der Stellung der Erde im Weltall.',
        },
      ),
      keyword(
        'Schlüsselwort: Sonne im Mittelpunkt',
        'Wie heißt das Weltbild, in dem die Erde wie andere Planeten um die Sonne kreist?',
        'heliozentrisch',
        ['heliozentrisch'],
        [
          'Das Fachwort beginnt mit „helio“.',
          'Achte auf den Wortbaustein „…zentrisch“.',
          'Das Wort heißt „heliozentrisch“. Tippe es jetzt selbst ein.',
        ],
        { visual: 'sun-worldview', success: 'Richtig: Das Modell mit der Sonne im Mittelpunkt heißt heliozentrisch.' },
      ),
      keyword(
        'Schlüsselwort: der Gelehrte',
        'Welcher Gelehrte beschrieb das Modell, bei dem die Erde wie andere Planeten um die Sonne kreist?',
        'Kopernikus',
        ['Kopernikus', 'Nikolaus Kopernikus'],
        [
          'Gesucht ist ein Familienname mit K.',
          'Der Gelehrte veröffentlichte seine Studien 1543.',
          'Der Name lautet Nikolaus Kopernikus. Tippe „Kopernikus“ oder den vollständigen Namen selbst ein.',
        ],
        { success: 'Richtig: Nikolaus Kopernikus beschrieb das heliozentrische Modell.' },
      ),
      match(
        'Im Manuskript haben sich Fehler eingeschlichen',
        'Ordne jedem falschen Satz die passende Korrektur zu. Prüfe genau: Zwei Antworten sind ebenfalls falsch und bleiben übrig. Jede richtige Korrektur passt nur zu einem Satz.',
        [
          'Kopernikus übernahm das geozentrische Weltbild.',
          'In seinem Modell stand die Erde im Mittelpunkt.',
          'Das neue Modell entsprach der damaligen kirchlichen Lehre.',
          'Galileo widerlegte später das Modell vollständig.',
        ],
        [
          'Das Modell widersprach der damaligen kirchlichen Lehre.',
          'Kopernikus bewies erstmals, dass die Erde eine Kugel ist.',
          'Galileo unterstützte das neue Weltbild später mit Beobachtungen.',
          'Kopernikus beschrieb das heliozentrische Weltbild.',
          'Galileo entwickelte das geozentrische Weltbild.',
          'In diesem Modell steht die Sonne im Mittelpunkt.',
        ],
        ['3', '5', '0', '2'],
        {
          help: [
            'Prüfe bei jedem Satz, welches Modell und welcher Mittelpunkt genannt werden.',
            'Denke daran, dass das neue Modell der damaligen kirchlichen Lehre widersprach.',
            'Galileo unterstützte das Modell später mit Beobachtungen; er widerlegte es nicht.',
          ],
          success: 'Die Fehler sind berichtigt: Kopernikus beschrieb das Modell mit der Sonne im Mittelpunkt; Galileo unterstützte es später.',
          error: 'Vergleiche die Aussagen mit den beiden Modellen und Galileos späteren Beobachtungen.',
        },
      ),
      chain(
        'Siegelprüfung: eine Aussage richtigstellen',
        'Die Aussage behauptet: „Um 1500 entdeckten die Menschen, dass die Erde eine Kugel ist. Deshalb entwickelte Kopernikus sein neues Modell.“ Wähle drei Satzbausteine und ordne sie zu einer fachlich richtigen Korrektur.',
        [
          'Die Kugelgestalt der Erde war schon lange bekannt.',
          'Erst Kopernikus entdeckte, dass die Erde kugelförmig ist.',
          'Kopernikus beschrieb ein neues Modell des Weltalls.',
          'Dadurch entdeckten Europäer erstmals Amerika.',
          'In diesem Modell kreist die Erde wie andere Planeten um die Sonne.',
        ],
        [
          'Die Kugelgestalt der Erde war schon lange bekannt.',
          'Kopernikus beschrieb ein neues Modell des Weltalls.',
          'In diesem Modell kreist die Erde wie andere Planeten um die Sonne.',
        ],
        {
          help: [
            'Die Aussage vermischt das Wissen über die Erdgestalt mit Kopernikus’ neuem Modell.',
            'Die Erdgestalt war schon bekannt. Neu war die Erklärung der Planetenbewegung.',
            'Ordne erst das bereits bekannte Wissen und dann Kopernikus’ neue Erklärung.',
          ],
          success: 'Das Siegel öffnet sich: Du hast den historischen Fehler erkannt und die Aussage richtiggestellt.',
          error: 'Die Kugelgestalt der Erde war nicht die neue Erkenntnis. Was erklärte Kopernikus stattdessen?',
          sealExam: true,
        },
      ),
    ],
  },
  {
    id: 'fahrten',
    title: 'Europäer erkunden die Welt',
    short: 'Entdeckungsfahrten',
    description: 'Warum suchten europäische Seefahrer neue Wege, und was veränderten ihre Reisen?',
    content: [
      'Europäische Seefahrer suchten neue Seewege nach Indien und Asien. Kolumbus wollte Indien erreichen, indem er nach Westen segelte. Das spanische Königspaar unterstützte ihn unter anderem mit dem Ziel, neue Länder, Reichtümer und Menschen für das Christentum zu gewinnen.',
      'Kolumbus brach 1492 mit drei Schiffen auf und erreichte Inseln der Bahamas. Er glaubte, einen Teil Asiens erreicht zu haben. Amerika war bereits von Menschen bewohnt. Spätere Reisen erweiterten das geografische Wissen der Europäer.',
      'Vasco da Gama erreichte Indien auf dem Seeweg um Afrika. Magellans Expedition führte zur ersten Weltumsegelung; Magellan selbst starb während der Reise.',
    ],
    symbols: ['symbol_07.png', 'symbol_08.png'],
    tasks: [
      keyword(
        'Kolumbus erreicht Inseln',
        'Kolumbus wollte Indien erreichen. Welche Inselgruppe erreichte er tatsächlich 1492 bei seiner ersten Landung nach der Überquerung des Atlantiks?',
        'Bahamas',
        ['Bahamas', 'die Bahamas', 'Bahama-Inseln', 'Bahamainseln', 'Inseln der Bahamas'],
        [
          'Gesucht ist eine Inselgruppe in der Karibik, nicht Kolumbus’ ursprüngliches Reiseziel.',
          'Der Name der Inselgruppe beginnt mit B und hat sieben Buchstaben.',
          'Die Inselgruppe heißt Bahamas. Tippe den Namen selbst ein.',
        ],
        {
          success: 'Richtig: Kolumbus erreichte 1492 zunächst Inseln der Bahamas. Er glaubte jedoch, einen Teil Asiens erreicht zu haben.',
        },
      ),
      multi(
        'Warum unterstützte Spanien Kolumbus?',
        'Wähle die drei Ziele des spanischen Königspaars.',
        [
          'Neue Länder für Spanien gewinnen.',
          'Reichtümer erwerben.',
          'Menschen zum Christentum bekehren.',
          'Beweisen, dass die Erde rund ist.',
          'Wissenschaftlich untersuchen, ob Amerika existiert.',
          'Die erste Weltumsegelung durchführen.',
        ],
        ['0', '1', '2'],
        {
          help: [
            'Denke an politische, wirtschaftliche und religiöse Ziele.',
            'Gesucht sind Länder, Reichtum und Religion.',
            'Die Kugelgestalt der Erde oder eine Weltumsegelung waren keine Ziele dieser Reise.',
          ],
          success: 'Die Ziele waren neue Länder, Reichtümer und die Verbreitung des Christentums.',
          error: 'Prüfe, welche drei Ziele das Königspaar mit der Reise verband.',
        },
      ),
      order(
        'Kolumbus’ Irrtumskette',
        'Ordne die Stationen von Kolumbus’ ursprünglichem Ziel bis zur späteren Erkenntnis der Europäer.',
        [
          'Er glaubt, einen Teil Asiens erreicht zu haben.',
          'Kolumbus will Indien erreichen.',
          'Spätere Europäer erkennen, dass es ein für sie neuer Kontinent ist.',
          'Er erreicht 1492 Inseln der Bahamas.',
          'Er segelt westwärts über den Atlantik.',
        ],
        [
          'Kolumbus will Indien erreichen.',
          'Er segelt westwärts über den Atlantik.',
          'Er erreicht 1492 Inseln der Bahamas.',
          'Er glaubt, einen Teil Asiens erreicht zu haben.',
          'Spätere Europäer erkennen, dass es ein für sie neuer Kontinent ist.',
        ],
        {
          success: 'Die Reihenfolge zeigt Kolumbus’ Ziel, seine Deutung und die spätere Erkenntnis der Europäer.',
          error: 'Ordne zuerst Ziel und Entscheidung. Was geschieht nach der Ankunft auf den Bahamas?',
        },
      ),
      match(
        'Eine Aussage über Kolumbus korrigieren',
        'In jedem Satz steckt ein Fehler. Ordne die passende Korrektur zu. Amerika war bereits von Menschen bewohnt.',
        [
          'Kolumbus wollte beweisen, dass die Erde rund ist.',
          'Kolumbus wusste sofort, dass er einen neuen Kontinent erreicht hatte.',
          'Vor Kolumbus lebten keine Menschen in Amerika.',
        ],
        [
          'Er suchte einen westlichen Seeweg nach Indien.',
          'Er glaubte, einen Teil Asiens erreicht zu haben.',
          'Amerika war bereits von Menschen bewohnt.',
        ],
        ['0', '1', '2'],
        {
          help: [
            'Vergleiche die Aussagen mit Kolumbus’ ursprünglichem Ziel.',
            'Kolumbus glaubte selbst, in Asien angekommen zu sein.',
            'Die Gebiete waren nicht unbewohnt: Dort lebten schon lange Menschen.',
          ],
          success: 'Die Irrtümer sind korrigiert: Kolumbus suchte Indien, deutete die Ankunft als Asien und traf auf bereits bewohnte Gebiete.',
          error: 'Unterscheide zwischen Kolumbus’ Ziel, seiner eigenen Deutung und der Bevölkerung Amerikas.',
        },
      ),
      keyword(
        'Schlüsselwort: die Fahrt nach Westen',
        'Welcher Seefahrer brach 1492 nach Westen auf, um Indien zu erreichen, und landete auf Inseln der Bahamas?',
        'Kolumbus',
        ['Kolumbus', 'Christoph Kolumbus'],
        [
          'Gesucht ist der Seefahrer, der die erreichten Inseln für einen Teil Asiens hielt.',
          'Der Name beginnt mit K und steht mit der Reise von 1492 in Verbindung.',
          'Der Name lautet Christoph Kolumbus. Tippe „Kolumbus“ oder den vollständigen Namen selbst ein.',
        ],
        { success: 'Richtig: Christoph Kolumbus brach 1492 westwärts über den Atlantik auf.' },
      ),
      boolean(
        'Richtig oder falsch?',
        'Entscheide, ob die Aussage stimmt.',
        ['Magellan war der erste Mensch, der die Erde umsegelte.'],
        ['false'],
        {
          success: 'Richtig erkannt: Die Aussage ist falsch. Prüfe nun, was Magellans Expedition tatsächlich vollbrachte.',
          error: 'Unterscheide zwischen Magellan selbst und der Expedition, die er anführte.',
        },
      ),
      single(
        'Magellans Expedition',
        'Welche Aussage beschreibt die erste Weltumsegelung fachlich richtig?',
        [
          'Magellans Expedition führte zur ersten Weltumsegelung; Magellan selbst starb während der Reise.',
          'Magellan vollendete die Weltumsegelung allein.',
          'Die Expedition kehrte um, bevor sie die Welt umrundet hatte.',
          'Kolumbus führte die erste Weltumsegelung an.',
        ],
        '0',
        {
          success: 'Genau: Die Expedition vollendete die Weltumsegelung; Magellan selbst starb unterwegs.',
          error: 'Die Leistung gehört zur Expedition. Magellan selbst überlebte die Reise nicht.',
        },
      ),
      single(
        'Forschung und Weltbild verbinden',
        'Was haben Leonardos Untersuchungen und das neue Modell des Weltalls gemeinsam?',
        [
          'Überlieferte Vorstellungen wurden durch eigene Beobachtungen und Untersuchungen überprüft.',
          'Beide wollten beweisen, dass alle alten Bücher falsch waren.',
          'Beide beschäftigten sich vor allem mit Entdeckungsreisen.',
          'Beide lehnten Bücher grundsätzlich ab.',
        ],
        '0',
        {
          help: [
            'Vergleiche, wie beide zu neuem Wissen kamen.',
            'Es geht um eigene Beobachtungen und das Prüfen älterer Vorstellungen.',
            'Beide überprüften bestimmte überlieferte Erklärungen, nicht alle Bücher.',
          ],
          success: 'Diese Verbindung zeigt eine gemeinsame Veränderung: Überliefertes wurde stärker selbst überprüft.',
          error: 'Weder Leonardo noch die Gelehrten lehnten grundsätzlich alle Bücher ab. Worauf stützten sie neue Erklärungen?',
        },
      ),
      chain(
        'Siegelprüfung: Warum veränderten die Fahrten das Weltwissen?',
        'Wähle vier Bausteine und ordne sie als Ursache-Wirkungs-Kette. Zwei Aussagen gehören nicht in die Kette.',
        [
          'Das geografische Wissen der Europäer erweitert und verändert sich.',
          'Europäische Seefahrer suchen neue Seewege nach Asien.',
          'Erst jetzt erkennen Menschen, dass die Erde kugelförmig ist.',
          'Europäische Seefahrer erreichen Gebiete, die ihnen bisher unbekannt waren.',
          'Vor Kolumbus lebten keine Menschen in Amerika.',
          'Karten und bisherige Vorstellungen reichen nicht mehr aus.',
        ],
        [
          'Europäische Seefahrer suchen neue Seewege nach Asien.',
          'Europäische Seefahrer erreichen Gebiete, die ihnen bisher unbekannt waren.',
          'Karten und bisherige Vorstellungen reichen nicht mehr aus.',
          'Das geografische Wissen der Europäer erweitert und verändert sich.',
        ],
        {
          help: [
            'Beginne mit dem Ziel der Seefahrer.',
            'Überlege, was mit Karten geschah, als Europäer neue Routen und Gebiete kennenlernten.',
            'Die Erde war schon vorher als kugelförmig bekannt; Amerika war bereits bewohnt.',
          ],
          success: 'Das Siegel öffnet sich: Die Fahrten erweiterten das geografische Wissen der Europäer.',
          error: 'Achte auf die zwei historischen Fehler in den Ablenkbausteinen.',
          sealExam: true,
        },
      ),
    ],
  },
];

export const finalCopy = {
  title: 'Das Manuskript ist geöffnet',
  prompt: 'Ihr habt das Manuskript geöffnet.\n\nAber warum wirkte diese Zeit überhaupt neu?',
  cards: [
    ['BUCHDRUCK', 'Texte vervielfältigen'],
    ['FORSCHUNG', 'selbst beobachten und überprüfen'],
    ['WELTBILD', 'Erde und Sonne neu erklären'],
    ['ENTDECKUNGSFAHRTEN', 'geografisches Wissen erweitern'],
  ],
  lead: 'Erklärt die Leitfrage zuerst mit euren eigenen Worten.',
  question: 'Warum hatten Menschen um 1500 das Gefühl, in einer neuen Zeit zu leben?',
  think: 'Bezieht mindestens drei der vier Bereiche in eure gemeinsame Erklärung ein. Veränderungen wurden nicht von allen Menschen gleichermaßen wahrgenommen.',
  help1: [
    'Durch den Buchdruck …',
    'Einige Gelehrte beobachteten …',
    'Das Bild vom Weltall …',
    'Durch die Entdeckungsfahrten …',
  ],
  help2: [
    'Texte und Ideen konnten sich schneller verbreiten.',
    'Einige Gelehrte überprüften überliefertes Wissen stärker selbst.',
    'Neue Beobachtungen stellten alte Vorstellungen vom Weltall infrage.',
    'Die Fahrten erweiterten das geografische Wissen der Europäer.',
  ],
  solution:
    'Um 1500 veränderte sich in mehreren Bereichen der Umgang mit Wissen und Welt. Durch den Buchdruck konnten sich Wissen und neue Ideen schneller verbreiten. Einige Gelehrte beobachteten und untersuchten stärker selbst und überprüften überliefertes Wissen. Neue Beobachtungen stellten alte Vorstellungen vom Weltall infrage. Entdeckungsfahrten erweiterten außerdem das Wissen der Europäer über die Welt. Diese Veränderungen betrafen nicht alle Menschen gleichermaßen.',
  end: 'Wenn du diese Zusammenhänge erklären kannst, bist du für diesen Teil des Tests gut vorbereitet.',
};