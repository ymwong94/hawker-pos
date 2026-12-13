# Builds index.html: inlines the QR code library into src/app.html so the app is one offline file.
import sys,os
here=os.path.dirname(os.path.abspath(__file__))
src=open(os.path.join(here,'src','app.html'),encoding='utf-8').read()
lib=open(os.path.join(here,'src','qrcode.min.js'),encoding='utf-8').read()
base=sys.argv[1] if len(sys.argv)>1 else ''
out=src.replace('/*QRLIB*/',lib.replace('</script','<\\/script'),1).replace("const RECEIPT_BASE_DEFAULT='';","const RECEIPT_BASE_DEFAULT=%r;"%base,1)
open(os.path.join(here,'index.html'),'w',encoding='utf-8').write(out)
print('index.html',len(out),'bytes')
