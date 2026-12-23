import sys,cv2,numpy as np
o='/home/claude/work/out/';f=sys.argv[2:];n=int(sys.argv[1]);W=int(1500/n)
I=[cv2.imread(o+x+'.png') for x in f];I=[cv2.resize(i,(W,int(W*i.shape[0]/i.shape[1])),interpolation=cv2.INTER_AREA) for i in I]
R=[]
for k in range(0,len(I),n):
    r=I[k:k+n];h=max(i.shape[0] for i in r);r=[np.pad(i,((0,h-i.shape[0]),(0,0),(0,0))) for i in r]
    while len(r)<n:r.append(np.zeros_like(r[0]))
    R.append(np.hstack(r))
cv2.imwrite('/tmp/s.jpg',np.vstack(R),[1,88])