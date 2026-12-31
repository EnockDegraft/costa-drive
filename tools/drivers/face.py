import sys,io,base64,re
from PIL import Image
w,js=sys.argv[1:3];im=Image.open(f'{w}_three.png').convert('RGB');W,H=im.size;im=im.crop((int(W*.06),int(H*.04),int(W*.94),int(H*.04)+int(W*.88*1.25))).resize((224,280),Image.LANCZOS);b=io.BytesIO();im.save(b,'WEBP',quality=84);s=open(js).read();s=re.sub(r'"face":"[^"]*",','',s);s=s.replace('"tex":{','"tex":{"face":"data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'",',1);open(js,'w').write(s)
