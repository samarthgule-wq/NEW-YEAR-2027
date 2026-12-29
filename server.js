
const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Create database folder and database
const fs = require("fs");

const databaseFolder = path.join(__dirname, "database");

if (!fs.existsSync(databaseFolder)) {
    fs.mkdirSync(databaseFolder);
}

const db = new Database(
    path.join(databaseFolder, "newyear.db")
);

// Create visitors table
db.prepare(`
    CREATE TABLE IF NOT EXISTS visitors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`).run();

console.log("SQLite database connected successfully!");

// API: Save visitor name
app.post("/api/visitors", (req, res) => {

    try {

        const { name } = req.body;

        // Validate name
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

        // Save to SQLite
        const result = db.prepare(`
            INSERT INTO visitors (name)
            VALUES (?)
        `).run(cleanName);

        res.status(201).json({
            success: true,
            message: "Visitor saved successfully!",
            visitorId: result.lastInsertRowid,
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

// API: Get visitor count
app.get("/api/visitors/count", (req, res) => {

    const result = db.prepare(`
        SELECT COUNT(*) AS total FROM visitors
    `).get();

    res.json({
        success: true,
        total: result.total
    });
});

// Start server
app.listen(PORT, () => {

    console.log(`Server running at http://localhost:${PORT}`);

});
