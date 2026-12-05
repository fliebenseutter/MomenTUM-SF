import sys, struct, zlib
b=open(sys.argv[1],'rb').read()
sig,ver,flag,meth,t,d,crc,cs,us,nl,el=struct.unpack('<IHHHHHIIIHH',b[:30])
name=b[30:30+nl].decode(); off=30+nl+el
print('file',name,'method',meth,'flag',flag)
data=zlib.decompressobj(-15).decompress(b[off:])
lines=data.decode('utf-8','replace').splitlines()
print('decompressed lines',len(lines))
for l in lines[:4]: print(l)
print('...'); print(lines[-2])
