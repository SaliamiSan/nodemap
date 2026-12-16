using Nodemap.Domain;

namespace Nodemap.Contracts;

public sealed record PositionDto(double X, double Y);
public sealed record ServiceDto(string Id, string Name, PositionDto Position,
    string Type = "service", string Tech = "", string Desc = "", string Api = "",
    int State = 0, string Version = "");
public sealed record LinkDto(string Id, string A, string B, string Label, bool Async = false);
public sealed record ProjectDto(string Id, string Title, ServiceDto[] Nodes, LinkDto[] Links, string Layout = "custom");

public static class Topology
{
    // The existing JSON describes one diagram per file.
    public static Project ToProject(this ProjectDto dto)
    {
        var project = new Project(dto.Id, dto.Title);
        project.AddDiagram(dto.Id, dto.Title, dto.Layout);
        foreach (var node in dto.Nodes)
        {
            var definitions = node.Api.Split('\n', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
            project.AddComponent(new Component(node.Id, node.Name, node.Type, node.Tech,
                node.Desc, node.Version, (ServiceStatus)node.State,
                [.. definitions.Select(line => new ServiceInterface(line))]));
            project.Place(dto.Id, node.Id, new Position(node.Position.X, node.Position.Y));
        }
        foreach (var link in dto.Links)
            project.AddDependency(new Dependency(link.Id, link.A, link.B, link.Label,
                link.Async ? Interaction.Asynchronous : Interaction.Synchronous));
        return project;
    }

    public static ProjectDto ToDto(this Project project, string diagramId)
    {
        var diagram = project.GetDiagram(diagramId);
        var nodes = diagram.Nodes.Select(node =>
        {
            var c = project.GetComponent(node.ComponentId);
            return new ServiceDto(c.Id, c.Name, new PositionDto(node.Position.X, node.Position.Y),
                c.Kind, c.Technology, c.Description, string.Join("\n", c.Interfaces.Select(i => i.Definition)),
                (int)c.Status, c.Version);
        });
        var links = project.Dependencies
            .Where(d => diagram.Contains(d.SourceId) && diagram.Contains(d.TargetId))
            .Select(d => new LinkDto(d.Id, d.SourceId, d.TargetId, d.Protocol, d.Mode == Interaction.Asynchronous));
        return new ProjectDto(project.Id, project.Title, nodes.ToArray(), links.ToArray(), diagram.Layout);
    }
}
