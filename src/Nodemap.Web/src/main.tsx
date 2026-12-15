import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import {
  Box,
  Folder,
  Search,
  Download,
  Plus,
  MousePointer2,
  Hand,
  RotateCcw,
} from "lucide-react";
import { loadProject, type Project } from "./api";
import { Graph } from "./Graph";
import { Inspector, EditDialog, type Editor } from "./Inspector";
import "@fontsource-variable/inter";
import "@xyflow/react/dist/style.css";
import "./style.css";

function download(p: Project) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.download = "topology.json";
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function Workspace({ initial }: { initial: Project }) {
  const [p, set] = useState(initial),
    [selected, select] = useState(
      innerWidth > 900
        ? (initial.nodes.find((n) => n.type === "gateway")?.id ??
            initial.nodes[0]?.id ??
            "")
        : "",
    );
  const [editor, open] = useState<Editor>(),
    [query, search] = useState(""),
    [pan, hand] = useState(false);
  const flow = useReactFlow();
  const active = p.nodes.find((n) => n.id === selected);
  function fit() {
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        flow.fitView({ padding: 0.17, maxZoom: 1.15, duration: 200 }),
      ),
    );
  }
  useEffect(fit, [!!active, p.nodes.length]);
  return (
    <>
      <header>
        <div className="brand">
          <Box color="#6847ef" />
          Nodemap
        </div>
        <span className="divider" />
        <div id="projects" className="row">
          <Folder />
          <strong id="projectName">{p.title}</strong>
        </div>
        <div className="spacer" />
        <div id="searchBox">
          <Search />
          <input
            placeholder="Поиск сервиса"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") search("");
            }}
          />
          {query && (
            <div className="results">
              {p.nodes
                .filter((n) =>
                  n.name.toLowerCase().includes(query.toLowerCase()),
                )
                .map((n) => (
                  <button
                    className="menuItem"
                    key={n.id}
                    onClick={() => {
                      select(n.id);
                      search("");
                      fit();
                    }}
                  >
                    {n.name}
                  </button>
                ))}
            </div>
          )}
        </div>
        <button id="export" title="Экспорт JSON" onClick={() => download(p)}>
          <Download />
          <span>Экспорт JSON</span>
        </button>
        <button
          className="primary"
          id="add"
          title="Добавить сервис"
          onClick={() => open({ kind: "service" })}
        >
          <Plus />
          <span>Сервис</span>
        </button>
      </header>
      <main>
        <section id="canvas">
          <Graph
            p={p}
            selected={selected}
            select={select}
            update={set}
            pan={pan}
            edit={(id) => open({ kind: "link", id })}
          />
          <div className="tools top">
            <div className="group">
              <button
                title="Выбор"
                className={pan ? "" : "active"}
                onClick={() => hand(false)}
              >
                <MousePointer2 />
              </button>
              <button
                title="Перемещение холста"
                className={pan ? "active" : ""}
                onClick={() => hand(true)}
              >
                <Hand />
              </button>
            </div>
            <button
              className="group"
              id="layout"
              title="Восстановить координаты из JSON"
              onClick={() => {
                set({
                  ...p,
                  nodes: p.nodes.map((n) => ({
                    ...n,
                    position:
                      initial.nodes.find((o) => o.id === n.id)?.position ??
                      n.position,
                  })),
                });
                fit();
              }}
            >
              <RotateCcw />
              Сбросить позиции
            </button>
          </div>
          <div className="tools bottom">
            <div className="spacer" />
            <div id="legend">
              <span>Синхронная</span>
              <span>Асинхронная</span>
            </div>
          </div>
        </section>
        {active && (
          <Inspector
            key={selected}
            p={p}
            n={active}
            select={select}
            open={open}
          />
        )}
      </main>
      {editor && (
        <EditDialog
          editor={editor}
          p={p}
          selected={selected}
          close={() => open(undefined)}
          save={(q, id) => {
            set(q);
            select(id);
            open(undefined);
          }}
        />
      )}
    </>
  );
}
function App() {
  const [project, set] = useState<Project>(),
    [error, fail] = useState("");
  useEffect(() => {
    loadProject()
      .then(set)
      .catch((e) => fail(String(e)));
  }, []);
  if (!project)
    return (
      <div id="empty">
        {error ? (
          <>
            <p>Ошибка загрузки схемы. {error}</p>
            <button onClick={() => location.reload()}>Повторить</button>
          </>
        ) : (
          "Загрузка схемы…"
        )}
      </div>
    );
  return (
    <ReactFlowProvider>
      <Workspace initial={project} />
    </ReactFlowProvider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
