export type RouteSearchParams = Record<string, string | string[] | undefined>;

export function toSearchParams(record: RouteSearchParams): URLSearchParams {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(record)) {
        const first = Array.isArray(value) ? value[0] : value;
        if (first !== undefined) params.set(name, first);
    }
    return params;
}

export function replaceSearchParam(name: string, value: string) {
    const updated = new URLSearchParams(window.location.search);
    if (updated.get(name) === (value || null)) return;
    if (value) updated.set(name, value);
    else updated.delete(name);
    const search = updated.toString();
    window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
}
