import React, { useRef, useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import * as monaco from "monaco-editor"; // 👈 important for snippets
import "./App.css"; // import the CSS file

const JUDGE0_BASE = "https://ce.judge0.com";

const JUDGE0_LANGUAGE_IDS = {
  python: 71,
  java: 62,
  cpp: 54,
  c: 50,
  javascript: 63,
};

const TEMPLATES = {
  python: `print("Hello, Python!")`,
  java: `class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}`,
  cpp: `#include <iostream>
using namespace std;
int main() {
    cout << "Hello, C++!";
    return 0;
}`,
  c: `#include <stdio.h>
int main() {
    printf("Hello, C!");
    return 0;
}`,
  javascript: `console.log("Hello, JavaScript!")`,
  html: `<!DOCTYPE html>
<html>
  <head><title>Hello</title></head>
  <body><h1>Hello, HTML!</h1></body>
</html>`,
  css: `body { background-color: lightblue; }`,
};

// Monaco ke liye language mapping
const LANGUAGE_MAP = {
  python: "python",
  java: "java",
  cpp: "cpp",
  c: "c",
  javascript: "javascript",
  html: "html",
  css: "css",
};

export default function MultiLanguageCompiler() {
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(TEMPLATES["python"]);
  const [cssCode, setCssCode] = useState(TEMPLATES["css"]);
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [theme, setTheme] = useState("vs-dark");
  const [activeTab, setActiveTab] = useState("editor");
  const iframeRef = useRef(null);

  // 👇 Custom snippets register karo
  useEffect(() => {
    // Java snippet: sout
    monaco.languages.registerCompletionItemProvider("java", {
      provideCompletionItems: () => {
        return {
          suggestions: [
            {
              label: "sout",
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: 'System.out.println(${1:msg});',
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              documentation: "Prints a message to the console",
            },
          ],
        };
      },
    });

    // Python snippet: print
    monaco.languages.registerCompletionItemProvider("python", {
      provideCompletionItems: () => {
        return {
          suggestions: [
            {
              label: "print",
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: 'print("${1:msg}")',
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              documentation: "Python print statement",
            },
          ],
        };
      },
    });

    // C snippet: printf
    monaco.languages.registerCompletionItemProvider("c", {
      provideCompletionItems: () => {
        return {
          suggestions: [
            {
              label: "printf",
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: 'printf("${1:msg}\\n");',
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              documentation: "C printf statement",
            },
          ],
        };
      },
    });

    // C++ snippet: cout
    monaco.languages.registerCompletionItemProvider("cpp", {
      provideCompletionItems: () => {
        return {
          suggestions: [
            {
              label: "cout",
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: 'cout << "${1:msg}" << endl;',
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              documentation: "C++ cout statement",
            },
          ],
        };
      },
    });
  }, []);

  const runCode = async () => {
    if (language === "html") {
      const htmlContent = `
        <html>
          <head><style>${cssCode}</style></head>
          <body>${code}</body>
        </html>`;
      if (iframeRef.current) iframeRef.current.srcdoc = htmlContent;
      setActiveTab("output");
      return;
    }

    setIsRunning(true);
    setOutput("Running...");

    try {
      const response = await fetch(
        `${JUDGE0_BASE}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language_id: JUDGE0_LANGUAGE_IDS[language],
            source_code: code,
            stdin: stdin,
          }),
        }
      );

      const result = await response.json();
      setOutput(
        result.stdout || result.stderr || result.compile_output || "No output"
      );
    } catch (error) {
      setOutput("Error: " + error.message);
    } finally {
      setIsRunning(false);
      setActiveTab("output");
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1 className="title">🌐 Multi-Language Online Compiler</h1>
        <div className="controls">
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setCode(TEMPLATES[e.target.value]);
            }}
            className="dropdown"
          >
            {Object.keys(TEMPLATES).map((lang) => (
              <option key={lang} value={lang}>
                {lang.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            onClick={() => setTheme(theme === "vs-dark" ? "light" : "vs-dark")}
            className="btn toggle-btn"
          >
            {theme === "vs-dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
          <button
            onClick={runCode}
            disabled={isRunning}
            className="btn run-btn"
          >
            {isRunning ? "Running..." : "▶ Run"}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="main">
        {/* Left - Editor */}
        <div className="editor-panel">
          <div className="tab-bar">
            <TabButton
              label="Editor"
              active={activeTab === "editor"}
              onClick={() => setActiveTab("editor")}
            />
            {language === "html" && (
              <TabButton
                label="CSS"
                active={activeTab === "css"}
                onClick={() => setActiveTab("css")}
              />
            )}
          </div>
          <div className="editor-container">
            {activeTab === "editor" && (
              <Editor
                height="100%"
                width="100%"
                language={LANGUAGE_MAP[language]}
                value={code}
                onChange={(val) => setCode(val)}
                theme={theme}
                options={{
                  fontSize: 16,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  suggestOnTriggerCharacters: true,
                  quickSuggestions: true,
                  autoClosingBrackets: "always",
                  autoClosingQuotes: "always",
                  formatOnType: true,
                  tabSize: 4,
                }}
              />
            )}
            {activeTab === "css" && (
              <Editor
                height="100%"
                width="100%"
                language="css"
                value={cssCode}
                onChange={(val) => setCssCode(val)}
                theme={theme}
              />
            )}
          </div>
          {language !== "html" && (
            <div className="stdin-container">
              <textarea
                className="stdin-input"
                rows="3"
                placeholder="Enter input (stdin)"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Right - Output */}
        <div className="output-panel">
          <div className="tab-bar">
            <TabButton
              label="Output"
              active={activeTab === "output"}
              onClick={() => setActiveTab("output")}
            />
          </div>
          <div className="output-container">
            {activeTab === "output" &&
              (language === "html" ? (
                <iframe
                  ref={iframeRef}
                  title="Output"
                  className="output-frame"
                />
              ) : (
                <pre className="output-text">{output}</pre>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ label, active, onClick }) {
  return (
    <button onClick={onClick} className={`tab-btn ${active ? "active" : ""}`}>
      {label}
    </button>
  );
}
