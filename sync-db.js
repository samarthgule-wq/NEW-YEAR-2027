const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const LIVE_API_URL = process.env.RAILWAY_VISITORS_URL || "https://kk-dd-vloger.up.railway.app/api/visitors";
const SYNC_INTERVAL_MS = Number(process.env.SYNC_INTERVAL_MS) || 5000;
const watchMode = process.argv.includes("--watch");

const databaseFolder = path.join(__dirname, "database");
const dbPath = path.join(databaseFolder, "newyear.db");

let isSyncing = false;

async function syncVisitors({ quietWhenNoChanges = false } = {}) {
    if (isSyncing) return;
    isSyncing = true;

    try {
        if (!fs.existsSync(databaseFolder)) {
            fs.mkdirSync(databaseFolder, { recursive: true });
        }

        const response = await fetch(LIVE_API_URL);
        if (!response.ok) {
            throw new Error(`Failed to fetch visitors from ${LIVE_API_URL} (HTTP ${response.status})`);
        }

        const data = await response.json();
        if (!data.success || !Array.isArray(data.visitors)) {
            throw new Error("Invalid response format from live visitors API.");
        }

        const db = new Database(dbPath);
        try {
            db.prepare(`
                CREATE TABLE IF NOT EXISTS visitors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `).run();

            const existsStmt = db.prepare(`
                SELECT 1 FROM visitors WHERE name = ? AND created_at = ? LIMIT 1
            `);
            const insertStmt = db.prepare(`
                INSERT INTO visitors (name, created_at) VALUES (?, ?)
            `);

            let added = 0;
            const insertMany = db.transaction((rows) => {
                for (const visitor of rows) {
                    const exists = existsStmt.get(visitor.name, visitor.created_at);
                    if (!exists) {
                        insertStmt.run(visitor.name, visitor.created_at);
                        added++;
                    }
                }
            });

            // Insert oldest-first so local IDs increase chronologically
            insertMany([...data.visitors].reverse());

            if (added > 0 || !quietWhenNoChanges) {
                const total = db.prepare("SELECT COUNT(*) AS total FROM visitors").get().total;
                console.log(`[${new Date().toLocaleTimeString()}] Synced from ${LIVE_API_URL}: ${added} new visitor(s) added. Local total: ${total}`);
            }
        } finally {
            db.close();
        }
    } finally {
        isSyncing = false;
    }
}

if (watchMode) {
    console.log(`Auto-sync started (checking every ${SYNC_INTERVAL_MS / 1000}s) -> ${dbPath}`);
    const runLoop = () => {
        syncVisitors({ quietWhenNoChanges: true }).catch((error) => {
            console.error(`[${new Date().toLocaleTimeString()}] Sync error:`, error.message);
        });
    };
    runLoop();
    setInterval(runLoop, SYNC_INTERVAL_MS);
} else {
    syncVisitors().catch((error) => {
        console.error("Sync failed:", error.message);
        process.exit(1);
    });
}
