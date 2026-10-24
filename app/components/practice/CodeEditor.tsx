
"use client";

import { useCallback } from "react";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import { Code2, Play, RotateCcw } from "lucide-react";
import type { editor, KeyCode, KeyMod } from "monaco-editor";
import { CatIllustration } from "../../utils/static-data";

type Props = {
  code: string;
  setCode: (value: string) => void;
  onRun: () => void;
  onReset: () => void;
};

export function CodeEditor({
  code,
  setCode,
  onRun,
  onReset,
}: Props) {
  const defineTheme: BeforeMount = useCallback((monaco) => {
    monaco.editor.defineTheme("jsfp-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "C792EA" },
        { token: "keyword.control", foreground: "C792EA" },
        { token: "storage.type", foreground: "C792EA" },
        { token: "storage.modifier", foreground: "C792EA" },
        { token: "string", foreground: "C3E88D" },
        { token: "string.escape", foreground: "89DDFF" },
        { token: "number", foreground: "F78C6C" },
        { token: "regexp", foreground: "89DDFF" },
        { token: "comment", foreground: "676E95" },
        { token: "delimiter", foreground: "89DDFF" },
        { token: "operator", foreground: "89DDFF" },
        { token: "identifier", foreground: "D8C9F2" },
        { token: "type.identifier", foreground: "FFCB6B" },
      ],
      colors: {
        "editor.background": "#101016",
        "editor.foreground": "#D8C9F2",
        "editorLineNumber.foreground": "#575366",
        "editorLineNumber.activeForeground": "#C792EA",
        "editorCursor.foreground": "#C792EA",
        "editor.selectionBackground": "#8B63C766",
        "editor.inactiveSelectionBackground": "#8B63C733",
        "editor.lineHighlightBackground": "#FFFFFF08",
        "editorIndentGuide.background1": "#FFFFFF0D",
        "editorIndentGuide.activeBackground1": "#8B63C766",
        "editorBracketMatch.background": "#8B63C733",
        "editorBracketMatch.border": "#8B63C7",
        "editorWidget.background": "#191721",
        "editorWidget.border": "#393044",
        "editorSuggestWidget.background": "#191721",
        "editorSuggestWidget.border": "#393044",
        "editorSuggestWidget.selectedBackground": "#30263F",
        "editorHoverWidget.background": "#191721",
        "editorHoverWidget.border": "#393044",
      },
    });
  }, []);

  const handleMount: OnMount = useCallback(
    (editorInstance, monaco) => {
      editorInstance.addCommand(
        monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
        () => onRun()
      );
    },
    [onRun]
  );

  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101016]">
      {/* Editor header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#29223a] text-[#d1b6ff]">
            <Code2 size={14} />
          </span>
          <span>solution.js</span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-2 text-xs text-[#aaa5b8] transition hover:bg-white/[0.05]"
          >
            <RotateCcw size={13} />
            Reset
          </button>

          <button
            type="button"
            onClick={onRun}
            className="flex items-center gap-1.5 rounded-lg bg-[#8b63c7] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-[#8b63c7]/20 transition hover:bg-[#9b76d3]"
          >
            <Play size={13} fill="currentColor" />
            Run code
          </button>
        </div>
      </div>

      {/* Monaco JavaScript editor */}
      <div className="min-h-[460px]">
        <Editor
          height="460px"
          language="javascript"
          theme="jsfp-dark"
          value={code}
          beforeMount={defineTheme}
          onMount={handleMount}
          onChange={(value) => setCode(value ?? "")}
          loading={
            <div className="flex h-[460px] items-center justify-center text-sm text-[#aaa5b8]">
              Loading JavaScript editor...
            </div>
          }
          options={{
            automaticLayout: true,
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
            fontLigatures: true,
            lineHeight: 24,
            minimap: { enabled: false },
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            tabSize: 2,
            insertSpaces: true,
            detectIndentation: false,
            autoIndent: "full",
            formatOnPaste: true,
            formatOnType: true,
            bracketPairColorization: { enabled: true },
            guides: {
              indentation: true,
              bracketPairs: true,
            },
            matchBrackets: "always",
            quickSuggestions: { other: true, comments: false, strings: true },
            suggestOnTriggerCharacters: true,
            parameterHints: { enabled: true },
            folding: true,
            smoothScrolling: true,
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            renderLineHighlight: "all",
            padding: { top: 16, bottom: 16 },
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
          }}
        />
      </div>

      {/* Editor footer */}
      <div className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-2 text-[10px] text-[#777185]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#b99ae8]" />
        JavaScript
        <span className="hidden sm:inline">
          · Press Ctrl/⌘ + Enter to run
        </span>
        <span className="ml-auto">UTF-8</span>
      </div>

      {/* Decorative cat */}
      <div className="pointer-events-none absolute bottom-10 right-3 z-10 hidden w-[140px] opacity-30 sm:block">
        <CatIllustration type="editor" />
      </div>
    </div>
  );
}
