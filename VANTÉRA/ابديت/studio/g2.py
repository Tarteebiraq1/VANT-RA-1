from grade import *
F=dict(color=(.80,.56,.42),density=.012,falloff=38,sky=0)
F2=dict(color=(.62,.50,.46),density=.0004,falloff=400,sky=0)
for t in ('t1','t2','t3','t4'): finish(t,exposure=.2,fogs=[F2,F],bl=(.05,1.),sat=.85)
R=dict(color=(.050,.040,.034),density=.0042,falloff=120,sky=.35)
for t in ('u1','u2','u3'): finish(t,exposure=1.2,fogs=[R],bl=(.16,.6),sat=.8,rn={})
