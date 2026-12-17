"""Pipeline scoring rekomendasi menu UMKM (38 provinsi x 61 menu).
Memakai takaran (RESEP), pola produk (POLA), dan asumsi harga (LAIN) dari estimasi_hpp.py."""
import re, warnings
import numpy as np
import pandas as pd
from estimasi_hpp import RESEP, POLA, KOMODITAS, LAIN, AREA
warnings.filterwarnings('ignore', message='This pattern is interpreted')

TAHUN_PENGELUARAN = 2026
SATUAN_PENGELUARAN = 1000          # ASUMSI: data dalam RIBU rupiah per orang per tahun
BOBOT_A = {'GNN':.35, 'FFS':.40, 'Competition':.15, 'RS':.10}
CEK_PORSI = {'Lapis legit','Bento cake','Kukis','Bolu kukus','Piza','Martabak'}   # kemungkinan dijual per loyang/kotak

KATEGORI = {'Minuman':['Air soda','Jus','Kopi','Kopi susu','Matcha','Smoothies','Susu','Susu cokelat','Teh','Teh Thailand','Teh susu'],
 'Dessert & Kue':['Bento cake','Bolu kukus','Bomboloni','Donat','Es krim','Es teler','Kroisan','Kukis','Lapis legit','Mango Sticky Rice','Martabak','Mille crepes','Moci','Salad buah'],
 'Camilan':['Bakwan','Cilok','Cireng','Dimsum','Lumpia','Pempek','Siomay','Tempe mendoan','Wonton']}
KAT = {m:k for k, v in KATEGORI.items() for m in v}

def prov(s):
    s = re.sub(r'\s+', ' ', str(s).lower().replace('.', ' ')).strip()
    return {'d i yogyakarta':'di yogyakarta', 'daerah istimewa yogyakarta':'di yogyakarta',
            'kep bangka belitung':'kepulauan bangka belitung'}.get(s, s)

def baca(f):
    return pd.read_csv(f, encoding='utf-8-sig')

# ---------- data dasar ----------
master = baca('master_harga_HPP_38_provinsi.csv')
master['key'] = master['Nama Provinsi'].map(prov)
daftar_prov = master[['Kode Provinsi','Nama Provinsi','key']].drop_duplicates('key')
assert len(daftar_prov) == 38
resep = {}
for baris in RESEP.split('\n'):
    menu, isi = baris.split(':')
    resep[menu] = [(b, float(q)) for b, q in (x.rsplit(' ', 1) for x in isi.split(',')) if float(q) > 0]

# ---------- 1. GNN ----------
def skor_gnn():
    d = baca('hasil_prediksi_gnn_trend_full.csv')
    d['key'] = d.Provinsi.map(prov)
    assert d.Prediksi_GNN.between(0, 100).all() and not d.duplicated(['key','Menu']).any()
    return d[['key','Menu','Prediksi_GNN']].rename(columns={'Prediksi_GNN':'GNN_Score'})

# ---------- 2A. HPP & harga jual ----------
def harga_bahan():
    """{(provinsi, komoditas): (harga per kg/liter, 'aktual'|'proxy')}"""
    h = {}
    for r in master.dropna(subset=['Harga_Final']).itertuples():
        jenis = 'proxy' if 'Proxy' in r.Sumber_Harga_Final else 'aktual'
        h[(r.key, r.Komoditas)] = (r.Harga_Final, jenis)
    w = baca('harga_bahan_pokok_master.csv')
    w = w[w['Jenis Data'] == 'Historis'].copy()
    w['t'] = w.Tahun*100 + w.Bulan
    w['Komoditas'] = w.Komoditas.replace('Minyak Goreng Kemasan/Curah', 'Minyak Goreng Kemasan')
    w = w[w.t >= 202609].sort_values('t').groupby(['Provinsi','Komoditas']).tail(1)   # hanya data terbaru
    for r in w.itertuples():
        h[(prov(r.Provinsi), r.Komoditas)] = (r.Harga, 'aktual')
    return h

def hpp_dan_ketersediaan():
    h = harga_bahan()
    nasional = {k: np.median([v[0] for (p, c), v in h.items() if c == k and v[1] == 'aktual']) for k in set(KOMODITAS.values())}
    rows = []
    for p in daftar_prov.key:
        for menu, isi in resep.items():
            total = asumsi = 0; n = {'aktual':0, 'proxy':0, 'tidak_ada':0}
            for bahan, qty in isi:
                kom = KOMODITAS.get(bahan)
                if kom:
                    harga, jenis = h.get((p, kom), (nasional[kom], 'proxy'))
                else:
                    harga, jenis = float(LAIN[bahan]), 'tidak_ada'
                biaya = qty*harga/1000
                total += biaya; n[jenis] += 1
                if jenis == 'tidak_ada': asumsi += biaya
            rows.append(dict(key=p, Menu=menu, HPP=total, Porsi_HPP_dari_Asumsi=asumsi/total,
                             Ingredient_Availability_Score=100*n['aktual']/len(isi),
                             Bahan_Aktual=n['aktual'], Bahan_Proxy=n['proxy'], Bahan_Tanpa_Data=n['tidak_ada']))
    return pd.DataFrame(rows)

