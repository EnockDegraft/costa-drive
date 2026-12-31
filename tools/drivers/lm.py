import sys,json,numpy as np,cv2,mediapipe as mp
src,out=sys.argv[1:3]
im=cv2.imread(src);h,w=im.shape[:2]
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,max_num_faces=1,refine_landmarks=True,min_detection_confidence=.3)
r=fm.process(cv2.cvtColor(im,cv2.COLOR_BGR2RGB))
if not r.multi_face_landmarks: sys.exit('no face '+src)
L=np.array([[p.x*w,p.y*h,p.z*w] for p in r.multi_face_landmarks[0].landmark]);np.save(out,L)
b=im.copy()
for x,y,z in L: cv2.circle(b,(int(x),int(y)),max(1,w//900),(0,255,0),-1)
x0,y0=L[:,:2].min(0)-90;x1,y1=L[:,:2].max(0)+90
c=b[max(0,int(y0)):int(y1),max(0,int(x0)):int(x1)];cv2.imwrite(out+'.png',cv2.resize(c,(600,int(600*c.shape[0]/c.shape[1]))));print(src,w,h,L.shape,L[:,:2].min(0),L[:,:2].max(0))
