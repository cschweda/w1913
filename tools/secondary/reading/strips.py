import subprocess,os,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../cache/secondary'); tot=0
for n in range(int(sys.argv[1]),int(sys.argv[2])+1):
    if os.path.exists(f'{R}/strips/p{n}_c2_s1.jpg') or not os.path.exists(f'{R}/pages/p{n}.jpg'): continue
    o=subprocess.run(['sips','-g','pixelWidth','-g','pixelHeight',f'{R}/pages/p{n}.jpg'],capture_output=True,text=True).stdout
    W=int(o.split('pixelWidth:')[1].split()[0]); H=int(o.split('pixelHeight:')[1].split()[0]); cw=W//2+40
    for c,x in ((1,0),(2,W-cw)):
        y=0;k=0
        while True:
            h=min(680,H-y); k+=1
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{R}/pages/p{n}.jpg','-vf',f'crop={cw}:{h}:{x}:{y}','-q:v','3',f'{R}/strips/p{n}_c{c}_s{k}.jpg'],check=True); tot+=1
            if y+h>=H: break
            y+=600
print(tot,'strips cut')
