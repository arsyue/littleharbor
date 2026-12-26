"""Standalone voice pass for Wordbound, following the existing Little Harbor Kokoro pipeline."""
import json, os, pathlib, subprocess, tempfile
import numpy as np, torch, soundfile as sf
from imageio_ffmpeg import get_ffmpeg_exe
from kokoro import KPipeline
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'site'/'audio'
out.mkdir(parents=True,exist_ok=True)
plan=json.loads((root/'build'/'lines.json').read_text())
torch.set_num_threads(min(4, os.cpu_count() or 2))
torch.manual_seed(26)
data={}
manifest=out/'manifest.json'
previous=json.loads(manifest.read_text())['clips'] if manifest.exists() else {}
pipeline=KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M', device='cpu')
voices=['af_heart','af_sarah','af_bella']
speeds=[.86,.905,.95]
ff=get_ffmpeg_exe()
with tempfile.TemporaryDirectory() as tmp:
    for i,(key,(route,txt)) in enumerate(plan.items()):
        voice=voices[route]
        speed=speeds[route]
        if '-use' in key:speed-=.03
        old=previous.get(key,{})
        target=out/(key+'.mp3')
        if old.get('text')==txt and old['voice']==voice and old['speed']==speed and target.is_file() and target.stat().st_size==old['bytes']:
            data[key]=old
            continue
        with torch.inference_mode():
            blocks=[clip.detach().cpu().numpy() for _,_,clip in pipeline(txt,voice=voice,speed=speed) if clip is not None]
        wave=np.concatenate(blocks).astype(np.float32)
        assert np.isfinite(wave).all() and np.sqrt(np.mean(wave**2))>.002 and 18000<len(wave)<60*24000,key
        src=pathlib.Path(tmp)/'take.wav'
        sf.write(src,wave,24000)
        path=out/(key+'.mp3')
        flt='loudnorm=I=-18:TP=-2:LRA=8,apad=pad_dur=0.18'
        if key.endswith('-radio'):flt='highpass=f=138,lowpass=f=7350,'+flt
        subprocess.run([ff,'-v','error','-y','-i',str(src),'-af',flt,'-ar','24000','-ac','1','-codec:a','libmp3lame','-b:a','64k',str(path)],check=True)
        size=len(subprocess.check_output([ff,'-v','error','-i',str(path),'-f','f32le','-ar','24000','-ac','1','pipe:1']))
        assert size>70000
        data[key]={'voice':voice,'speed':speed,'duration':round(size/96000,3),'text':txt,'bytes':path.stat().st_size}
        print('VOICE',i+1,key,round(size/96000,1),flush=True)
assert len(data)==len(plan)
(out/'manifest.json').write_text(json.dumps({'engine':'Kokoro-82M','clips':data},indent=2))
