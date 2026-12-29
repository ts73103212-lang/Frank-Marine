"""画面で使う文字だけを、Zen Maru Gothic から抜き出す。使い方: python3 tools/art/fonts.py <ttfのフォルダ>"""
import sys, glob, subprocess, pathlib, unicodedata
root = pathlib.Path(__file__).resolve().parents[2]; src = pathlib.Path(sys.argv[1]); out = root / 'src/art/fonts'; out.mkdir(parents=True, exist_ok=True)
t = set(''.join(pathlib.Path(f).read_text('utf8') for f in glob.glob(str(root / 'src/**/*.js*'), recursive=True) + [str(root / 'src/ui/index.html')])) - set('\n\r\t')
t |= {chr(c) for c in range(0x20, 0x7f)} | {chr(c) for c in range(0x3041, 0x30ff)} | set('、。・「」『』（）！？ー〜…—−×÷％＋－★☆①②③一二三四五六七八九十百千万億年月日号丸船海風波潮浜浦島湊港光星空雲虹花桜松竹梅鶴亀龍虎鯨鯛鰹鮪鮭海豚鴎燕鷹鷲犬猫熊兎狐狸福寿幸栄宝金銀銅鉄光輝明朝昼夕夜春夏秋冬東西南北大小中新古第壱弐参天地山川谷森林雪氷火水木土太陽愛夢希望勇気力心友家父母兄弟姉妹子孫進勝恵永久平和安静清正誠真善美')
(root / '.cache').mkdir(exist_ok=True); tx = root / '.cache/chars.txt'; tx.write_text(''.join(sorted(t)), 'utf8')
for w, n in ((500, 'Medium'), (700, 'Bold'), (900, 'Black')): subprocess.run(['pyftsubset', str(src / f'ZenMaruGothic-{n}.ttf'), f'--text-file={tx}', '--flavor=woff2', '--layout-features=palt,kern,liga', f'--output-file={out}/zmg-{w}.woff2'], check=True)
print(len(t), '文字', [f'{p.name} {p.stat().st_size // 1024}KB' for p in sorted(out.glob('*.woff2'))])
