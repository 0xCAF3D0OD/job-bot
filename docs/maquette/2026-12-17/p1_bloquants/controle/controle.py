#!/usr/bin/env python3
"""Contrôle chiffré des planches jobA1. usage: controle.py [liste.json|tout] sortie_prefix
Statique : jetons de couleur (hors illustrations SVG), grille de 4, rayons, tailles de texte.
Rendu (Chrome, animations coupées) : contrastes (hors zones sous un voile), cibles, noms lus, police, débordement, fond clair en sombre.
"""
import re,json,sys,os,subprocess,collections,time
PROJ=os.environ.get('PROJ','/home/claude/m/project')
CANVAS=os.environ.get('CANVAS',os.path.join(PROJ,'canvas.json'))
CONS='/home/claude/job-bot/docs/consignes-maquette.md'
tok=set(x.upper() for x in re.findall(r'#[0-9A-Fa-f]{6}',open(CONS).read()))|{'#FFFFFF','#000000'}
okR={8,18,34,999,20,24,12,10,16,0}   # jetons + rayons ouverts écrits dans les consignes (20, 24, 12, 10, 16)
okF={12,13,14,15,16,17,18,20,22,26,28,30,32}  # échelle ; 17 = initiales du tri, 20 = titre de feuille
def static(f):
    s=open(os.path.join(PROJ,f)).read()
    s=re.sub(r'<script[\s\S]*?</script>','',s); s=re.sub(r'<svg[\s\S]*?</svg>','',s)
    out=collections.Counter()
    for prop,h in re.findall(r'(color|background(?:-color)?|border(?:-[a-z]+)?|box-shadow|outline(?:-color)?)\s*:\s*[^;"]*?(#[0-9A-Fa-f]{6})',s):
        if h.upper() not in tok: out['couleur hors jeton|'+h.upper()]+=1
    for prop,val in re.findall(r'(padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;"]+)',s):
        for v in re.findall(r'(-?\d+(?:\.\d+)?)px',val):
            n=abs(float(v))
            if n%4 and n not in (1,2,3): out['espacement hors grille|'+v+' px']+=1
    for v in re.findall(r'border-radius\s*:\s*([^;"]+)',s):
        for x in re.findall(r'(\d+(?:\.\d+)?)px',v):
            if float(x) not in okR and float(x)>4: out['rayon hors jeton|'+x+' px']+=1
    for x in re.findall(r'font-size\s*:\s*(\d+(?:\.\d+)?)px',s):
        if float(x) not in okF: out['taille hors échelle|'+x+' px']+=1
    t=re.sub(r'<[^>]+>',' ',s)
    if '\u2014' in t: out['tiret cadratin|']+=1
    if re.search(r'il y a \d',t): out['date relative|']+=1
    return out
def main():
    boards=json.load(open(CANVAS))['boards']
    arg=sys.argv[1]; pre=sys.argv[2]
    files=sorted(boards) if arg=='tout' else json.load(open(arg))
    jobs=[[f,boards[f]['w'],min(boards[f]['h'],1400),f[:-8]] for f in files]
    half=[jobs[::2],jobs[1::2]]
    for i,j in enumerate(half): json.dump(j,open(f'/tmp/ctl_j{i}.json','w'))
    srv=subprocess.Popen(['python3','-m','http.server','8765','--directory',PROJ],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
    ps=[subprocess.Popen(['node','/home/claude/m/controle/dom.js',f'/tmp/ctl_j{i}.json',f'/tmp/ctl_o{i}.json'],cwd='/home/claude/m',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) for i in range(2)]
    for p in ps: p.wait()
    srv.terminate()
    dom={};[dom.update(json.load(open(f'/tmp/ctl_o{i}.json'))) for i in range(2)]
    res={}
    for f in files:
        st=static(f); d=dom.get(f[:-8],['ERREUR rendu'])
        res[f]={'statique':dict(st),'rendu':d}
    json.dump(res,open(pre+'.json','w'),ensure_ascii=False,indent=1)
    # résumé
    cats=['couleur hors jeton','espacement hors grille','rayon hors jeton','taille hors échelle','tiret cadratin','date relative','contraste','cible téléphone','cible ordinateur','sans nom lu','police','texte sous 12 px','débordement','texte sombre sur fond sombre','fond clair en sombre']
    occ=collections.Counter();pl=collections.Counter()
    for f,r in res.items():
        seen=set()
        for k,v in r['statique'].items(): c=k.split('|')[0];occ[c]+=v;seen.add(c)
        for k in r['rendu']: c=k.split('|')[0];occ[c]+=1;seen.add(c)
        for c in seen: pl[c]+=1
    L=[f'Contrôle du {time.strftime("%d.%m.%Y %H:%M")}, {len(files)} planches, script controle.py (statique + rendu Chrome 390×844 / 1440×900, animations coupées).','','| Contrôle | Planches en écart | Occurrences |','|---|---|---|']
    for c in cats: L.append(f'| {c} | {pl[c]} | {occ[c]} |')
    open(pre+'.md','w').write('\n'.join(L)+'\n')
    print('\n'.join(L))
main()
