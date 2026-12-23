from grade import *
H=dict(color=(.12,.075,.052),density=.0010,falloff=75,sky=0)
for t in ('t1','t2','t3','t4'): finish(t,exposure=.9,fogs=[H],bl=(.10,1.),sat=.85)
