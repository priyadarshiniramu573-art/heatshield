"""Zero-install SQLite database inspector for CSP demo.
Run: python view_database.py
"""
import os
import sqlite3

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "heatshield.db")

def main():
    if not os.path.exists(DB_PATH):
        print(f"Database not found at: {DB_PATH}")
        print("Start the backend first (start.bat) to initialize and seed heatshield.db.")
        return

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    print("=" * 64)
    print("  HEATSHIELD SQLITE DATABASE INSPECTOR")
    print(f"  File: {DB_PATH}")
    print("=" * 64)

    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    tables = [row[0] for row in cur.fetchall()]

    for tbl in tables:
        cur.execute(f"SELECT COUNT(*) FROM {tbl}")
        count = cur.fetchone()[0]
        cur.execute(f"PRAGMA table_info({tbl})")
        cols = [c[1] for c in cur.fetchall()]
        print(f"\nTable: {tbl}  ({count} rows, {len(cols)} columns)")
        print("  Columns:", ", ".join(cols[:8]) + (" ..." if len(cols) > 8 else ""))

        cur.execute(f"SELECT * FROM {tbl} LIMIT 3")
        sample = cur.fetchall()
        for r in sample:
            preview = [str(x)[:20] if x is not None else "NULL" for x in r[:6]]
            print("  Sample :", " | ".join(preview))

    conn.close()
    print("\n" + "=" * 64)
    print("Tip: Open http://localhost:5173/datasets -> 'Live SQLite Database' tab")
    print("     to browse all tables visually inside your browser!")
    print("=" * 64)

if __name__ == "__main__":
    main()
