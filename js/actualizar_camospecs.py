import re
import time
import shutil
from pathlib import Path
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin

API = "https://camospecs.com/wp-json/wp/v2/faction?per_page=100"
OUTPUT = Path("camospecs-data.js")
BACKUP = Path("camospecs-data.backup.js")

class UnitLinkParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.units = []
        self.in_unit_link = False
        self.href = ""
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            attrs = dict(attrs)
            href = attrs.get("href", "")
            if "/unit/" in href:
                self.in_unit_link = True
                self.href = urljoin("https://camospecs.com/", href)
                self.parts = []

    def handle_data(self, data):
        if self.in_unit_link:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self.in_unit_link:
            name = " ".join(" ".join(self.parts).split())
            if name and self.href:
                self.units.append((name, self.href))
            self.in_unit_link = False
            self.href = ""
            self.parts = []

def get_json(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 BattleTechInventoryCatalog/1.0"})
    with urlopen(request, timeout=30) as response:
        import json
        return json.loads(response.read().decode("utf-8"))

def get_html(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 BattleTechInventoryCatalog/1.0"})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", errors="replace")

def js_string(value):
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ") + '"'

def main():
    if not OUTPUT.exists():
        raise SystemExit("No encuentro camospecs-data.js en esta carpeta.")

    original = OUTPUT.read_text(encoding="utf-8")
    # Identifica las categorías que ya existen para no duplicarlas.
    existing = set(re.findall(r'^\s*"([^"]+)"\s*:\s*\[', original, flags=re.M))

    factions = get_json(API)
    excluded = {"Camo", "Special Projects", "Mercenaries A-K", "Mercenaries L-Z"}
    factions = [
        f for f in factions
        if f.get("title", {}).get("rendered")
        and f["title"]["rendered"] not in excluded
        and not f["title"]["rendered"].startswith("House Colors")
    ]

    additions = []
    failures = []
    for faction in factions:
        name = faction["title"]["rendered"]
        if name in existing or name == "Mercenaries":
            continue

        try:
            html = get_html(faction["link"])
            parser = UnitLinkParser()
            parser.feed(html)

            # Deduplicar por URL, conservando el primer nombre encontrado.
            seen = set()
            units = []
            for unit_name, unit_url in parser.units:
                if unit_url not in seen:
                    seen.add(unit_url)
                    units.append((unit_name, unit_url))

            if not units:
                failures.append((name, "No se encontraron enlaces /unit/ en la página"))
                continue

            lines = [f"    {js_string(name)}: ["]
            for i, (unit_name, unit_url) in enumerate(units):
                comma = "," if i < len(units) - 1 else ""
                lines.append(
                    f"        {{ nombre: {js_string(unit_name)}, url: {js_string(unit_url)} }}{comma}"
                )
            lines.append("    ]")
            additions.append("\n".join(lines))
            print(f"OK: {name}: {len(units)} unidades")
        except Exception as error:
            failures.append((name, str(error)))
            print(f"ERROR: {name}: {error}")

        time.sleep(0.35)

    if not additions:
        print("No se han añadido categorías nuevas.")
        return

    # Quita los puntos y coma finales sobrantes y añade las categorías antes de la llave raíz.
    cleaned = original.rstrip()
    while cleaned.endswith(";"):
        cleaned = cleaned[:-1].rstrip()
    if not cleaned.endswith("}"):
        raise SystemExit("El archivo no termina con la llave de cierre esperada; no se ha modificado.")

    body = cleaned[:-1].rstrip()
    if body.endswith("]"):
        body += ","
    new_text = body + "\n\n" + ",\n\n".join(additions) + "\n\n};\n"

    shutil.copy2(OUTPUT, BACKUP)
    OUTPUT.write_text(new_text, encoding="utf-8")
    print(f"\nArchivo actualizado: {OUTPUT}")
    print(f"Copia de seguridad: {BACKUP}")
    print(f"Categorías añadidas: {len(additions)}")
    if failures:
        print("\nFacciones que requieren revisión manual:")
        for name, reason in failures:
            print(f"- {name}: {reason}")

if __name__ == "__main__":
    main()
