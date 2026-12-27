"""Narrate every line with the Piper 'kareem' voice (sherpa-onnx<1.13).  usage: python tts.py <voice dir>"""
import sherpa_onnx as O, json, os, sys, hashlib, re, numpy as np, soundfile as sf
vd = sys.argv[1]; os.makedirs('build/wav', exist_ok=True)
m = [f for f in os.listdir(vd) if f.endswith('.onnx')][0]
tts = O.OfflineTts(O.OfflineTtsConfig(model=O.OfflineTtsModelConfig(num_threads=4, vits=O.OfflineTtsVitsModelConfig(model=f'{vd}/{m}', tokens=vd+'/tokens.txt', data_dir=vd+'/espeak-ng-data', noise_scale=.5, noise_scale_w=.6))))
SPEED, VER = 1.09, 'b'
# a word-final ta marbuta with no case ending is spoken as h, not t
spoken = lambda s: re.sub('ة(?![\u064b-\u0652])', 'ه', s)
for x in json.load(open('build/script.json', encoding='utf8')):
    for j, s in enumerate(x['say']):
        h = hashlib.sha1((s + str(SPEED) + VER).encode()).hexdigest()[:10]; meta = f'build/wav/{x["id"]}-{j}.json'
        if os.path.exists(meta) and json.load(open(meta))['h'] == h: continue
        a = tts.generate(spoken(s), speed=SPEED); y = np.array(a.samples, dtype=np.float32)
        k = np.where(abs(y) > .004)[0]; y = y[max(0, k[0]-600):k[-1]+3000]
        sf.write(meta[:-4] + 'wav', y, a.sample_rate)
        json.dump({'h': h, 'dur': len(y)/a.sample_rate, 'say': s}, open(meta, 'w'), ensure_ascii=False)
