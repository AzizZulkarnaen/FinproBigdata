"""3 combo per menu. Kandidat disusun manual; urutan ditentukan bukti paket GoFood."""
import re, warnings
import pandas as pd
from estimasi_hpp import RESEP, POLA
warnings.filterwarnings('ignore')

# item pendamping: pola nama di GoFood
ITEM = {'Nasi putih':r'\bnasi\b','Sambal bawang':r'sambal bawang|sambel bawang','Sambal matah':r'matah','Sambal ijo':r'sambal ijo|sambal hijau|sambel ijo',
'Lalapan':r'lalap','Tempe':r'tempe','Tahu':r'\btahu\b','Telur':r'telur|telor','Kerupuk':r'kerupuk|krupuk','Acar':r'\bacar','Kentang goreng':r'kentang goreng|french fries',
'Pangsit goreng':r'pangsit','Sate telur':r'sate telur|sate telor','Es teh manis':r'(es|ice) ?teh|teh manis','Es jeruk':r'(es|ice) jeruk','Air mineral':r'air mineral|aqua',
'Kopi hitam':r'americano|kopi hitam','Kopi susu':r'kopi susu','Teh hangat':r'teh (hangat|panas|tawar)','Susu cokelat':r'susu cok?elat|chocolate','Soda':r'soda|cola|fanta|sprite',
'Jus jeruk':r'jus jeruk|orange juice','Donat':r'donat|donut','Kroisan':r'croissant|kroisan','Kukis':r'cookies|kukis','Roti bakar':r'roti bakar','Pisang goreng':r'pisang goreng',
'Dimsum':r'dimsum|dim sum','Es krim':r'es krim|ice cream','Buah potong':r'buah','Cireng':r'cireng','Bakwan':r'bakwan','Sambal kacang':r'bumbu kacang|sambal kacang'}

def c(s): return [x.split('+') for x in s.split(';')]
# 5 kandidat per kelompok; urutan = prioritas bila tanpa bukti
KELOMPOK = [
 ('Ayam bakar,Ayam geprek', c('Nasi putih+Sambal bawang+Es teh manis;Nasi putih+Tahu+Tempe;Nasi putih+Lalapan+Es jeruk;Nasi putih+Telur+Es teh manis;Nasi putih+Sambal matah+Air mineral')),
 ('Nasi goreng,Mi goreng,Nasi lemak,Nasi uduk,Bento', c('Telur+Es teh manis;Kerupuk+Es jeruk;Sate telur+Air mineral;Pangsit goreng+Es teh manis;Tempe+Sambal ijo+Teh hangat')),
 ('Nasi Padang,Rendang,Gudeg,Opor ayam', c('Telur+Sambal ijo+Es teh manis;Kerupuk+Teh hangat;Tahu+Tempe+Es jeruk;Nasi putih+Es teh manis;Nasi putih+Kerupuk+Air mineral')),
 ('Bakso,Mi ayam,Misoa,Seblak,Capcai', c('Pangsit goreng+Es teh manis;Kerupuk+Es jeruk;Telur+Es teh manis;Dimsum+Air mineral;Bakwan+Teh hangat')),
 ('Soto Betawi,Soto ayam,Rawon,Bubur ayam', c('Nasi putih+Kerupuk+Es teh manis;Sate telur+Teh hangat;Tempe+Es jeruk;Telur+Teh hangat;Bakwan+Air mineral')),
 ('Gado-gado,Ketoprak,Sate maranggi,Papeda', c('Kerupuk+Es teh manis;Nasi putih+Es jeruk;Telur+Es teh manis;Sambal kacang+Teh hangat;Acar+Air mineral')),
 ('Hamburger,Piza,Sushi', c('Kentang goreng+Soda;Kentang goreng+Es teh manis;Dimsum+Jus jeruk;Es krim+Soda;Susu cokelat')),
 ('Bakwan,Cilok,Cireng,Dimsum,Lumpia,Siomay,Pempek,Tempe mendoan,Wonton', c('Es teh manis;Sambal bawang+Es jeruk;Sambal kacang+Es teh manis;Teh hangat;Kopi hitam')),
 ('Bento cake,Bolu kukus,Bomboloni,Donat,Kroisan,Kukis,Lapis legit,Martabak,Mille crepes,Moci', c('Kopi susu;Kopi hitam;Es teh manis;Susu cokelat;Teh hangat')),
 ('Es krim,Es teler,Mango Sticky Rice,Salad buah', c('Kukis;Roti bakar;Pisang goreng;Air mineral;Donat')),
 ('Air soda,Jus,Smoothies', c('Kentang goreng;Roti bakar;Dimsum;Pisang goreng;Buah potong')),
 ('Kopi,Kopi susu,Matcha,Susu,Susu cokelat,Teh,Teh Thailand,Teh susu', c('Donat;Roti bakar;Pisang goreng;Kroisan;Kukis'))]

