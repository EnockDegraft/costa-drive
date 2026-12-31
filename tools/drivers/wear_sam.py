wr={s:(J[BN['wrist.'+s]['head']],(lambda d:d/np.linalg.norm(d))(J[BN['wrist.'+s]['head']]-J[BN['lowerarm01.'+s]['head']])) for s in'LR'}
SK=F['helper-skirt'][:,:,0];SN=normals(V,tris(SK));top=TG[((tc[:,1]>2.2)|(np.abs(tc[:,0])>3.3))&(tc[:,1]<7.35-.42*np.clip((tc[:,2]+.1)/.9,0,1))]
cutN=[((0,1.35,0),(0,-1,0),lambda p:abs(p[0])<3.3 and p[1]<2.2)]+[(a-d*.06,d,(lambda e:lambda p:p[0]*e>3.5)(1 if s=='L' else -1)) for s,(a,d) in wr.items()]
drape('jacket',[(V+TN*.14,top),(V+SN*.13,SK)],.0105,cutN,22,7000,clothM,uvC,lambda p:1.0 if (p[1]>6.4 and abs(p[0])<1.7) or p[1]<1.6 else .85 if any(abs((p-a)@d)<.2 and abs(p[0])>3.5 for a,d in wr.values()) else 0,hi=2048,stiff=9,round_neck=(.2,.70,.76))
exec(open('loft.py').read())
rows=[]
for a in lin(3,357,49):
    a=math.radians(a);bk=(1-math.cos(a))/2;s_,c_=math.sin(a),math.cos(a);yt=7.10+.52*bk;rows.append([(s_*(nrx+r),y,nz_+c_*(nrz+r)) for r,y in((.17,yt-.50),(.12,yt-.2),(.10,yt),(.12,yt+.02),(.15,yt),(.19,yt-.5))])
o=loft('collar',rows,clothM,.003,rep=(.06,.05),flip=True)
orM=mat('piping',None,(.76,.11,.006),.6,.3)
loft('piping',[[(math.sin(t)*(nrx+.125+r),7.12+.52*(1-math.cos(t))/2+h,nz_+math.cos(t)*(nrz+.125+r)) for r,h in((-.022,0),(0,.028),(.022,0))] for t in np.radians(lin(3,357,49))],orM,.002,flip=True)
trM=mat('trousers',None,(.022,.022,.026),.8,.2);make('trousers',legs(hem=1.2),TG[(tc[:,1]<1.75)&(np.abs(tc[:,0])<3)&(tc[:,1]>-8.4)],trM,uvC,smooth=3,solid=.003,cuts=[((0,-7.72,0),(0,-1,0))])
shoeM=mat('shoes',None,(.02,.02,.022),.5,.4);X=V+TN*.1;X[:,1]=np.maximum(X[:,1],GY);make('shoes',X,TG[(tc[:,1]<-6.9)],shoeM,uvC,smooth=2)
