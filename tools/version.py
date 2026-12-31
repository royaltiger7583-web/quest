"""앱 파일의 내용으로 버전 번호를 만들어 sw.js 에 적는다. 파일을 고친 뒤 올리기 전에 실행한다."""
import hashlib, json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
files = ['index.html', 'style.css', 'manifest.json', 'font.woff2', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'] + sorted(f'js/{p.name}' for p in (root / 'js').glob('*.js'))
h = hashlib.sha256()
for f in files:
    h.update(f.encode() + b'\0' + (root / f).read_bytes())
sw = root / 'sw.js'
s = sw.read_text(encoding='utf-8')
line = f"const V = '{h.hexdigest()[:10]}', C = 'quest-' + V, F = {json.dumps(['./'] + files[1:])};"
s = re.sub(r"const V = .*;", lambda m: line, s, count=1)
sw.write_text(s, encoding='utf-8')
print(line[:28])
