
const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/freesound_community-fireworks-29629.mp3", (req, res) => {
    res.sendFile(path.join(__dirname, "freesound_community-fireworks-29629.mp3"));
});


const fs = require("fs");
const os = require("os");

const databaseFolder = process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, "database");

if (!fs.existsSync(databaseFolder)) {
    fs.mkdirSync(databaseFolder, { recursive: true });
}

const db = new Database(
    path.join(databaseFolder, "newyear.db")
);


db.prepare(`
    CREATE TABLE IF NOT EXISTS visitors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`).run();

console.log("SQLite database connected successfully!");


app.post("/api/visitors", (req, res) => {

    try {

        const { name } = req.body || {};
        if (!name || typeof name !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please enter your name."
            });
        }

        const cleanName = name.trim();

        if (cleanName.length < 2 || cleanName.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 50 characters."
            });
        }

        
        const result = db.prepare(`
            INSERT INTO visitors (name)
            VALUES (?)
        `).run(cleanName);

        res.status(201).json({
            success: true,
            message: "Visitor saved successfully!",
            visitorId: Number(result.lastInsertRowid),
            name: cleanName
        });

    } catch (error) {

        console.error("Database error:", error);

        res.status(500).json({
            success: false,
            message: "Something went wrong."
        });
    }
});


app.get("/api/visitors", (req, res) => {

    try {
        const visitors = db.prepare(`
            SELECT id, name, created_at
            FROM visitors
            ORDER BY id DESC
        `).all();

        res.json({
            success: true,
            total: visitors.length,
            visitors
        });
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to fetch visitors."
        });
    }
});


app.get("/api/visitors/count", (req, res) => {

    const result = db.prepare(`
        SELECT COUNT(*) AS total FROM visitors
    `).get();

    res.json({
        success: true,
        total: result.total
    });
});


app.get("/api/visitors/download", async (req, res) => {

    const tempPath = path.join(os.tmpdir(), `newyear-${Date.now()}.db`);

    try {
        await db.backup(tempPath);

        res.download(tempPath, "newyear.db", (err) => {
            fs.unlink(tempPath, () => {});
            if (err && !res.headersSent) {
                console.error("Download error:", err);
                res.status(500).json({
                    success: false,
                    message: "Unable to download database."
                });
            }
        });
    } catch (error) {
        fs.unlink(tempPath, () => {});
        console.error("Backup error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to prepare database download."
        });
    }
});


function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


app.get("/visitors", (req, res) => {

    try {
        const visitors = db.prepare(`
            SELECT id, name, created_at
            FROM visitors
            ORDER BY id DESC
        `).all();

        const rowsHtml = visitors.length
            ? visitors.map((v) => `
                <tr>
                    <td>${v.id}</td>
                    <td>${escapeHtml(v.name)}</td>
                    <td>${escapeHtml(v.created_at)}</td>
                </tr>`).join("")
            : `<tr><td colspan="3" style="text-align:center;opacity:0.7;">No visitors saved yet.</td></tr>`;

        res.send(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Saved Visitors - kk dd vloger</title>
    <style>
        body { margin: 0; padding: 32px 16px; background: #080914; color: #fff; font-family: system-ui, sans-serif; }
        .wrap { max-width: 760px; margin: 0 auto; }
        h1 { color: #eac77c; margin-bottom: 8px; }
        .bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .btn { display: inline-block; padding: 10px 18px; border-radius: 999px; background: #eac77c; color: #101018; text-decoration: none; font-weight: 600; font-size: 14px; }
        .btn-outline { background: transparent; color: #fff0c2; border: 1px solid rgba(234,199,124,0.5); }
        table { width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.04); border: 1px solid rgba(234,199,124,0.25); }
        th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.08); }
        th { color: #eac77c; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; }
    </style>
</head>
<body>
    <div class="wrap">
        <h1>Saved Visitors (${visitors.length})</h1>
        <div class="bar">
            <span style="opacity:0.75;font-size:14px;">Live Railway SQLite database</span>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a class="btn" href="/api/visitors/download">Download newyear.db (DB Browser)</a>
                <a class="btn btn-outline" href="/">Back to Celebration</a>
            </div>
        </div>
        <table>
            <thead><tr><th>ID</th><th>Name</th><th>Created At (UTC)</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
        </table>
    </div>
</body>
</html>`);
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).send("Unable to load visitors.");
    }
});


app.listen(PORT, () => {

    console.log(`Server running at http://localhost:${PORT}`);

});
