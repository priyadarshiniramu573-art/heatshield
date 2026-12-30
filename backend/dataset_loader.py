"""Loader for real Government of India labour & wage CSV datasets into SQLite.
Pure Python standard library (csv, os, sqlite3) — zero binary dependencies.
"""
import csv
import os
from database import get_db, init_db

DATASETS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datasets")

AGRI_CSV = os.path.join(DATASETS_DIR, "agricultural_wage_rates_1998_2014.csv")
WORKFORCE_CSV = os.path.join(DATASETS_DIR, "workforce_participation_1978_2012.csv")
STATE_WAGES_CSV = os.path.join(DATASETS_DIR, "state_blacksmith_wages_2013_2014.csv")


def _to_float(val):
    if val is None:
        return None
    s = str(val).strip()
    if s == "" or s.upper() == "NA":
        return None
    try:
        return round(float(s), 2)
    except ValueError:
        return None


def _get_col(row, key_substring):
    """Find CSV column value even when headers have trailing/leading whitespace."""
    target = key_substring.strip().lower()
    for k, v in row.items():
        if k and k.strip().lower() == target:
            return v
    return None


def load_agri_wages(conn):
    if not os.path.exists(AGRI_CSV):
        return 0
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) as cnt FROM agri_wage_rates")
    if cursor.fetchone()["cnt"] > 0:
        return 0

    inserted = 0
    with open(AGRI_CSV, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            fy = (_get_col(row, "Financial Year") or "").strip()
            if not fy:
                continue
            men_avg = _to_float(_get_col(row, "Men- Average Agriculture Wage Rate"))
            women_avg = _to_float(_get_col(row, "Women- Average Agricultural Wage Rate"))
            gap_pct = None
            if men_avg and women_avg and men_avg > 0:
                gap_pct = round(((men_avg - women_avg) / men_avg) * 100.0, 1)

            cursor.execute("""
            INSERT OR IGNORE INTO agri_wage_rates (
                financial_year,
                men_ploughing, men_sowing, men_weeding, men_transplanting,
                men_harvesting, men_winnowing, men_threshing, men_picking,
                men_herdsman, men_well_digging, men_cane_crushing, men_avg_wage,
                women_ploughing, women_sowing, women_weeding, women_transplanting,
                women_harvesting, women_winnowing, women_threshing, women_picking,
                women_herdsman, women_well_digging, women_cane_crushing, women_avg_wage,
                children_sowing, children_weeding, children_transplanting, children_harvesting,
                children_winnowing, children_threshing, children_picking, children_herdsman,
                children_avg_wage, gender_gap_pct
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, (
                fy,
                _to_float(_get_col(row, "Men- Ploughing")),
                _to_float(_get_col(row, "Men- Sowing")),
                _to_float(_get_col(row, "Men- Weeding")),
                _to_float(_get_col(row, "Men- Transplanting")),
                _to_float(_get_col(row, "Men- Harvesting")),
                _to_float(_get_col(row, "Men- Winnowing")),
                _to_float(_get_col(row, "Men- Threshing")),
                _to_float(_get_col(row, "Men- Picking")),
                _to_float(_get_col(row, "Men- Herdsman")),
                _to_float(_get_col(row, "Men- Well Digging")),
                _to_float(_get_col(row, "Men- Cane Crushing")),
                men_avg,
                _to_float(_get_col(row, "Women- Ploughing")),
                _to_float(_get_col(row, "Women- Sowing")),
                _to_float(_get_col(row, "Women- Weeding")),
                _to_float(_get_col(row, "Women- Transplanting")),
                _to_float(_get_col(row, "Women- Harvesting")),
                _to_float(_get_col(row, "Women- Winnowing")),
                _to_float(_get_col(row, "Women- Threshing")),
                _to_float(_get_col(row, "Women- Picking")),
                _to_float(_get_col(row, "Women- Herdsman")),
                _to_float(_get_col(row, "Women- Well Digging")),
                _to_float(_get_col(row, "Women- Cane Crushing")),
                women_avg,
                _to_float(_get_col(row, "Children- Sowing")),
                _to_float(_get_col(row, "Children- Weeding")),
                _to_float(_get_col(row, "Children- Transplanting")),
                _to_float(_get_col(row, "Children- Harvesting")),
                _to_float(_get_col(row, "Children- Winnowing")),
                _to_float(_get_col(row, "Children- Threshing")),
                _to_float(_get_col(row, "Children- Picking")),
                _to_float(_get_col(row, "Children- Herdsman")),
                _to_float(_get_col(row, "Children- Average Agricltural Wage Rate")),
                gap_pct,
            ))
            inserted += 1
    return inserted


def load_workforce(conn):
    if not os.path.exists(WORKFORCE_CSV):
        return 0
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) as cnt FROM workforce_participation")
    if cursor.fetchone()["cnt"] > 0:
        return 0

    inserted = 0
    with open(WORKFORCE_CSV, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            wtype = (_get_col(row, "Type") or "").strip()
            area = (_get_col(row, "Area") or "").strip()
            gender = (_get_col(row, "Gender") or "").strip()
            if not wtype:
                continue
            cursor.execute("""
            INSERT OR IGNORE INTO workforce_participation (
                type, area, gender, y1978, y1983, y1988, y1994, y2000, y2005, y2010, y2012
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?)
            """, (
                wtype, area, gender,
                _to_float(_get_col(row, "1978")),
                _to_float(_get_col(row, "1983")),
                _to_float(_get_col(row, "1988")),
                _to_float(_get_col(row, "1994")),
                _to_float(_get_col(row, "2000")),
                _to_float(_get_col(row, "2005")),
                _to_float(_get_col(row, "2010")),
                _to_float(_get_col(row, "2012")),
            ))
            inserted += 1
    return inserted


def load_state_wages(conn):
    if not os.path.exists(STATE_WAGES_CSV):
        return 0
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) as cnt FROM state_artisan_wages")
    if cursor.fetchone()["cnt"] > 0:
        return 0

    month_keys = [
        "2-2013", "3-2013", "4-2013", "5-2013", "6-2013", "7-2013",
        "8-2013", "9-2013", "10-2013", "11-2013", "12-2013", "1-2014", "2-2014",
    ]
    inserted = 0
    with open(STATE_WAGES_CSV, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            state = (_get_col(row, "States") or "").strip()
            if not state:
                continue
            vals = [_to_float(_get_col(row, mk)) for mk in month_keys]
            valid = [v for v in vals if v is not None]
            first_wage = valid[0] if valid else None
            latest_wage = valid[-1] if valid else None
            growth_pct = None
            if first_wage and latest_wage and first_wage > 0:
                growth_pct = round(((latest_wage - first_wage) / first_wage) * 100.0, 1)

            cursor.execute("""
            INSERT OR IGNORE INTO state_artisan_wages (
                particulars, state, gender,
                m_2013_02, m_2013_03, m_2013_04, m_2013_05, m_2013_06, m_2013_07,
                m_2013_08, m_2013_09, m_2013_10, m_2013_11, m_2013_12, m_2014_01, m_2014_02,
                first_wage, latest_wage, growth_pct
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, (
                (_get_col(row, "Particulars") or "Blacksmith").strip(),
                state,
                (_get_col(row, "Gender") or "Men").strip(),
                *vals,
                first_wage,
                latest_wage,
                growth_pct,
            ))
            inserted += 1
    return inserted


def load_all_datasets():
    init_db()
    with get_db() as conn:
        a = load_agri_wages(conn)
        w = load_workforce(conn)
        s = load_state_wages(conn)
    if a or w or s:
        print(f"Loaded real datasets into SQLite: agri_wage_rates={a}, workforce_participation={w}, state_artisan_wages={s}")
    else:
        print("Real government datasets already loaded in SQLite.")


def get_dataset_benchmarks():
    """Return key benchmark metrics from SQLite datasets for the AI Income Assessment Agent."""
    benchmarks = {
        "tn_artisan_latest_wage": 408.91,
        "tn_artisan_growth_pct": 34.2,
        "agri_men_2013_14": 187.77,
        "agri_women_2013_14": 140.68,
        "agri_gender_gap_pct": 25.1,
    }
    try:
        with get_db() as conn:
            cur = conn.cursor()
            cur.execute("SELECT latest_wage, growth_pct FROM state_artisan_wages WHERE LOWER(state) = 'tamil nadu' LIMIT 1")
            tn = cur.fetchone()
            if tn and tn["latest_wage"]:
                benchmarks["tn_artisan_latest_wage"] = tn["latest_wage"]
                benchmarks["tn_artisan_growth_pct"] = tn["growth_pct"] or 34.2
            cur.execute("SELECT men_avg_wage, women_avg_wage, gender_gap_pct FROM agri_wage_rates ORDER BY financial_year DESC LIMIT 1")
            ag = cur.fetchone()
            if ag and ag["men_avg_wage"]:
                benchmarks["agri_men_2013_14"] = ag["men_avg_wage"]
                benchmarks["agri_women_2013_14"] = ag["women_avg_wage"]
                benchmarks["agri_gender_gap_pct"] = ag["gender_gap_pct"]
    except Exception:
        pass
    return benchmarks
