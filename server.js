"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const WEBAPP = path.join(ROOT, "webapp");
const UI5_MODULES = path.join(ROOT, "node_modules", "@openui5");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".properties": "text/plain; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".eot": "application/vnd.ms-fontobject"
};

function resolveFilePath(urlPath) {
    let decoded;
    try {
        decoded = decodeURIComponent(urlPath.split("?")[0]);
    } catch (e) {
        return null;
    }
    const clean = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, "");

    if (clean === "/resources" || clean.startsWith("/resources/")) {
        const suffix = clean.substring("/resources".length);
        if (fs.existsSync(UI5_MODULES)) {
            const packages = fs.readdirSync(UI5_MODULES);
            for (const pkg of packages) {
                const candidate = path.join(UI5_MODULES, pkg, "src", suffix);
                if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
                    return candidate;
                }
            }
        }
        return null;
    }

    const target = path.join(WEBAPP, clean);
    if (!target.startsWith(WEBAPP)) {
        return null;
    }
    if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        return target;
    }
    // UI5 hash routing uses the root document for deep links
    return path.join(WEBAPP, "index.html");
}

const server = http.createServer((req, res) => {
    const filePath = resolveFilePath(req.url || "/");
    if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found: " + (req.url || "/"));
        return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Cache-Control": "no-cache"
    });
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
    console.log("Insurance Claims Management running at http://" + HOST + ":" + PORT);
});
