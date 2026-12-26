import sherpa_onnx as so, numpy as np, glob, time
D=glob.glob('dl/sherpa-onnx-supertonic-3*')[0]+'/'
def tts(n=2): return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin'),num_threads=n)))
def noi(t,text,sid,speed=1.,steps=12):
    g=so.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={"lang":"vi"}; a=t.generate(text,g); return np.array(a.samples,dtype=np.float32),a.sample_rate
def f0(x,sr):
    import math; x=x[:]; h=int(.02*sr); w=int(.04*sr); o=[]
    for i in range(0,len(x)-w,h):
        s=x[i:i+w]; 
        if np.sqrt((s*s).mean())<.03: continue
        s=s-s.mean(); c=np.correlate(s,s,'full')[w-1:]; lo,hi=int(sr/420),int(sr/65); k=lo+c[lo:hi].argmax()
        if c[k]>.45*c[0]: o.append(sr/k)
    return (np.median(o),np.percentile(o,90)-np.percentile(o,10)) if o else (0,0)
import re,unicodedata,soxr
A='dl/sherpa-onnx-zipformer-vi-30M-int8-2026-02-09/'
def asr(): return so.OfflineRecognizer.from_transducer(encoder=A+'encoder.int8.onnx',decoder=A+'decoder.onnx',joiner=A+'joiner.int8.onnx',tokens=A+'tokens.txt',num_threads=1)
def nghe(r,x,sr):
    s=r.create_stream(); y=soxr.resample(x,sr,16000); s.accept_waveform(16000,np.concatenate([np.zeros(4800,np.float32),y.astype(np.float32),np.zeros(6400,np.float32)])); r.decode_stream(s); return s.result.text
def sach(t): return re.sub(r'\s+',' ',re.sub(r'<\w+>|[^\w\s]',' ',unicodedata.normalize('NFC',t.lower()))).strip()
def cer(a,b):
    a,b=sach(a),sach(b); d=list(range(len(b)+1))
    for i,c in enumerate(a,1):
        p,d[0]=d[0],i
        for j,e in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(c!=e))
    return d[-1]/max(1,len(a))