def harga_jual():
    g = baca('gofood_menu_clean_final.csv')
    g = g[g.tipe_menu_final.isin(['Menu Satuan','Lauk + Nasi']) & (g.status_harga == 'Normal')].copy()
    g['key'] = g.merchant_area.map(AREA).map(prov)
    nama = g['product'].str.lower().str.strip()
    rows = []
    for menu in resep:
        x = g[nama.str.contains(POLA.get(menu, r'\b'+menu.lower()+r'\b'), regex=True)]
        lokal = x.groupby('key').harga_aktual.agg(['median','size'])
        area = lokal['median'].median()           # median antar 3 provinsi sampel
        for p in daftar_prov.key:
            if p in lokal.index: rows.append((p, menu, lokal.loc[p,'median'], 'aktual_GoFood', lokal.loc[p,'size']))
            elif len(lokal):     rows.append((p, menu, area, 'proxy_3_provinsi', 0))
            else:                rows.append((p, menu, np.nan, 'tidak_ada', 0))
    return pd.DataFrame(rows, columns=['key','Menu','Harga_Jual','Sumber_Harga_Jual','Jumlah_Produk'])

# ---------- 2B. pengeluaran ----------
def pengeluaran():
    d = baca('pengeluaran_per_kapita_clean.csv')
    d['key'] = d.Provinsi.map(prov)
    d['Pengeluaran_Per_Kapita'] = d[f'Pengeluaran per Kapita {TAHUN_PENGELUARAN}']*SATUAN_PENGELUARAN
    d['Pengeluaran_Harian'] = d.Pengeluaran_Per_Kapita/365
    return d[['key','Pengeluaran_Per_Kapita','Pengeluaran_Harian']]

# ---------- 2C. stabilitas IHK ----------
def stabilitas():
    d = baca('ihk_restoran_clean.csv')
    bulan = 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split()
    kol = d.columns[1:]
    waktu = [pd.Timestamp(int(c.split()[2]), bulan.index(c.split()[1])+1, 1) for c in kol]
    s = d.set_index(d.Provinsi.map(prov))[kol]
    s.columns = waktu
    s = s.T.sort_index().asfreq('MS')
    yoy = (s/s.shift(12) - 1)*100
    semua = yoy.stack().dropna()
    bawah, atas = semua.quantile([.05, .95])   # batas dari distribusi aktual
    print(f'IHK YoY: {len(semua)} observasi, P5={bawah:.2f}%, P95={atas:.2f}%, periode skor={yoy.index[-1]:%Y-%m}')
    akhir = yoy.iloc[-1]
    return pd.DataFrame({'key':akhir.index, 'IHK_YoY':akhir.values,
                         'Price_Stability_Score':(100*(atas-akhir)/(atas-bawah)).clip(0, 100).values})

# ---------- 3. persaingan (per menu, nasional: data tidak punya kolom provinsi) ----------
def persaingan():
    d = baca('total_pemetaan_umkm_full.csv')
    d = d[d.Status == 'Kandidat cocok']                    # 'baru' & 'perlu validasi' terlalu umum
    n = d.assign(menu=d['Menu Trends'].replace({'Ketan mangga':'Mango Sticky Rice'})).groupby('menu')['Jumlah UMKM'].sum()
    n = n[n.index.isin(resep)]                             # menu tanpa data tetap NaN, bukan 0
    log = np.log(n)                                        # log karena distribusinya sangat miring
    skor = 100*(log.max() - log)/(log.max() - log.min())
    return pd.DataFrame({'Menu':n.index, 'UMKM_Count':n.values, 'Competition_Score':skor.values})

