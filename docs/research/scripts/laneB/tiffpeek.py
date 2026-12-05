import sys,struct
b=open(sys.argv[1],'rb').read()
off=struct.unpack('<I',b[4:8])[0]; i=0
while off and off+2<=len(b) and i<6:
    n=struct.unpack('<H',b[off:off+2])[0]; tags={}
    for k in range(n):
        t,ty,c,v=struct.unpack('<HHII',b[off+2+12*k:off+14+12*k])
        if ty==3 and c==1: v&=0xffff
        tags[t]=(ty,c,v)
    print('IFD',i,'W',tags.get(256,(0,0,0))[2],'H',tags.get(257,(0,0,0))[2],'bits',tags.get(258,(0,0,0))[2],'compr',tags.get(259,(0,0,0))[2],'tileW',tags.get(322,(0,0,0))[2])
    off=struct.unpack('<I',b[off+2+12*n:off+6+12*n])[0]; i+=1
