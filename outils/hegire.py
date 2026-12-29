"""NÛR : vérifie la table de hegire.js et permet de la prolonger.
Usage : pip install astronomy-engine hijridate, puis
  python3 outils/hegire.py          vérifie la table actuelle (code de sortie 1 en cas d'écart)
  python3 outils/hegire.py 1560     affiche la valeur de M à recopier dans hegire.js, jusqu'à l'année 1560 de l'hégire
Règle du calendrier Umm al-Qurâ depuis 1423 (R. H. van Gent, université d'Utrecht) : si, à La Mecque, la conjonction
précède le coucher du soleil et que la lune se couche après lui, le mois commence le lendemain ; sinon, le surlendemain.
La table officielle publiée passe toujours avant ce calcul. Si une table plus longue est publiée un jour, elle doit remplacer
la partie calculée. Plus on va loin, plus la rotation de la Terre est incertaine : ne pas prolonger sans nécessité."""
import math, pathlib, re, sys
from datetime import date
import astronomy as A
from hijridate import Hijri

AN0, JOUR0, FIN_OFFICIELLE = 1400, 3610, 1500   # 1er mouharram 1400 = jour 3610 depuis le 1er janvier 1970
UT0 = 10957.5                                    # écart entre 1970 et l'origine d'astronomy-engine (2000)
MECQUE = A.Observer(21.4225, 39.8262, 0)

def calcule(fin):
    """Premier jour de chaque mois, de AN0 jusqu'au 1er mouharram de l'année fin + 1, et marge en minutes."""
    out, t = [], A.SearchMoonPhase(0, A.Time(JOUR0 - UT0 - 5), 40)
    for _ in range((fin + 1 - AN0) * 12 + 1):
        c = t.ut + UT0
        j = math.floor(c + 3 / 24)               # jour civil à La Mecque (UTC + 3)
        s = A.SearchRiseSet(A.Body.Sun, MECQUE, A.Direction.Set, A.Time(j + 9 / 24 - UT0), 1)
        l = A.SearchRiseSet(A.Body.Moon, MECQUE, A.Direction.Set, A.Time(s.ut - .25), 1.2)
        out.append((j + (1 if t.ut < s.ut < l.ut else 2), min(abs(t.ut - s.ut), abs(l.ut - s.ut)) * 1440))
        t = A.SearchMoonPhase(0, A.Time(t.ut + 20), 40)
    return out

def officiel(y, m):
    g = Hijri(y, m, 1).to_gregorian()
    return (date(g.year, g.month, g.day) - date(1970, 1, 1)).days

def table(fin):
    calc, jours, ecarts = calcule(fin), [], []
    for i, (j, marge) in enumerate(calc):
        y, m = AN0 + i // 12, i % 12 + 1
        o = officiel(y, m) if y <= FIN_OFFICIELLE else j
        if y >= 1423 and o != j: ecarts.append((y, m, round(marge, 2)))
        jours.append(o)
    longueurs = [b - a for a, b in zip(jours, jours[1:])]
    assert set(longueurs) == {29, 30} and jours[0] == JOUR0, "longueur de mois impossible"
    M = "".join("%03x" % sum((longueurs[a + m] == 30) << m for m in range(12)) for a in range(0, len(longueurs), 12))
    return M, ecarts

js = (pathlib.Path(__file__).resolve().parent.parent / "hegire.js").read_text(encoding="utf8")
actuelle = re.search(r'M = "([0-9a-f]+)"', js).group(1)
fin = int(sys.argv[1]) if len(sys.argv) > 1 else AN0 + len(actuelle) // 3 - 1
M, ecarts = table(fin)
print("Mois officiels depuis 1423 que la règle ne retrouve pas (année, mois, marge en minutes) :", ecarts)
if len(sys.argv) > 1: print(M)
elif M != actuelle: sys.exit("La table de hegire.js diffère du calcul.")
else: print("hegire.js est conforme jusqu'à la fin de l'année", fin, "de l'hégire.")
