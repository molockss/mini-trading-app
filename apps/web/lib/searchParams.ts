export type RouteSearchParams = Record<string, string | string[] | undefined>;

export function replaceSearchParam(name: string, value: string) {
    const updated = new URLSearchParams(window.location.search);
    if (updated.get(name) === (value || null)) return;
    if (value) updated.set(name, value);
    else updated.delete(name);
    const search = updated.toString();
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
}