g = pd.read_csv('gofood_menu_clean_final.csv', encoding='utf-8-sig')
g = g[g.status_harga == 'Normal'].copy()
g['nama'] = g['product'].str.lower().str.strip()
g['teks'] = g.nama + ' ' + g.description.fillna('').str.lower()
satuan = g[g.tipe_menu_final == 'Menu Satuan']
paket = g[g.tipe_menu_final.str.contains('Paket|Combo|Lauk|Bundl', case=False) | g.nama.str.contains(r'paket|combo|hemat|\+')]

def pola_menu(m): return POLA.get(m, r'\b' + m.lower() + r'\b')
def harga(nama, pola):
    if nama in ITEM:   # pendamping: hanya produk yang berdiri sendiri, bukan hidangan lain yang memuat katanya
        p = r'^nasi( putih)?$' if nama == 'Nasi putih' else (r'^(?:extra |tambah |es |ice |iced |hot )*(?:' + pola +
             r')(?: goreng| manis| original| dingin| panas| dadar| ceplok| rebus)?$')
    else:
        p = pola
    d = g[~g.index.isin(paket.index)] if nama in ITEM else satuan   # nasi/tambahan punya tipe lain
    x = d[d.nama.str.contains(p)]
    return x.harga_aktual.median() if len(x) else None

menus = [b.split(':')[0] for b in RESEP.split('\n')]
rows = []
for daftar, kandidat in KELOMPOK:
    for m in daftar.split(','):
        p = paket[paket.nama.str.contains(pola_menu(m))]
        nilai = []
        for urut, isi in enumerate(kandidat):
            # merchant unik yang menjual menu bersama tiap pendamping
            n = [p[p.teks.str.contains(ITEM[i])].merchant_name.nunique() for i in isi]
            nilai.append((sum(n)/len(n), -urut, isi, n))
        for ke, (skor, _, isi, n) in enumerate(sorted(nilai, reverse=True)[:3], 1):
            hs = [harga(m, pola_menu(m))] + [harga(i, ITEM[i]) if not i.startswith('Sambal') else 3000 for i in isi]
            total = None if any(h is None for h in hs) else sum(hs)
            rows.append(dict(Menu=m, Combo_Ke=ke, Isi_Combo=' + '.join([m] + isi),
                Skor_Bukti_GoFood=round(skor, 1), Rincian_Bukti='; '.join(f'{i}: {k} merchant' for i, k in zip(isi, n)),
                Dasar_Kecocokan='Data GoFood' if min(n) >= 3 else ('Bukti lemah' if max(n) > 0 else 'Pertimbangan kuliner'),
                Harga_Normal=total, Harga_Combo_Saran=None if total is None else round(total*0.9/500)*500))
out = pd.DataFrame(rows)
assert len(out) == len(menus)*3 and set(out.Menu) == set(menus)
out.to_csv('combo_menu.csv', index=False, encoding='utf-8-sig')
