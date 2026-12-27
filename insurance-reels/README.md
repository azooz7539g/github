# ريلز أمن 1201

28 ريل عربي (35–51 ثانية، 1080×1920) من أسئلة ستة نماذج اختبارات لمقرر مبادئ التأمين وإدارة المخاطر، وصفحة تعرضها مثل تطبيقات الفيديو القصير.

## إضافة فصل جديد
1. اكتب الفصل بنفس شكل `src/content3.mjs`: كل ريل فيه `steps` (التعليق الصوتي **مشكّل** والأرقام مكتوبة بالكلمات، وبعده العناصر اللي تطلع معه) و`comments` (الاسم، السؤال، الرد).
2. أضفه ولونه في `src/content.mjs`، ويصير تبويب جديد.

## البناء (من داخل `src`)
```sh
npm i && node export.mjs
python tts.py <مجلد صوت kareem>             # sherpa-onnx<1.13 مع numpy و soundfile
python hear.py <مجلد whisper-turbo> 0 1       # يفرّغ الصوت ويقارنه بالنص
node render.mjs <الموقع>/reels --stills       # صور للمراجعة، واحذف --stills للفيديو
node page.mjs <الموقع>                        # يكتب index.html
```
النماذج من إصدارات `k2-fsa/sherpa-onnx` على GitHub: `vits-piper-ar_JO-kareem-medium` و`sherpa-onnx-whisper-turbo`.
الرندر يحتاج Playwright مع Chromium و`ffmpeg`.

## التحقق
- `verify.py <مجلد النصوص>`: يعيد حساب 64 إجابة رقمية ويطابقها مع خيارات الاختبارات.
- `node dump.mjs && python check_numbers.py <مجلد النصوص>`: يحسب كل معادلة ظاهرة في الريلز والتعليقات.
- النصوص هي ناتج `pdftotext -layout` للملفات، بأسماء `1.txt` إلى `6.txt`. ملفات الاختبارات نفسها مو مرفوعة هنا.
