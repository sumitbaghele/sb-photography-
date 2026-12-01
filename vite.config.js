import { resolve } from "node:path";

export default {
    base: "/sb-photography-/",

    build: {
        rollupOptions: {
            input: {
                main: resolve(process.cwd(), "index.html"),
                admin: resolve(process.cwd(), "admin.html"),
                dashboard: resolve(process.cwd(), "dashboard.html")
            }
        }
    }
};