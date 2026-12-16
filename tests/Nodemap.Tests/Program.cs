using System.Text.Json;
using System.Text.Json.Nodes;
using Nodemap.Contracts;
using Nodemap.Domain;

static void Check(bool ok, string description)
{
    if (!ok) throw new Exception(description);
    Console.WriteLine($"PASS {description}");
}

static void Reject(Action action, string description)
{
    try { action(); }
    catch (ArgumentException) { Check(true, description); return; }
    throw new Exception(description);
}

var json = File.ReadAllText("src/Nodemap.Web/public/topology.json");
var dto = JsonSerializer.Deserialize<ProjectDto>(json, JsonSerializerOptions.Web)!;
var p = dto.ToProject();
var result = JsonSerializer.SerializeToNode(p.ToDto(p.Id), JsonSerializerOptions.Web);
Check(JsonNode.DeepEquals(JsonNode.Parse(json), result), "Web JSON round trip");
var c = p.Components.First();
Reject(() => p.AddComponent(c), "Duplicate component");
Reject(() => p.AddDependency(new("bad", c.Id, "missing", "REST", Interaction.Synchronous)), "Missing target");
Reject(() => p.AddDependency(new("bad", c.Id, c.Id, "REST", Interaction.Synchronous)), "Self reference");
Reject(() => p.Place(p.Id, c.Id, new(double.NaN, 0)), "Non-finite coordinates");
p.AddDiagram("other", "Other");
p.Place("other", c.Id, new(777, 999));
p.UpdateComponent(c with { Name = "Renamed" });
var other = p.ToDto("other");
Check(other.Links.Length == 0 && other.Nodes.Single().Name == "Renamed", "Diagram projection");
Check(p.ToDto(p.Id).Nodes.First().Position == dto.Nodes.First().Position, "Independent positions");
p.RemoveComponent(c.Id);
Check(p.Diagrams.All(d => !d.Contains(c.Id)) && p.Dependencies.All(d => d.SourceId != c.Id && d.TargetId != c.Id), "Cascade removal");
