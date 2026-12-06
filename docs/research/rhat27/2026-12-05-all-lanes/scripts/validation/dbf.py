import sys,struct
def read(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; hl,rl=struct.unpack('<HH',b[8:12])
    f=[];o=32
    while b[o]!=0x0D:
        name=b[o:o+11].split(b'\0')[0].decode(); t=chr(b[o+11]); ln=b[o+16]; f.append((name,t,ln)); o+=32
    rows=[]
    for i in range(n):
        r=b[hl+i*rl:hl+(i+1)*rl]; p=1; d={}
        for name,t,ln in f: d[name]=r[p:p+ln].decode('latin1').strip(); p+=ln
        rows.append(d)
    return f,rows
if __name__=='__main__':
    f,rows=read(sys.argv[1]); print(f); 
    for r in rows[:3]: print(r)
