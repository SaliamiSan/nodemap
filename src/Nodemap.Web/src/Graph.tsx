import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  useReactFlow,
  type NodeProps,
  type Node,
} from "@xyflow/react";
import {
  Monitor,
  Smartphone,
  Waypoints,
  ShieldCheck,
  Package,
  Layers,
  Database,
  CreditCard,
  Box,
  Bell,
  Workflow,
  Users,
  Globe,
} from "lucide-react";
import type { Service, Project } from "./api";
import type { CSSProperties } from "react";
const types: Record<string, [typeof Box, string, string]> = {
  web: [Monitor, "#3679ee", "#e8f1ff"],
  mobile: [Smartphone, "#d84591", "#fdeaf4"],
  gateway: [Waypoints, "#6943ee", "#ede8ff"],
  auth: [ShieldCheck, "#f08a19", "#fff1d9"],
  order: [Package, "#2679ea", "#e6f0ff"],
  catalog: [Layers, "#0ba897", "#ddf8f2"],
  db: [Database, "#586ada", "#e9edff"],
  payment: [CreditCard, "#0aa470", "#dcf8ed"],
  notify: [Bell, "#df4c76", "#fee6ef"],
  queue: [Workflow, "#cf5e22", "#ffeee4"],
  service: [Box, "#6d50de", "#efebff"],
  user: [Users, "#b250de", "#f7e7ff"],
  external: [Globe, "#168bb8", "#e0f6ff"],
};
export const kinds = Object.keys(types);
export const states = ["Работает", "Проблемы", "Остановлен"];
export function Tile({ type }: { type: string }) {
  const [Icon, color, background] = Object.hasOwn(types, type)
    ? types[type]
    : types.service;
  return (
    <span className="tile" style={{ color, background }}>
      <Icon />
    </span>
  );
}
export function Dot({ state }: { state: number }) {
  return (
    <span
      title={states[state]}
      className="dot"
      style={{ background: ["#19bf86", "#f1a423", "#a4aebe"][state] }}
    />
  );
}
type Card = Node<{ item: Service; active: boolean }, "card">;
function ServiceNode({ data }: NodeProps<Card>) {
  const n = data.item;
  return (
    <div className={"node " + (data.active ? "selected" : "")} title={n.name}>
      <Tile type={n.type} />
      <div>
        <span className="name">{n.name}</span>
        <span className="sub">{n.tech || n.type}</span>
      </div>
      <Dot state={n.state} />
      {Object.values(Position).map((pos) => (
        <Handle key={pos} id={pos} type="source" position={pos} />
      ))}
    </div>
  );
}
const nodeTypes = { card: ServiceNode };
import { ConnectionMode } from "@xyflow/react";
export function Graph({
  p,
  selected,
  select,
  update,
  edit,
  pan,
}: {
  p: Project;
  selected: string;
  select: (id: string) => void;
  update: (value: Project, drag: boolean) => void;
  edit: (id: string) => void;
  pan: boolean;
}) {
  const flow = useReactFlow();
  const nodes: Card[] = p.nodes.map((item) => ({
    id: item.id,
    type: "card",
    position: item.position,
    data: { item, active: selected === item.id },
  }));
  const coords = new Map(nodes.map((n) => [n.id, n.position]));
  const edges = p.links.map((l) => {
    const a = coords.get(l.a)!,
      b = coords.get(l.b)!;
    const vertical = Math.abs(a.y - b.y) > 105 || Math.abs(a.x - b.x) < 245;
    const active = l.a === selected || l.b === selected,
      color = active ? "#7857f5" : "#98a5ba";
    const [sourceHandle, targetHandle] = vertical
      ? a.y < b.y
        ? ["bottom", "top"]
        : ["top", "bottom"]
      : a.x < b.x
        ? ["right", "left"]
        : ["left", "right"];
    return {
      id: l.id,
      source: l.a,
      target: l.b,
      sourceHandle,
      targetHandle,
      type: "smoothstep",
      pathOptions: { borderRadius: 20 },
      label: l.label,
      labelStyle: {
        fill: active ? "#6545ec" : "#556079",
        fontSize: 12,
        fontWeight: 550,
      },
      labelBgStyle: {
        fill: active ? "#f4f1ff" : "white",
        stroke: active ? "#ded6ff" : "#dfe4ec",
      },
      labelBgBorderRadius: 6,
      style: {
        stroke: color,
        strokeWidth: 2,
        strokeDasharray: l.async ? "6 5" : undefined,
      },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 17, height: 17 },
    };
  });
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      connectionMode={ConnectionMode.Loose}
      nodesConnectable={false}
      elementsSelectable={false}
      nodesDraggable={!pan}
      minZoom={0.12}
      fitView
      fitViewOptions={{ padding: 0.17, maxZoom: 1.15 }}
      onNodeClick={(_, n) => select(n.id)}
      onPaneClick={() => select("")}
      onEdgeClick={(_, e) => edit(e.id)}
      onNodesChange={(changes) => {
        const positions = new Map<string, Service["position"]>();
        for (const c of changes)
          if (c.type === "position" && c.position)
            positions.set(c.id, c.position);
        if (positions.size)
          update(
            {
              ...p,
              nodes: p.nodes.map((n) => ({
                ...n,
                position: positions.get(n.id) ?? n.position,
              })),
            },
            true,
          );
      }}
    >
      <Background gap={20} color="#cdd4e4" size={1.1} />
      <Controls
        showInteractive={false}
        onFitView={() => flow.fitView({ padding: 0.17 })}
      />
    </ReactFlow>
  );
}
