# Step 1 of settling the two readings: list the entries the readers disagree on (beyond accent weight),
# find each on its page (tesseract, used only to locate lines) and cut a zoomed crop for a third reader.
import sys,os,re,json,csv,difflib,subprocess,unicodedata,collections
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../cache/secondary')
def norm(s):
    if s is None: return None
    s=unicodedata.normalize('NFC',s).replace('ɴ','N').replace("'",'′').replace('ʹ','′').replace('ʺ','″').replace('’','′').replace('"','″')
    s=re.sub(r'\s*;\s*',';',s); return re.sub(r'\s+',' ',s).strip()
acc=lambda s: re.sub('[′″]','′',s)
plain=lambda s: re.sub(r'[^a-zæœ]','',unicodedata.normalize('NFD',s.lower()))
rows=[x for x in json.load(open(f'{B}/rows-all.json',encoding='utf-8')) if x['leaf']<=815]
want=collections.defaultdict(list)
for x in rows:
    a,b=norm(x['a']),norm(x['b'])
    if a is None or b is None or acc(a)!=acc(b): want[x['leaf']].append(x)
print(sum(len(v) for v in want.values()),'entries on',len(want),'pages')
tasks=[]
# Line positions from the Internet Archive's own OCR of the scan (archive-ocr/djvu.xml): used only to find where an entry is.
import xml.etree.ElementTree as ET
pagelines={}
for ev,el in ET.iterparse(f'{B}/archive-ocr/djvu.xml',events=('end',)):
    if el.tag!='OBJECT': continue
    m=re.search(r'_(\d{4})\.djvu',el.get('usemap') or '')
    leaf=int(m.group(1))-1 if m else -1   # the Archive's file counts one ahead of the page images' numbers (checked on pages 44 to 46)
    if leaf in want:
        W_,H_=int(el.get('width')),int(el.get('height')); Ls=[]
        for ln in el.iter('LINE'):
            ws=[(w.text or '',[int(float(c)) for c in w.get('coords').split(',')[:4]]) for w in ln.iter('WORD') if (w.text or '').strip()]
            if not ws: continue
            Ls.append({'words':[w for w,_ in ws],'l':min(c[0] for _,c in ws),'r':max(c[2] for _,c in ws),'t':min(min(c[1],c[3]) for _,c in ws),'b':max(max(c[1],c[3]) for _,c in ws)})
        pagelines[leaf]=(W_,H_,Ls)
    el.clear()
print(len(pagelines),'pages of positions')
for leaf in sorted(want):
    img=f'{B}/pages/p{leaf}.jpg'
    if leaf not in pagelines: continue
    W_,H_,L=pagelines[leaf]
    if not L: continue
    o=subprocess.run(['sips','-g','pixelWidth','-g','pixelHeight',img],capture_output=True,text=True).stdout
    PW=int(o.split('pixelWidth:')[1].split()[0]); PH=int(o.split('pixelHeight:')[1].split()[0])
    k=PW/W_
    for x in L:
        for f in ('l','r','t','b'): x[f]=int(x[f]*k)
    for x in L: x['col']=0 if x['l']<PW/2-40 else 1
    L.sort(key=lambda x:(x['col'],x['t']))
    for n,x in enumerate(want[leaf]):
        hw=plain((x['h'] or x['hb']).split(',')[0]); best=None; bs=0
        for i,ln in enumerate(L):
            if ln['words'][0].isupper() and len(ln['words'][0])>2: continue
            first=plain(ln['words'][0]); two=plain(''.join(ln['words'][:2]))
            sc=max(difflib.SequenceMatcher(None,hw,first).ratio(),difflib.SequenceMatcher(None,hw,two[:len(hw)]).ratio())
            if sc>bs and len(first)>=min(2,len(hw)): bs=sc; best=i
        if best is None or bs<0.8: tasks.append({'id':f'p{leaf}-{n:02d}','leaf':leaf,'h':x['h'],'hb':x['hb'],'a':norm(x['a']),'b':norm(x['b']),'img':None}); continue
        q=L[best]; top=max(0,q['t']-14); bot=min(PH,q['t']+96); x0=0 if q['col']==0 else PW//2-30; w=min(PW-x0,PW//2+30)
        f=f'p{leaf}-{n:02d}.jpg'
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',img,'-vf',f'crop={w}:{bot-top}:{x0}:{top},scale=iw*2:ih*2:flags=lanczos','-q:v','3',f'{B}/adj/img/{f}'],check=True)
        tasks.append({'id':f'p{leaf}-{n:02d}','leaf':leaf,'h':x['h'],'hb':x['hb'],'a':norm(x['a']),'b':norm(x['b']),'img':f,'word':re.sub(r'[′″\-]','',(x['h'] or x['hb']).split(',')[0])})
json.dump(tasks,open(f'{B}/adj/tasks.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
found=[t for t in tasks if t['img']]
print(len(found),'located,',len(tasks)-len(found),'not found')
# batches of 24 for the readers: id and the plain word only (the earlier readings are not shown)
for i in range(0,len(found),24):
    with open(f'{B}/adj/batch{i//24:02d}.tsv','w',encoding='utf-8') as f:
        for t in found[i:i+24]: f.write(f"{t['id']}\t{t['img']}\t{t['word']}\n")
print((len(found)+23)//24,'batches')
