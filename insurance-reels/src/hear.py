"""Transcribe each narrated line back (Whisper turbo) and score it against the script.
usage: python hear.py <whisper dir> <part> <n parts>"""
import sherpa_onnx as O, json, sys, re, glob, difflib, soundfile as sf
r = sys.argv[1] + '/turbo'; part, n = int(sys.argv[2]), int(sys.argv[3])
rec = O.OfflineRecognizer.from_whisper(encoder=r+'-encoder.int8.onnx', decoder=r+'-decoder.int8.onnx', tokens=r+'-tokens.txt', language='ar', task='transcribe', num_threads=2)
def norm(s):
    s = re.sub('[\u064b-\u0652\u0640]', '', s); s = re.sub('[أإآ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    return re.sub(r'[^\u0621-\u064a0-9 ]', '', s)
for f in sorted(glob.glob('build/wav/*.json'))[part::n]:
    m = json.load(open(f))
    if m.get('heard'): continue
    y, sr = sf.read(f[:-4] + 'wav', dtype='float32')
    st = rec.create_stream(); st.accept_waveform(sr, y); rec.decode_stream(st)
    m['heard'] = st.result.text; m['sim'] = round(difflib.SequenceMatcher(None, norm(m['say']), norm(m['heard'])).ratio(), 3)
    json.dump(m, open(f, 'w'), ensure_ascii=False)
