import { useState, useEffect, useRef } from "react";
import { X, Pencil, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Tile, Dot, states, kinds } from "./Graph";
import type { Project, Service } from "./api";
export type Editor = { kind: "service" | "link"; id?: string };
export function Inspector({
  p,
  n,
  select,
  open,
}: {
  p: Project;
  n: Service;
  select: (id: string) => void;
  open: (e: Editor) => void;
}) {
  const [tab, set] = useState(1);
  const incoming = p.links.filter((l) => l.b === n.id),
    outgoing = p.links.filter((l) => l.a === n.id);
  return (
    <aside>
      <div className="row asideHead">
        Свойства сервиса
        <div className="spacer" />
        <button
          className="plain"
          title="Изменить"
          onClick={() => open({ kind: "service", id: n.id })}
        >
          <Pencil />
        </button>
        <button className="plain" title="Закрыть" onClick={() => select("")}>
          <X />
        </button>
      </div>
      <div className="intro">
        <div className="summary">
          <Tile type={n.type} />
          <div>
            <h2>{n.name}</h2>
            <div className="meta">
              <Dot state={n.state} />
              {states[n.state]}
              {n.version && " · v" + n.version}
            </div>
          </div>
        </div>
        <p className="desc">{n.desc}</p>
      </div>
      <div className="tabs">
        {["Обзор", "Связи", "API"].map((t, i) => (
          <button
            className={"plain " + (tab === i ? "current" : "")}
            key={t}
            onClick={() => set(i)}
          >
            {t}
            {i === 1 && (
              <span className="count">{incoming.length + outgoing.length}</span>
            )}
          </button>
        ))}
      </div>
      <div className="panel">
        {tab === 0 &&
          [
            ["Тип", n.type],
            ["Технология", n.tech],
            ["Версия", n.version],
          ].map(([k, v]) => (
            <div key={k} className="detail">
              <span>{k}</span>
              <strong>{v || "—"}</strong>
            </div>
          ))}
        {tab === 2 &&
          (n.api || "Нет интерфейсов").split("\n").map((line, i) => (
            <div className="api" key={i}>
              {line}
            </div>
          ))}
        {tab === 1 && (
          <>
            {[incoming, outgoing].map((links, i) => (
              <section key={i}>
                <div className="sectionLabel">
                  {i ? "Исходящие" : "Входящие"}{" "}
                  <span className="count">{links.length}</span>
                </div>
                <div className="services">
                  {links.map((l) => {
                    const other = p.nodes.find(
                      (o) => o.id === (i ? l.b : l.a),
                    )!;
                    return (
                      <button
                        key={l.id}
                        className="service"
                        onClick={() => select(other.id)}
                      >
                        <Tile type={other.type} />
                        <span className="name">{other.name}</span>
                        <span className="tag">{l.label}</span>
                        <ChevronRight />
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <button
              className="createLink"
              disabled={p.nodes.length < 2}
              onClick={() => open({ kind: "link" })}
            >
              <Plus />
              Добавить связь
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
export function EditDialog({
  p,
  selected,
  editor,
  close,
  save,
}: {
  p: Project;
  selected: string;
  editor: Editor;
  close: () => void;
  save: (q: Project, id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const { kind, id } = editor,
    n = p.nodes.find((o) => o.id === id),
    l = p.links.find((o) => o.id === id);
  const service = kind === "service";
  const options = p.nodes.map((o) => (
    <option key={o.id} value={o.id}>
      {o.name}
    </option>
  ));
  function remove() {
    if (!confirm("Удалить " + (service ? "сервис и его связи" : "связь") + "?"))
      return;
    save(
      {
        ...p,
        nodes: service ? p.nodes.filter((o) => o.id !== id) : p.nodes,
        links: p.links.filter((o) =>
          service ? o.a !== id && o.b !== id : o.id !== id,
        ),
      },
      service ? "" : selected,
    );
  }
  return (
    <dialog ref={ref} onCancel={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget),
            get = (key: string) => String(values.get(key) ?? "").trim();
          const key = id ?? crypto.randomUUID();
          if (service) {
            const item = {
              id: key,
              name: get("name"),
              type: get("type"),
              tech: get("tech"),
              version: get("version"),
              desc: get("desc"),
              api: get("api"),
              state: Number(get("state")),
              position: n?.position ?? {
                x: Math.max(-320, ...p.nodes.map((o) => o.position.x)) + 320,
                y: 180,
              },
            };
            if (!item.name) return alert("Укажите название");
            save(
              {
                ...p,
                nodes: n
                  ? p.nodes.map((o) => (o === n ? item : o))
                  : [...p.nodes, item],
              },
              key,
            );
          } else {
            const item = {
              id: key,
              a: get("a"),
              b: get("b"),
              label: get("label"),
              async: values.has("async"),
            };
            if (!item.label || item.a === item.b)
              return alert("Укажите протокол и два разных сервиса");
            save(
              {
                ...p,
                links: l
                  ? p.links.map((o) => (o === l ? item : o))
                  : [...p.links, item],
              },
              selected,
            );
          }
        }}
      >
        <div className="modalHead">
          {id ? "Изменить" : "Добавить"} {service ? "сервис" : "связь"}
        </div>
        {service ? (
          <>
            <label>
              Название
              <input name="name" required defaultValue={n?.name} />
            </label>
            <div className="pair">
              <div>
                <label>
                  Тип
                  <select name="type" defaultValue={n?.type ?? "service"}>
                    {Array.from(new Set([...kinds, n?.type || "service"])).map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                </label>
              </div>
              <div>
                <label>
                  Состояние
                  <select name="state" defaultValue={n?.state}>
                    {states.map((s, i) => (
                      <option value={i} key={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <label>
              Технология
              <input name="tech" defaultValue={n?.tech} />
            </label>
            <label>
              Версия
              <input name="version" defaultValue={n?.version} />
            </label>
            <label>
              Описание
              <textarea name="desc" defaultValue={n?.desc} />
            </label>
            <label>
              API · по одному в строке
              <textarea name="api" defaultValue={n?.api} />
            </label>
          </>
        ) : (
          <>
            <label>
              Источник
              <select name="a" defaultValue={l?.a ?? selected}>
                {options}
              </select>
            </label>
            <label>
              Получатель
              <select
                name="b"
                defaultValue={
                  l?.b ?? p.nodes.find((o) => o.id !== selected)?.id
                }
              >
                {options}
              </select>
            </label>
            <label>
              Протокол
              <input name="label" required defaultValue={l?.label ?? "REST"} />
            </label>
            <label className="row">
              <input type="checkbox" name="async" defaultChecked={l?.async} />
              Асинхронная связь
            </label>
          </>
        )}
        <div className="actions row">
          {id && (
            <button
              type="button"
              className="remove red"
              title="Удалить"
              onClick={remove}
            >
              <Trash2 />
            </button>
          )}
          <span className="spacer" />
          <button type="button" onClick={close}>
            Отмена
          </button>
          <button className="primary">Сохранить</button>
        </div>
      </form>
    </dialog>
  );
}
