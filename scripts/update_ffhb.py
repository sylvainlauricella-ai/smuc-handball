#!/usr/bin/env python3
"""Met à jour data/ffhb.json depuis le site de la FFHandball (matchs, résultats, classements du SMUC)."""
import re, html, json, time, unicodedata, urllib.request, datetime, os, sys

BASE = "https://www.ffhandball.fr/competitions/saison-2026-2027-22/"
COMITE = BASE + "departemental/o-comite-des-bouches-du-rhone-43/"
EXTRA = [("national", "NATIONALE 3 MASCULINE 2026-2027", "32502")]  # compétitions hors comité
CLUB = "SMUC HANDBALL"
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "ffhb.json")

def get(url):
    time.sleep(0.6)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "ignore")
    except Exception as e:
        print("ERR", url, e, file=sys.stderr); return ""

def blocks(page):
    for m in re.finditer(r'attributes="(.*?)"(?=[ >])', page, re.S):
        t = html.unescape(m.group(1))
        if t.startswith("{"):
            try: yield json.loads(t)
            except Exception: pass

def find(page, key):
    for b in blocks(page):
        if key in b: return b[key]
    return None

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def is_smuc(name): return (name or "").upper().startswith(CLUB)

def main():
    comps = [("departemental", c["libelle"], c["ext_competitionId"]) for c in (find(get(COMITE), "competitions") or [])]
    comps += EXTRA
    result = {"maj": datetime.datetime.now().astimezone().isoformat(timespec="minutes"), "competitions": []}
    for typ, lib, cid in comps:
        curl = f"{BASE}{typ}/{slug(lib)}-{cid}/"
        page = get(curl)
        poules = find(page, "poules") or []
        if not poules:
            p = find(page, "poule"); poules = [p] if p else []
        for p in poules:
            purl = f"{curl}poule-{p['ext_pouleId']}/"
            pp = get(purl)
            cl = find(pp, "classements") or []
            if isinstance(cl, dict): cl = cl.get("classements", [])
            teams = {c.get("equipe_libelle") for c in cl}
            if cl and not any(is_smuc(t) for t in teams): continue
            journees = json.loads((find(pp, "poule") or p).get("journees") or "[]")
            matchs = {}
            for j in journees:
                jp = get(f"{purl}journee-{j['journee_numero']}/")
                for r in find(jp, "rencontres") or []:
                    if is_smuc(r.get("equipe1Libelle")) or is_smuc(r.get("equipe2Libelle")):
                        matchs[r.get("fdmCode") or r.get("date") + r["equipe1Libelle"]] = {
                            "date": r.get("date"), "journee": r.get("journeeNumero"),
                            "domicile": r.get("equipe1Libelle"), "exterieur": r.get("equipe2Libelle"),
                            "score_dom": r.get("equipe1Score"), "score_ext": r.get("equipe2Score"),
                            "salle": r.get("gymnasiumName") or r.get("gymnasium") or ""}
            if not matchs: continue
            smuc = sorted({t for t in teams if is_smuc(t)} | {n for m in matchs.values() for n in (m["domicile"], m["exterieur"]) if is_smuc(n)})
            result["competitions"].append({
                "competition": lib.title(), "poule": p.get("libelle"), "equipes_smuc": smuc, "url": purl,
                "classement": [{"rang": c.get("place"), "equipe": c.get("equipe_libelle"), "pts": c.get("point"),
                                "j": c.get("joue"), "g": c.get("gagne"), "n": c.get("nul"), "p": c.get("perdu"),
                                "bp": c.get("butPlus"), "bc": c.get("butMoins"), "diff": c.get("diff")} for c in cl],
                "matchs": sorted(matchs.values(), key=lambda m: m["date"] or "")})
            print("OK", lib, p.get("libelle"), len(matchs), "matchs")
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
