import {useSyncExternalStore} from "react";

export const M3_STORAGE_KEY = "m3-enabled";
const M3_QUERY_KEY = "m3";

function parseFlag(raw: string | null): boolean | null {
    if (raw === null) return null;
    return raw === "1" || raw === "true" || raw === "on";
}

const m3Listeners = new Set<() => void>();

export function subscribeM3(listener: () => void): () => void {
    m3Listeners.add(listener);
    return () => {
        m3Listeners.delete(listener);
    };
}

export function isM3Enabled(): boolean {
    return document.documentElement.classList.contains("m3");
}

export function useM3Enabled(): boolean {
    return useSyncExternalStore(subscribeM3, isM3Enabled, isM3Enabled);
}

export function setM3Enabled(enabled: boolean, persist: boolean = true): void {
    const changed = isM3Enabled() !== enabled;
    document.documentElement.classList.toggle("m3", enabled);
    document.documentElement.dataset.m3 = String(enabled);
    if (persist) {
        localStorage.setItem(M3_STORAGE_KEY, String(enabled));
    }
    if (changed) {
        for (const listener of m3Listeners) listener();
    }
}

// NOTE: The M3 CSS is always shipped, only scoped behind the `m3` class. Toggling this class restyles the
// application immediately and does not require a re-render.
export function applyM3Flag(): void {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get(M3_QUERY_KEY);
    if (raw !== null) {
        setM3Enabled(parseFlag(raw) === true);
        params.delete(M3_QUERY_KEY);
        const query = params.toString();
        window.history.replaceState({}, "",
            window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
    } else {
        // NOTE: M3 is the default. Only an explicit opt-out keeps the legacy theme.
        setM3Enabled(localStorage.getItem(M3_STORAGE_KEY) !== "false", false);
    }
}

declare global {
    interface Window {
        __ucloudM3?: {
            enable: () => void;
            disable: () => void;
            isEnabled: () => boolean;
        };
    }
}

window.__ucloudM3 = {
    enable: () => setM3Enabled(true),
    disable: () => setM3Enabled(false),
    isEnabled: isM3Enabled,
};