# ---------- gabung ----------
def main():
    df = hpp_dan_ketersediaan().merge(harga_jual(), on=['key','Menu'])
    for t, on in [(skor_gnn(), ['key','Menu']), (pengeluaran(), 'key'), (stabilitas(), 'key'), (persaingan(), 'Menu')]:
        df = df.merge(t, on=on, how='left', validate='many_to_one')
    df = df.merge(daftar_prov, on='key').rename(columns={'Kode Provinsi':'Kode_Provinsi','Nama Provinsi':'Nama_Provinsi'})
    df['Kategori'] = df.Menu.map(KAT).fillna('Makanan Berat')

    df['Gross_Profit'] = df.Harga_Jual - df.HPP
    df['Gross_Margin'] = df.Gross_Profit/df.Harga_Jual*100
    df['Profitability_Score'] = (df.Gross_Margin/40*100).clip(0, 100)
    df['Affordability_Ratio'] = df.Harga_Jual/df.Pengeluaran_Harian
    df['Affordability_Score'] = ((1 - df.Affordability_Ratio/0.5)*100).clip(0, 100)
    df['FFS'] = .5*df.Profitability_Score + .4*df.Affordability_Score + .1*df.Price_Stability_Score

    # RS = Ingredient Availability
    df['RS'] = df.Ingredient_Availability_Score

    ada_comp = df.Competition_Score.notna()
    a = sum(w*df[{'GNN':'GNN_Score','FFS':'FFS','Competition':'Competition_Score','RS':'RS'}[k]] for k, w in BOBOT_A.items())
    bb = {k: v/.85 for k, v in BOBOT_A.items() if k != 'Competition'}   # = 41.18 / 47.06 / 11.76
    b = bb['GNN']*df.GNN_Score + bb['FFS']*df.FFS + bb['RS']*df.RS
    df['Final_Score'] = np.where(ada_comp, a, b)          # NaN bila GNN/FFS/RS kosong
    df['Final_Score_Tanpa_Competition'] = b              # pembanding: semua menu pakai Skenario B
    df['Scoring_Scenario'] = np.where(df.Final_Score.isna(), 'TIDAK_DIHITUNG', np.where(ada_comp, 'A', 'B'))

    def status(r):
        if pd.isna(r.Final_Score):
            k = [n for n, c in [('GNN','GNN_Score'),('harga_jual','Harga_Jual')] if pd.isna(r[c])]
            return 'INCOMPLETE: tanpa ' + '+'.join(k)
        c = []
        if r.Sumber_Harga_Jual != 'aktual_GoFood': c.append('harga_jual_proxy')
        elif r.Jumlah_Produk < 5: c.append('sampel_harga_kecil')
        if r.Porsi_HPP_dari_Asumsi > .5: c.append('HPP_dominan_asumsi')
        if r.Menu in CEK_PORSI: c.append('cek_satuan_porsi')
        if r.Scoring_Scenario == 'A': c.append('competition_nasional')
        return 'PROVISIONAL: ' + '; '.join(c) if c else 'OK'
    df['Data_Status'] = df.apply(status, axis=1)
    df['Peringkat_Provinsi'] = df.groupby('Kode_Provinsi').Final_Score.rank(ascending=False, method='min').astype('Int64')

    utama = '''Kode_Provinsi Nama_Provinsi Menu Kategori GNN_Score HPP Harga_Jual Gross_Profit Gross_Margin Profitability_Score
    Pengeluaran_Per_Kapita Pengeluaran_Harian Affordability_Ratio Affordability_Score IHK_YoY Price_Stability_Score FFS
    UMKM_Count Competition_Score Ingredient_Availability_Score RS Final_Score Scoring_Scenario Data_Status'''.split()
    tambahan = ['Peringkat_Provinsi','Final_Score_Tanpa_Competition','Sumber_Harga_Jual','Jumlah_Produk','Porsi_HPP_dari_Asumsi','Bahan_Aktual','Bahan_Proxy','Bahan_Tanpa_Data']
    out = df[utama+tambahan].sort_values(['Kode_Provinsi','Final_Score'], ascending=[True, False])
    out.round(4).to_csv('scoring_menu_provinsi.csv', index=False, encoding='utf-8-sig')
    return out

if __name__ == '__main__':
    o = main()
    ok = o.dropna(subset=['Final_Score'])
    assert len(o) == 38*61 and ok.Final_Score.between(0, 100).all()
    print('baris', len(o), 'berskor', len(ok), 'provinsi', ok.Nama_Provinsi.nunique(), 'menu', ok.Menu.nunique())
    print(ok[['GNN_Score','Profitability_Score','Affordability_Score','Price_Stability_Score','FFS','RS','Final_Score','Porsi_HPP_dari_Asumsi']].describe().round(2).to_string())
    print('P=100:', (ok.Profitability_Score == 100).mean(), 'A=0:', (ok.Affordability_Score == 0).mean())
    print(ok.Sumber_Harga_Jual.value_counts(), o.Data_Status.str.split(':').str[0].value_counts())
    print(ok[ok.Nama_Provinsi == 'Jawa Timur'].head(10)[['Menu','GNN_Score','FFS','RS','Final_Score']].round(1).to_string(index=False))
    print('menu teratas per provinsi:', ok[ok.Peringkat_Provinsi == 1].Menu.value_counts().to_dict())
