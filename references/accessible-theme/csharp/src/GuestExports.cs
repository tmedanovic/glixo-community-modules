using System.Text.Json;
using Glixo.AccessibleTheme;
using Glixo.ExtensionSdk.State;
using ContributionWorld.wit.Imports.glixo.host.v1_0_0;

namespace ContributionWorld.wit.Exports.glixo.contribution.v2_0_0;

public static class GuestExportsImpl
{
    private sealed class HostState : IScopedState
    {
        public string? Get(string key) => IGlixoImports.StateGet(key);
        public void Set(string key, string value) => IGlixoImports.StateSet(key, value);
        public IReadOnlyList<string> List(string prefix) => IGlixoImports.StateList(prefix);
        public bool Delete(string key) => IGlixoImports.StateDelete(key);
    }

    public static string Invoke(string requestJson)
    {
        try { return PreferenceAction.Handle(requestJson, new HostState()).GetRawText(); }
        catch (Exception error) { throw new InvalidOperationException(error.Message); }
    }
}
