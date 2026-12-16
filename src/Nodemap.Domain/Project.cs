using System.Collections.Immutable;

namespace Nodemap.Domain;

public enum ServiceStatus { Running = 0, Degraded = 1, Stopped = 2 }
public enum Interaction { Synchronous, Asynchronous }
public sealed record ServiceInterface(string Definition);
public sealed record Component(string Id, string Name, string Kind, string Technology,
    string Description, string Version, ServiceStatus Status, ImmutableArray<ServiceInterface> Interfaces);
public sealed record Dependency(string Id, string SourceId, string TargetId, string Protocol, Interaction Mode);
public readonly record struct Position(double X, double Y);
public sealed record DiagramNode(string ComponentId, Position Position);

public sealed class Diagram
{
    private readonly Dictionary<string, DiagramNode> nodes = new();
    public string Id { get; }
    public string Title { get; }
    public IReadOnlyCollection<DiagramNode> Nodes => nodes.Values;
    public bool Contains(string componentId) => nodes.ContainsKey(componentId);

    public string Layout { get; }

    internal Diagram(string id, string title, string layout)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        Id = id;
        Title = title;
        Layout = layout;
    }

    internal void Place(string componentId, Position position)
    {
        if (!double.IsFinite(position.X) || !double.IsFinite(position.Y))
            throw new ArgumentOutOfRangeException(nameof(position));
        nodes[componentId] = new(componentId, position);
    }

    internal void Remove(string componentId) => nodes.Remove(componentId);
}

public sealed class Project
{
    private readonly Dictionary<string, Component> components = new();
    private readonly Dictionary<string, Dependency> dependencies = new();
    private readonly Dictionary<string, Diagram> diagrams = new();

    public string Id { get; }
    public string Title { get; }
    public IReadOnlyCollection<Component> Components => components.Values;
    public IReadOnlyCollection<Dependency> Dependencies => dependencies.Values;
    public IReadOnlyCollection<Diagram> Diagrams => diagrams.Values;

    public Project(string id, string title)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        Id = id;
        Title = title;
    }

    public Component GetComponent(string id) => components[id];
    public Diagram GetDiagram(string id) => diagrams[id];

    private static void Validate(Component component)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(component.Id);
        ArgumentException.ThrowIfNullOrWhiteSpace(component.Name);
        ArgumentException.ThrowIfNullOrWhiteSpace(component.Kind);
        if (!Enum.IsDefined(component.Status) || component.Interfaces.IsDefault ||
            component.Interfaces.Any(i => string.IsNullOrWhiteSpace(i?.Definition)))
            throw new ArgumentException("Invalid component status or interfaces.");
    }

    public void AddComponent(Component component)
    {
        Validate(component);
        components.Add(component.Id, component);
    }

    public void UpdateComponent(Component component)
    {
        Validate(component);
        if (!components.ContainsKey(component.Id)) throw new KeyNotFoundException(component.Id);
        components[component.Id] = component;
    }

    public void AddDependency(Dependency dependency)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(dependency.Id);
        ArgumentException.ThrowIfNullOrWhiteSpace(dependency.Protocol);
        if (!components.ContainsKey(dependency.SourceId) || !components.ContainsKey(dependency.TargetId))
            throw new ArgumentException("Both components must belong to this project.");
        if (dependency.SourceId == dependency.TargetId || !Enum.IsDefined(dependency.Mode))
            throw new ArgumentException("Invalid dependency.");
        dependencies.Add(dependency.Id, dependency);
    }

    public void RemoveDependency(string id) => dependencies.Remove(id);

    public void RemoveComponent(string id)
    {
        if (!components.Remove(id)) return;
        foreach (var diagram in diagrams.Values) diagram.Remove(id);
        foreach (var link in dependencies.Values.Where(d => d.SourceId == id || d.TargetId == id).ToArray())
            dependencies.Remove(link.Id);
    }

    public void AddDiagram(string id, string title, string layout = "custom") => diagrams.Add(id, new Diagram(id, title, layout));

    public void Place(string diagramId, string componentId, Position position)
    {
        if (!components.ContainsKey(componentId)) throw new KeyNotFoundException(componentId);
        diagrams[diagramId].Place(componentId, position);
    }

    public void Hide(string diagramId, string componentId) => diagrams[diagramId].Remove(componentId);
}
