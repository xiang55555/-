"""Bundle the desktop edition as one self-contained HTML document."""
from base64 import b64encode
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
output = Path(sys.argv[1]) if len(sys.argv)>1 else root / 'wendao.html'
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'style.css').read_text(encoding='utf-8')
for name, mime in [('brush.ttf', 'font/ttf'), ('mountains.png', 'image/png'), ('sea.png', 'image/png')]:
    path = 'assets/' + name
    data = b64encode((root / path).read_bytes()).decode('ascii')
    css = css.replace('url('+path+')', 'url(data:'+mime+';base64,'+data+')')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>'+css+'</style>')
for name in ('story.js', 'engine.js', 'wheel.js', 'app.js'):
    code = (root / name).read_text(encoding='utf-8')
    html = html.replace('<script src="'+name+'"></script>', '<script>'+code+'</script>')
license_text = (root / 'assets/OFL.txt').read_text(encoding='utf-8')
html = html.replace('</body>', '<!--\n'+license_text+'\n-->\n</body>')
output.write_text(html, encoding='utf-8')
