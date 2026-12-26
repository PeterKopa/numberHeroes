"use strict";

const NumberHeroesLanguage = (() => {
  const defaultLanguage = "de";
  const languageNames = Object.freeze({ de: "Deutsch", en: "English" });
  const translations = {
    operations: { de: "Rechenarten", en: "Operations" },
    operation: {
      de: { multiply: "× Mal", divide: ": Geteilt", add: "+ Plus bis 100", subtract: "- Minus bis 100" },
      en: { multiply: "× Multiply", divide: "÷ Divide", add: "+ Add to 100", subtract: "− Subtract to 100" },
    },
    symbols: {
      de: { multiply: "×", divide: ":", add: "+", subtract: "-" },
      en: { multiply: "×", divide: "÷", add: "+", subtract: "−" },
    },
    spoken: {
      de: { multiply: "mal", divide: "geteilt durch", add: "plus", subtract: "minus", negative: "minus" },
      en: { multiply: "times", divide: "divided by", add: "plus", subtract: "minus", negative: "negative" },
    },
    groupNames: { de: { add: "Plus", subtract: "Minus" }, en: { add: "Addition", subtract: "Subtraction" } },
    groupId: { de: "Gruppen-ID", en: "Group ID" },
    groups: { de: "Gruppen", en: "Groups" },
    operator: { de: "Rechenart", en: "Operation" },
    negative: { de: "Negative Zahlen", en: "Negative numbers" },
    toggleSign: { de: "Minus ein- oder ausschalten", en: "Toggle minus sign" },
    selectOperation: { de: "Wähle mindestens eine Rechenart.", en: "Choose at least one operation." },
    invalidSettings: { de: "Wähle 4–8 Aufgaben und 10–120 Sekunden.", en: "Choose 4–8 questions and 10–120 seconds." },
    pageTitle: { de: "NumberHeroes – Rechenrennen", en: "NumberHeroes – Math Race" },
    pageDescription: {
      de: "Übe die vier Grundrechenarten beim winterlichen Figurenrennen.",
      en: "Practise all four operations in a winter race.",
    },
    language: { de: "Sprache", en: "Language" },
    rules: { de: "Spielregeln", en: "Rules" },
    welcomeIntro: { de: "Das kleine", en: "Winter" },
    welcomeRace: { de: "Rechenrennen", en: "Math Race" },
    welcomeCopy: {
      de: "Wähle deine Rechenarten und bring die Winterhelden mit richtigen Antworten ins Ziel.",
      en: "Pick your operations and help the winter heroes reach the finish with correct answers.",
    },
    tables: { de: "Zahlenreihen", en: "Times tables" },
    chooseTables: { de: "Wähle deine Reihen", en: "Choose your tables" },
    tableHeroes: { de: "Jede Reihe hat eine eigene Figur.", en: "Each table has its own hero." },
    settings: { de: "Runde einstellen", en: "Round settings" },
    gameMode: { de: "Spielmodus", en: "Game mode" },
    mode: {
      de: { race: "Gruppe für Gruppe", mixed: "Gemischt", transfer: "Größere Aufgaben", practice: "Wiederholung" },
      en: { race: "One group at a time", mixed: "Mixed", transfer: "Bonus", practice: "Practice" },
    },
    modeHint: {
      de: "Gemischt wechselt nach jeder Aufgabe die Gruppe.",
      en: "In Mixed mode, the group changes after each question.",
    },
    questionsPerTable: { de: "Aufgaben pro Gruppe", en: "Questions per group" },
    questionsPerRound: { de: "Aufgaben pro Runde", en: "Questions per round" },
    questions: { de: n => n === 1 ? "1 Aufgabe" : `${n} Aufgaben`, en: n => n === 1 ? "1 question" : `${n} questions` },
    timePerTable: { de: "Zeit pro Gruppe", en: "Time per group" },
    timePerRound: { de: "Zeit pro Runde", en: "Time per round" },
    secondsShort: { de: n => `${n} Sek.`, en: n => `${n} sec` },
    seconds: { de: n => `${n} Sekunden`, en: n => `${n} seconds` },
    bonus: { de: "Größere Aufgaben", en: "Bonus questions" },
    bonusHint: { de: "Optional und ohne Zeitlimit", en: "Optional and untimed" },
    enterRace: { de: "Zum Rennen", en: "Go to the race" },
    selectAll: { de: "Alle auswählen", en: "Select all" },
    clearAll: { de: "Alle abwählen", en: "Clear all" },
    selectOne: { de: "Wähle mindestens eine Reihe.", en: "Choose at least one table." },
    selectTwo: { de: "Wähle für Gemischt mindestens zwei Gruppen.", en: "Choose at least two groups for Mixed mode." },
    selected: {
      de: n => n === 1 ? "1 Gruppe ausgewählt" : `${n} Gruppen ausgewählt`,
      en: n => n === 1 ? "1 group selected" : `${n} groups selected`,
    },
    tableName: { de: n => `${n}er-Reihe`, en: n => `${n} times table` },
    tableShort: { de: n => `${n}er`, en: n => `${n}×` },
    mixedRound: { de: n => `Gemischte Runde ${n}`, en: n => `Mixed round ${n}` },
    mixedProgress: {
      de: (n, total) => `Gemischte Runde ${n} von ${total}`,
      en: (n, total) => `Mixed round ${n} of ${total}`,
    },
    readyMixed: { de: "Bereit zum Gruppenwechsel?", en: "Ready for a mix of groups?" },
    readyHero: { de: name => `${name} ist bereit!`, en: name => `${name} is ready!` },
    startRound: { de: "Runde starten", en: "Start round" },
    practiceTitle: { de: "Aufgaben wiederholen", en: "Practise these questions" },
    practiceReady: { de: "Bereit zum Üben?", en: "Ready to practise?" },
    startPractice: { de: "Übung starten", en: "Start practice" },
    bonusReady: { de: "Eine Extra-Aufgabe", en: "A bonus question" },
    bonusCopy: { de: "Nimm dir so viel Zeit, wie du brauchst.", en: "Take as much time as you need." },
    startBonus: { de: "Aufgabe starten", en: "Start question" },
    skip: { de: "Überspringen", en: "Skip" },
    endTraining: { de: "Training beenden", en: "End training" },
    track: {
      de: (n, total) => `${n} von ${total} Streckenabschnitten`,
      en: (n, total) => `${n} of ${total} race sections`,
    },
    questionNumber: { de: (n, total) => `Aufgabe ${n} von ${total}`, en: (n, total) => `Question ${n} of ${total}` },
    answerLabel: {
      de: (expression, question) => `Ergebnis für ${expression}, ${question.toLowerCase()}`,
      en: (expression, question) => `Answer for ${expression}, ${question.toLowerCase()}`,
    },
    answerError: { de: "Gib eine ganze Zahl ein.", en: "Enter a whole number." },
    timeRemaining: { de: "Verbleibende Zeit", en: "Time remaining" },
    untimed: { de: "Ohne Zeitlimit", en: "Untimed" },
    pause: { de: "Pause", en: "Pause" },
    pauseCopy: { de: "Die Uhr wartet auf dich.", en: "The clock will wait for you." },
    resume: { de: "Weiterspielen", en: "Resume" },
    abort: { de: "Runde abbrechen", en: "Stop round" },
    roundResult: {
      de: { complete: "Runde geschafft!", timeout: "Die Zeit ist um", aborted: "Runde abgebrochen" },
      en: { complete: "Round complete!", timeout: "Time is up", aborted: "Round stopped" },
    },
    score: { de: (n, total) => `${n} von ${total}`, en: (n, total) => `${n} out of ${total}` },
    roundScore: {
      de: (n, total) => `${n} von ${total} Aufgaben richtig.`,
      en: (n, total) => `${n} out of ${total} correct.`,
    },
    yourAnswer: { de: n => `Deine Antwort: ${n}`, en: n => `Your answer: ${n}` },
    viewResults: { de: "Zum Ergebnis", en: "View results" },
    next: { de: "Weiter", en: "Next" },
    resultsTitle: { de: "Dein Ergebnis", en: "Your results" },
    answeredCorrectly: { de: "richtig gelöst", en: "correct" },
    newTraining: { de: "Neues Training", en: "New training" },
    podiumTitle: { de: "Dein Siegerpodest", en: "Your podium" },
    podiumRule: {
      de: "Bei gleich vielen richtigen Antworten entscheidet die Zeit.",
      en: "Time breaks a tie between groups with the same number of correct answers.",
    },
    emptyPodium: {
      de: "Hier landen deine stärksten Gruppen, wenn du eine Runde mit richtigen Antworten beendest.",
      en: "Your strongest groups appear here when you finish a round with correct answers.",
    },
    allTables: { de: "Alle Gruppen ansehen", en: "See all groups" },
    mixedTime: {
      de: "Die Zeit ist die Summe der Antwortzeiten für richtig gelöste Aufgaben.",
      en: "The time adds up how long you took to answer correctly.",
    },
    mixedAborted: {
      de: "Rangliste ausgesetzt wegen abgebrochenem Training.",
      en: "Ranking suspended due to aborted training.",
    },
    roundTime: {
      de: "Die Zeit ist die Dauer der Runde ohne Pausen.",
      en: "The time shows how long the round took, excluding pauses.",
    },
    place: { de: "Platz", en: "Place" },
    table: { de: "Gruppe", en: "Group" },
    open: { de: "Offen", en: "Unanswered" },
    time: { de: "Zeit", en: "Time" },
    unranked: { de: "Keine gewerteten Gruppen.", en: "No ranked groups." },
    tableQuestionCount: { de: n => `${n} Aufgaben pro Gruppe`, en: n => `${n} questions per group` },
    tableScore: { de: (n, total) => `${n} von ${total} richtig`, en: (n, total) => `${n} out of ${total} correct` },
    practicePanel: { de: "Noch mal üben", en: "Practise again" },
    practiceUntimed: { de: "Ohne Zeitlimit üben", en: "Practise without a timer" },
    practiceState: {
      de: { open: "Noch offen", retry: "Neuer Versuch", solved: "Richtig gelöst" },
      en: { open: "Still unanswered", retry: "Try again", solved: "Solved" },
    },
    noPractice: {
      de: "In diesem Training gibt es keine Aufgaben zum Wiederholen.",
      en: "There are no questions to practise from this session.",
    },
    practiceRemaining: {
      de: n => n === 1 ? "Eine Aufgabe kannst du noch einmal probieren." : `${n} Aufgaben kannst du noch einmal probieren.`,
      en: n => n === 1 ? "You can try one question again." : `You can try ${n} questions again.`,
    },
    allPractised: {
      de: "Du hast alle Wiederholungsaufgaben richtig gelöst!",
      en: "You got all the practice questions right!",
    },
    shareResults: { de: "Ergebnis teilen", en: "Share results" },
    format: { de: "Format", en: "Format" },
    copy: { de: "Kopieren", en: "Copy" },
    download: { de: "Herunterladen", en: "Download" },
    copyLabel: { de: "Bericht zum manuellen Kopieren", en: "Report for manual copying" },
    offline: { de: "Auch offline spielbar · Ohne Konto", en: "Works offline · No account needed" },
    buildVersion: {
      de: version => `Version ${version}`,
      en: version => `Version ${version}`,
    },
    buildCommit: {
      de: (commit, tag) => tag ? `Build ${commit} · letzter Tag: ${tag}` : `Build ${commit}`,
      en: (commit, tag) => tag ? `Build ${commit} · last tag: ${tag}` : `Build ${commit}`,
    },
    siteUsage: {
      de: "Aufruf: node prepare-site.cjs <Git-Ref> <neuer Zielordner>",
      en: "Usage: node prepare-site.cjs <Git ref> <new output directory>",
    },
    siteMissingBuildInfo: {
      de: "Der ausgewählte Commit unterstützt die Versionsanzeige noch nicht.",
      en: "The selected commit does not support the build display yet.",
    },
    siteUnsafeAsset: {
      de: path => `Unsicherer Pfad unter assets/: ${path}`,
      en: path => `Unsafe path under assets/: ${path}`,
    },
    verifyResult: { de: "Ergebnis prüfen", en: "Check results" },
    github: { de: "Projekt auf GitHub", en: "Project on GitHub" },
    privacy: { de: "Datenschutz", en: "Privacy" },
    privacyGame: {
      de: "Das Spiel läuft ohne Konto, Werbung und Analyse-Tracking. Einstellungen, Aufgaben, Antworten und Spielzeiten werden im Browser verarbeitet. Beim Neuladen wird das laufende Spiel zurückgesetzt.",
      en: "The game runs without an account, ads, or analytics tracking. Settings, questions, answers, and times are processed in your browser. Reloading resets the current game.",
    },
    privacyResults: {
      de: "Wenn du dein Ergebnis kopierst, herunterlädst oder eine Prüfsumme kontrollierst, geschieht das auf deinem Gerät.",
      en: "Copying or downloading your results and checking a checksum all happen on your device.",
    },
    privacyHosting: {
      de: "Beim Aufruf der Online-Version erhält der Hostingdienst OpenAI technische Verbindungsdaten wie deine IP-Adresse, Browserdaten und den Zeitpunkt des Abrufs.",
      en: "When you open the online version, the hosting provider, OpenAI, receives technical connection data such as your IP address, browser details, and the time of the request.",
    },
    hostingPrivacy: { de: "Datenschutzhinweise von OpenAI", en: "OpenAI Privacy Policy" },
    howToPlay: { de: "So spielst du", en: "How to play" },
    rulesTables: {
      de: "Wähle 4 bis 8 Aufgaben pro Runde. Mal und Geteilt teilen sich jede gewählte Reihe. Plus und Minus sind eigene Gruppen mit Zehnerübergang. Gemischt wechselt nach jeder Aufgabe die Gruppe.",
      en: "Pick 4 to 8 questions per round. Multiplication and division share each table. Addition and subtraction each form a group and always cross a ten. Mixed mode changes groups after each question.",
    },
    rulesAnswer: {
      de: "Starte jede Runde, wenn du bereit bist. Mit der Minus-Taste kannst du das Vorzeichen ändern, wenn negative Zahlen erlaubt sind. Gib die Antwort ein und drücke Enter oder OK.",
      en: "Start each round when you're ready. With negative numbers enabled, use the minus button to change the sign. Type your answer and press Enter or OK.",
    },
    rulesResults: {
      de: "Nach der Runde siehst du die Lösungen. Bei deinem Ergebnis kannst du Aufgaben noch einmal in Ruhe üben.",
      en: "Check the answers after each round. Use your results to practise questions at your own pace.",
    },
    understood: { de: "Verstanden", en: "Got it" },
    verifyInput: {
      de: "Füge dein Ergebnis zusammen mit der Prüfsumme ein.",
      en: "Paste your full results with the checksum.",
    },
    close: { de: "Schließen", en: "Close" },
    verifyChecksum: { de: "Prüfsumme prüfen", en: "Check checksum" },
    checksumPending: { de: "Prüfsumme wird berechnet …", en: "Calculating the checksum…" },
    checksumReady: { de: "Prüfsumme eingefügt.", en: "Checksum added." },
    checksumUnavailable: {
      de: "Dieser Browser konnte keine Prüfsumme berechnen.",
      en: "This browser could not calculate a checksum.",
    },
    verifyPending: { de: "Prüfsumme wird geprüft …", en: "Checking the checksum…" },
    verifyValid: { de: "Bericht und Prüfsumme stimmen überein.", en: "The report matches its checksum." },
    verifyInvalid: {
      de: "Die Prüfsumme passt nicht zum Text. Der Bericht wurde möglicherweise verändert.",
      en: "The checksum does not match the text. The report may have been changed.",
    },
    verifyMissing: {
      de: "Im Text steht keine eindeutige NumberHeroes-Prüfsumme.",
      en: "The text does not contain a single NumberHeroes checksum.",
    },
    verifyUnchecked: {
      de: "Dieser Bericht wurde bewusst ohne Prüfsumme exportiert und ist nicht verifizierbar.",
      en: "This report was exported without a checksum and cannot be verified.",
    },
    verifyUnavailable: {
      de: "Dieser Browser konnte die Prüfsumme nicht prüfen.",
      en: "This browser could not verify the checksum.",
    },
    copied: { de: "Ergebnis kopiert.", en: "Results copied." },
    copyFallback: {
      de: shortcut => `Dein Ergebnis ist markiert. Kopiere es mit ${shortcut} oder dem Kopiermenü.`,
      en: shortcut => `Your results are selected. Copy them with ${shortcut} or the copy menu.`,
    },
    controlKey: { de: "Strg", en: "Ctrl" },
    downloadName: { de: "numberheroes-rennen", en: "numberheroes-race" },
    status: {
      de: { waiting: "Bereit", running: "Läuft", paused: "Pausiert", complete: "Beendet", timeout: "Zeit abgelaufen", aborted: "Abgebrochen", correct: "Richtig", wrong: "Falsch", shown: "Offen (gezeigt)", unseen: "Offen (nicht gezeigt)" },
      en: { waiting: "Ready", running: "In progress", paused: "Paused", complete: "Completed", timeout: "Time expired", aborted: "Stopped", correct: "Correct", wrong: "Incorrect", shown: "Unanswered (shown)", unseen: "Unanswered (not shown)" },
    },
    report: {
      de: {
        title: "NumberHeroes – Mein Rennen", date: "Datum", rows: "Reihen", settings: "Einstellungen",
        setup: (count, mixed, time, bonus) => `${count} Aufgaben pro ${mixed ? "Runde" : "Gruppe"}, ${time} s, Größere Aufgaben ${bonus ? "an" : "aus"}`,
        mixedTotals: "Gemischte Runden", raceTotals: "Rechenrennen",
        totals: n => `${n.correct} richtig, ${n.wrong} falsch, ${n.shown} offen (gezeigt), ${n.unseen} offen (nicht gezeigt)`,
        rowResults: "Ergebnisse nach Gruppen",
        tieRule: "Bei gleicher Anzahl richtiger Antworten entscheidet die Summe der Antwortzeiten für diese Aufgaben.",
        mixedHeaders: ["Platz", "Gruppe", "Richtig", "Falsch", "Offen (gezeigt)", "Offen (nicht gezeigt)", "Zeit für richtige Antworten (ms)"],
        ranking: "Gruppenvergleich", unranked: "Keine gewerteten Gruppen.",
        rankingHeaders: ["Platz", "Gruppe", "Richtig", "Aktive Zeit (ms)"],
        review: "Aufgaben zum Wiederholen", noReview: "Keine aus den Rennen.",
        status: "Status", limit: "Zeitlimit", noLimit: "keins", active: "Aktive Zeit", pauses: "Pausen", tasks: "Aufgaben",
        pauseCount: (n, ms) => `${n} (${ms} ms insgesamt)`,
        pauseDetail: (after, ms) => `Pause nach ${after} ms aktiver Zeit: ${ms} ms`,
        taskHeaders: ["Rechnung", "Ergebnis", "Antwort", "Status", "Antwortzeit (ms)"],
        taskHeadersMixed: ["Gruppe", "Rechnung", "Ergebnis", "Antwort", "Status", "Antwortzeit (ms)"],
        csvHeaders: mixed => [
          "Datum", "Spielmodus", "Gewählte Reihen", mixed ? "Aufgaben pro Runde" : "Aufgaben pro Gruppe",
          "Eingestelltes Zeitlimit (s)", "Größere Aufgaben aktiviert", "Runde", "Typ", "Gruppe", "Rundenstatus", "Zeitlimit (s)",
          "Aktive Dauer (ms)", "Pausenanzahl", "Pausendauer (ms)", "Pausen (JSON)", "Richtig", "Falsch",
          "Offen gezeigt", "Offen nicht gezeigt", "Platz in Gruppe", "Zeit für Platzwertung (ms)", "Rechnung",
          "Erwartet", "Antwort", "Aufgabenstatus", "Antwortzeit (ms)", "Zur Wiederholung vorgeschlagen",
        ],
        yes: "ja", no: "nein", race: "Rennen", checksum: "Prüfsumme",
      },
      en: {
        title: "NumberHeroes – My Race", date: "Date", rows: "Tables", settings: "Settings",
        setup: (count, mixed, time, bonus) => `${count} questions per ${mixed ? "round" : "group"}, ${time} s, bonus questions ${bonus ? "on" : "off"}`,
        mixedTotals: "Mixed rounds", raceTotals: "Math race",
        totals: n => `${n.correct} correct, ${n.wrong} incorrect, ${n.shown} unanswered (shown), ${n.unseen} unanswered (not shown)`,
        rowResults: "Results by group",
        tieRule: "For groups with the same number of correct answers, the shorter total time for those answers wins.",
        mixedHeaders: ["Place", "Group", "Correct", "Incorrect", "Unanswered (shown)", "Unanswered (not shown)", "Time for correct answers (ms)"],
        ranking: "Group rankings", unranked: "No ranked groups.",
        rankingHeaders: ["Place", "Group", "Correct", "Active time (ms)"],
        review: "Questions to practise", noReview: "None from the races.",
        status: "Status", limit: "Time limit", noLimit: "none", active: "Active time", pauses: "Pauses", tasks: "Questions",
        pauseCount: (n, ms) => `${n} (${ms} ms total)`,
        pauseDetail: (after, ms) => `Pause after ${after} ms of active time: ${ms} ms`,
        taskHeaders: ["Question", "Expected answer", "Your answer", "Status", "Response time (ms)"],
        taskHeadersMixed: ["Group", "Question", "Expected answer", "Your answer", "Status", "Response time (ms)"],
        csvHeaders: mixed => [
          "Date", "Game mode", "Selected tables", mixed ? "Questions per round" : "Questions per group",
          "Configured time limit (s)", "Bonus questions enabled", "Round", "Type", "Group", "Round status", "Time limit (s)",
          "Active duration (ms)", "Number of pauses", "Pause duration (ms)", "Pauses (JSON)", "Correct", "Incorrect",
          "Unanswered shown", "Unanswered not shown", "Place in group", "Ranking time (ms)", "Question",
          "Expected answer", "Your answer", "Question status", "Response time (ms)", "Suggested for practice",
        ],
        yes: "yes", no: "no", race: "Race", checksum: "Checksum",
      },
    },
    reportUsage: {
      de: "Prüfe genau eine Berichtsdatei oder übergib den Bericht über die Standardeingabe.",
      en: "Check exactly one report file or pass the report through standard input.",
    },
    reportUnreadable: {
      de: reason => `Bericht konnte nicht gelesen werden: ${reason}`,
      en: reason => `Could not read the report: ${reason}`,
    },
    verdict: {
      de: { valid: "stimmt überein", invalid: "Abweichung", missing: "ungeprüft", unchecked: "ungeprüft" },
      en: { valid: "matches", invalid: "mismatch", missing: "unchecked", unchecked: "unchecked" },
    },
  };

  const dictionaries = Object.fromEntries(Object.keys(languageNames).map(language => [
    language, Object.fromEntries(Object.entries(translations).map(([key, values]) => [
      key, values[language] ?? values[defaultLanguage],
    ])),
  ]));

  function detectLanguage(preferences, fallback = defaultLanguage) {
    for (const locale of preferences) {
      const language = locale.toLowerCase().split(/[-_.]/)[0];
      if (Object.hasOwn(languageNames, language)) return language;
    }
    return fallback;
  }

  function messagesFor(language) {
    return dictionaries[Object.hasOwn(languageNames, language) ? language : defaultLanguage];
  }

  return { detectLanguage, languageNames, messagesFor };
})();

if (typeof module !== "undefined" && module.exports) module.exports = NumberHeroesLanguage;
