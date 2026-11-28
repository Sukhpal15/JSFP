
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Footer } from "../components/layout/Footer";
import { PracticeWorkspace } from "../components/practice/PracticeWorkspace";
import { useGlobalSearch } from "../components/layout/SearchContext";
import { questions } from "../utils/static-data";

export default function PracticeClient({
  initialCategory,
}: {
  initialCategory: string;
}) {
  const { search } = useGlobalSearch();

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [selectedId, setSelectedId] = useState(
    () =>
      questions.find((question) => question.category === initialCategory)?.id ??
      questions[0].id
  );
  const [code, setCode] = useState(
    () =>
      questions.find((question) => question.category === initialCategory)
        ?.starter ?? questions[0].starter
  );
  const [output, setOutput] = useState("");
  const [catVoiceEnabled, setCatVoiceEnabled] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [questionPanelWidth, setQuestionPanelWidth] = useState(190);
  const [isResizingQuestions, setIsResizingQuestions] = useState(false);

  const catAudioRef = useRef<{
    error: HTMLAudioElement;
    success: HTMLAudioElement;
  } | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const runIdRef = useRef(0);
  const hasOutputRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);
  const messageHandlerRef = useRef<
    ((event: MessageEvent) => void) | null
  >(null);

  const practiceLayoutRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveCategory(initialCategory);

    const firstQuestion =
      initialCategory === "All Questions"
        ? questions[0]
        : questions.find((question) => question.category === initialCategory);

    if (firstQuestion) {
      setSelectedId(firstQuestion.id);
      setCode(firstQuestion.starter);
      setOutput("");
      setShowHint(false);
    }
  }, [initialCategory]);

  useEffect(() => {
    setCatVoiceEnabled(
      window.localStorage.getItem("jsfp-cat-voice") === "enabled"
    );

    catAudioRef.current = {
      error: new Audio("/sounds/cat-error.mp3"),
      success: new Audio("/sounds/cat-success.mp3"),
    };

    return () => {
      runIdRef.current++;

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }

      if (messageHandlerRef.current) {
        window.removeEventListener(
          "message",
          messageHandlerRef.current
        );
      }

      iframeRef.current?.remove();
      iframeRef.current = null;
    };
  }, []);

  function toggleCatVoice(enabled: boolean) {
    setCatVoiceEnabled(enabled);

    window.localStorage.setItem(
      "jsfp-cat-voice",
      enabled ? "enabled" : "disabled"
    );
  }

  function playCatVoice(isError: boolean) {
    if (!catVoiceEnabled || !catAudioRef.current) return;

    const audio = isError
      ? catAudioRef.current.error
      : catAudioRef.current.success;

    audio.currentTime = 0;
    void audio.play().catch(() => { });
  }

  const currentQuestion =
    questions.find((question) => question.id === selectedId) ??
    questions[0];

  const filteredQuestions = useMemo(
    () =>
      questions.filter(
        (question) =>
          (activeCategory === "All Questions" ||
            question.category === activeCategory) &&
          question.title.toLowerCase().includes(search.toLowerCase())
      ),
    [activeCategory, search]
  );

  function stopExecution() {
    runIdRef.current++;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (messageHandlerRef.current) {
      window.removeEventListener(
        "message",
        messageHandlerRef.current
      );
      messageHandlerRef.current = null;
    }

    iframeRef.current?.remove();
    iframeRef.current = null;
  }

  function selectQuestion(question: (typeof questions)[number]) {
    stopExecution();
    setSelectedId(question.id);
    setCode(question.starter);
    setOutput("");
    setShowHint(false);
  }

  function runCode() {
    stopExecution();
    hasOutputRef.current = false;
    const currentRunId = runIdRef.current;

    setOutput("Running your code…");

    const iframe = document.createElement("iframe");

    // Allow JavaScript and native browser dialogs.
    // Deliberately do not add "allow-same-origin".
    iframe.setAttribute("sandbox", "allow-scripts allow-modals");
    iframe.setAttribute("aria-hidden", "true");
    iframe.title = "JavaScript execution sandbox";

    Object.assign(iframe.style, {
      position: "fixed",
      left: "0",
      bottom: "0",
      width: "1px",
      height: "1px",
      opacity: "0",
      border: "0",
      pointerEvents: "none",
    });

    iframeRef.current = iframe;

    /*
     * User code runs inside this iframe's JavaScript realm.
     * Therefore alert(), prompt(), and confirm() are native
     * browser functions, rather than asynchronous React dialogs.
     */
    const iframeDocument = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>JSFP JavaScript Runner</title>
</head>
<body>
<script>
(() => {
  const MAX_OUTPUT_LINES = 1000;
  const NEWLINE = String.fromCharCode(10);

  const lines = [];
  let droppedLines = 0;
  let hasRun = false;

  function format(value) {
    if (typeof value === "string") return value;
    if (value === undefined) return "undefined";
    if (typeof value === "function") {
      return value.toString();
    }

    try {
      const result = JSON.stringify(value, null, 2);
      return result === undefined ? String(value) : result;
    } catch {
      return String(value);
    }
  }

  function sendOutput() {
    const text =
      lines.join(NEWLINE) +
      (droppedLines > 0
        ? NEWLINE + NEWLINE +
          "Output limit reached. " +
          droppedLines +
          " additional messages suppressed."
        : "");

    parent.postMessage(
      {
        __jsfp: true,
        type: "output",
        text
      },
      "*"
    );
  }

  function addOutput(args) {
    if (lines.length < MAX_OUTPUT_LINES) {
      lines.push(args.map(format).join(" "));
      sendOutput();
    } else {
      droppedLines++;
    }
  }

  const customConsole = {
    log: (...args) => addOutput(args),
    info: (...args) => addOutput(args),
    debug: (...args) => addOutput(args),
    warn: (...args) => addOutput(args),
    error: (...args) => addOutput(args),
    dir: (value) => addOutput([value]),
    table: (value) => addOutput([value]),

    clear: () => {
      lines.length = 0;
      droppedLines = 0;
      sendOutput();
    },

    assert: (condition, ...args) => {
      if (!condition) {
        addOutput(["Assertion failed:", ...args]);
      }
    }
  };

  window.addEventListener("message", async (event) => {
    const data = event.data;

    if (
      !data ||
      data.__jsfp !== true ||
      data.type !== "run" ||
      hasRun
    ) {
      return;
    }

    hasRun = true;

    try {
      /*
       * This Function is created inside the iframe.
       * Native prompt/alert/confirm are available globally.
       *
       * The async wrapper allows users to write await too,
       * but it is NOT required for native dialogs.
       */
      const execute = new Function(
        "console",
        "return (async () => {" +
          NEWLINE +
          data.code +
          NEWLINE +
          "})()"
      );

      const result = await execute(customConsole);

      if (result !== undefined) {
        addOutput([result]);
      }

      parent.postMessage(
        { __jsfp: true, type: "done" },
        "*"
      );
    } catch (error) {
      parent.postMessage(
        {
          __jsfp: true,
          type: "error",
          text:
            error instanceof Error
              ? error.name + ": " + error.message
              : String(error)
        },
        "*"
      );
    }
  });

  parent.postMessage(
    { __jsfp: true, type: "ready" },
    "*"
  );
})();
<\/script>
</body>
</html>`;

    let finished = false;

    function cleanup() {
      if (finished) return;

      finished = true;

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      if (messageHandlerRef.current === handleMessage) {
        window.removeEventListener("message", handleMessage);
        messageHandlerRef.current = null;
      }

      iframe.remove();

      if (iframeRef.current === iframe) {
        iframeRef.current = null;
      }
    }

    function handleMessage(event: MessageEvent) {
      // Accept messages only from this execution iframe.
      if (event.source !== iframe.contentWindow) return;

      const data = event.data;

      if (!data || data.__jsfp !== true) return;
      if (finished || runIdRef.current !== currentRunId) return;

      if (data.type === "ready") {
        iframe.contentWindow?.postMessage(
          {
            __jsfp: true,
            type: "run",
            code,
          },
          "*"
        );

        return;
      }

      if (data.type === "output") {
        hasOutputRef.current = true;
        setOutput(data.text || "");
        return;
      }

      if (data.type === "done") {
        if (!hasOutputRef.current) {    // add this block
          setOutput(
            "Code ran successfully, but nothing was printed. Use console.log() to see values."
          );
        }

        cleanup();
        playCatVoice(false);
        return;
      }

      if (data.type === "error") {
        cleanup();
        setOutput(data.text || "An unknown JavaScript error occurred.");
        playCatVoice(true);
      }
    }

    messageHandlerRef.current = handleMessage;
    window.addEventListener("message", handleMessage);

    // This timeout handles code that yields to the event loop.
    timeoutRef.current = window.setTimeout(() => {
      if (finished || runIdRef.current !== currentRunId) return;

      cleanup();

      setOutput(
        "Execution stopped after 15 seconds. Your code may be " +
        "taking too long or waiting for an operation to finish."
      );

      playCatVoice(true);
    }, 15000);

    iframe.srcdoc = iframeDocument;
    document.body.appendChild(iframe);
  }

  function resetCode() {
    stopExecution();
    setCode(currentQuestion.starter);
    setOutput("");
  }

  return (
    <>
      <PracticeWorkspace
        currentQuestion={currentQuestion}
        filteredQuestions={filteredQuestions}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        selectQuestion={selectQuestion}
        code={code}
        setCode={setCode}
        output={output}
        catVoiceEnabled={catVoiceEnabled}
        setCatVoiceEnabled={toggleCatVoice}
        runCode={runCode}
        resetCode={resetCode}
        showHint={showHint}
        setShowHint={setShowHint}
        questionPanelWidth={questionPanelWidth}
        setQuestionPanelWidth={setQuestionPanelWidth}
        isResizingQuestions={isResizingQuestions}
        setIsResizingQuestions={setIsResizingQuestions}
        practiceLayoutRef={practiceLayoutRef}
      />

      <Footer />
    </>
  );
}
