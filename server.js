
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


app.listen(PORT, () => {

    console.log(`Server running at http://localhost:${PORT}`);

});
