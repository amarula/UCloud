import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
//@ts-ignore
import path from "path";

/**
 * Minimal Vite configuration for the component/UI test harness.
 *
 * The application configuration proxies API calls to a backend. The harness only renders UI
 * primitives, so the tests can run without the launcher environment.
 */
export default defineConfig({
    root: import.meta.dirname,
    // Keep the dependency cache out of node_modules, which may be read-only in the dev container.
    cacheDir: ".vite-validation-cache",
    plugins: [react()],
    resolve: {
        alias: {
            //@ts-ignore
            "@": path.resolve(import.meta.dirname, "./app"),
        },
    },
    define: {
        "process.env": {},
        DEVELOPMENT_ENV: true,
    },
    server: {
        host: "127.0.0.1",
        port: 9173,
        strictPort: true,
    },
});
