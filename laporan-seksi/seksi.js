/* Dipakai laporan-seksi/ (formulir) dan member/laporan-seksi/ (ADM). Memakai esc, one, tgl, PLENO, excel, unduh dari ../laporan/laporan.js. */
/* Kode seksi (kunci tabel laporan_seksi_akun) => nama yang ditampilkan. Seksi baru di kalender yang tidak ada di sini tetap muncul dengan nama aslinya. */
const NAMA_SEKSI={'EV - AKADEMIK':'Akademik (SEP)','EV - KEP/BLKEP':'KEP / BLKEP','EV - KELASI':'Kelasi','EV - OUTREACH':'Outreach','FKPE':'FKPE','EV - LITBANG':'Litbang Evangelisasi','EV - SEKRETARIS':'Sekretaris Evangelisasi',
'FKPM':'FKPM','FKPP':'FKPP','FKP3':'FKP3','SPBI':'SPBI','PEMB - LITBANG':'Litbang Pembinaan','PENGELOLAAN PD':'Pengelolaan / Pembinaan PD','KOMBAS':'Komunitas Basis','DOA SYAFAAT':'Doa Syafaat',
'SOSMAS':'Sosial Masyarakat','KITE YCCR':'KITE YCCR','FORTUNAS':'Fortunas','LAETITIA ADIYUSWO':'Laetitia Adiyuswo','DIGITAL MINISTRY':'Digital / Media Ministry','PPKKPS':'PPKKPS','SHEKINAH SUPPORT':'Shekinah Support',
'SEKRETARIAT BPK':'Sekretariat BPK','YCCR':'YCCR','YCCR - FKPM':'YCCR FKPM','YCCR - FKPP':'YCCR FKPP','YCCR - PEMB PD':'YCCR Pembinaan PD','YCCR - YCCR WORSHIP':'YCCR Worship','YCCR - DIGITAL MINISTRY':'YCCR Digital Ministry'};
const namaSeksi=k=>NAMA_SEKSI[k]||k,namaSemua=a=>a.map(namaSeksi).join(' & ');
/* "KOMBAS & DOA SYAFAAT" => dua kode; kedua seksi boleh melaporkan kegiatan bersama */
function pecah(k){const b=one(k.bidang).toUpperCase();return[...new Set(one(k.seksi).toUpperCase().split(/\s*&\s*/).map(s=>{s=s.replace(/\s+/g,' ').trim();
 if(s=='DOASYAFAAT')s='DOA SYAFAAT';if(s=='KITE-YCCR')s='KITE YCCR';
 if(s=='LITBANG')s=/EVANGELISASI/.test(b)?'EV - LITBANG':'PEMB - LITBANG';if(s=='SEKRETARIS'&&/EVANGELISASI/.test(b))s='EV - SEKRETARIS';
 if(b=='YCCR'&&!/^YCCR/.test(s))s='YCCR - '+s;return s}).filter(Boolean))].sort()}
/* MASA COBA (28 Des 2026): hanya admin situs. Ubah ke false bersama adm_seksi() di member/laporan-seksi.sql. */
const SEKSI_UJI=true,pengelola=m=>!!(m&&(m.admin||(!SEKSI_UJI&&m.laporan)));
const NAMA_BIDANG={EVANGELISASI:'Evangelisasi',PEMBINAAN:'Pembinaan',PENGEMBANGAN:'Pengembangan',PELAYANAN:'Pelayanan',DANA:'Dana',YCCR:'Kepemudaan / YCCR','SEKRETARIAT BPK':'Sekretariat BPK'};
/* "EVANGELISASI & PEMBINAAN" => dua kode bidang; kegiatan gabungan ikut di kedua bidang */
const pecahBidang=b=>[...new Set(one(b).toUpperCase().split(/\s*&\s*/).map(x=>x.trim()).filter(Boolean))].sort(),namaBidang=k=>NAMA_BIDANG[k]||k,semuaBidang=b=>pecahBidang(b).map(namaBidang).join(' & ')||'-';
const samakan=s=>one(s).toLowerCase().replace(/\s+/g,' ');
/* satu laporan cocok dengan satu kegiatan hanya kalau kunci DAN daftar seksinya sama */
const kunciLap=l=>l.kunci+'#'+[...l.seksi].sort().join('+');
async function kegiatan(akar){const r=await fetch(akar+'kalender/kegiatan.json',{cache:'no-cache'});if(!r.ok)throw new Error('Data kalender belum termuat. Periksa internet lalu coba lagi.');
 const a=(await r.json()).filter(k=>/^\d{4}-\d\d-\d\d$/.test(k.tgl||'')&&one(k.nama)).map(k=>{const seksi=pecah(k),kunci=[k.tgl,k.m??'',samakan(k.nama),samakan(k.seksi)].join('|').slice(0,400);return{tgl:k.tgl,jam:one(k.jam),m:k.m||0,nama:one(k.nama).slice(0,300),bidang:one(k.bidang),tempat:one([k.tempat,k.ruang].filter(one).join(', ')),seksi,kunci}}).filter(k=>k.seksi.length);
 const u=new Map();for(const k of a)u.set(kunciLap(k),k);return[...u.values()].sort((x,y)=>x.tgl.localeCompare(y.tgl)||x.m-y.m)}
const hariIni=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});
const jamKirim=t=>new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+' WIB';
const hariTgl=v=>{const[y,b,d]=v.split('-').map(Number);return new Date(y,b-1,d).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
const bulan=v=>{const[y,b]=v.split('-').map(Number);return new Date(y,b-1,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'})};
const angka=v=>{const s=String(v??'').replace(/\D/g,'').slice(0,12);return s?+s:0},ribu=n=>Number(n||0).toLocaleString('id-ID'),rp=n=>(n<0?'-':'')+'Rp'+ribu(Math.abs(n));
/* Isian. [kunci, judul, jenis, wajib, keterangan di formulir]: '' teks, '#' angka, '+' teks panjang, 'd' tanggal */
const KOL_YA=[['tgl','Tanggal pelaksanaan','d',1],['lokasi','Lokasi','',1,'(bisa diganti)'],['pembicara','Romo / pembicara / pengajar','',1],['hadir','Jumlah umat yang hadir','#',1],['tim','Jumlah team / panitia','#',1],['uraian','Jalannya kegiatan','+',1],['hasil','Hasil / buah kegiatan','+'],['kendala','Kendala','+'],['lanjut','Usulan / tindak lanjut','+']];
const KOL_TDK=[['sebab','Sebab tidak terlaksana','+',1],['ganti','Rencana pengganti','+',1,'(boleh diisi: belum ada rencana pengganti)']];
const kolom=st=>st=='tidak'?KOL_TDK:KOL_YA;
const baris=a=>(Array.isArray(a)?a:[]).slice(0,200).filter(r=>r&&typeof r=='object').map(r=>({k:one(typeof r.k=='object'?'':r.k),j:angka(typeof r.j=='object'?'':r.j)})).filter(r=>r.k||r.j);
const jumlah=a=>baris(a).reduce((t,r)=>t+r.j,0);
/* data dari server: rapikan bentuknya; tampilkan selalu lewat esc() */
const rapi=l=>{const i=l.isi||{},o={};for(const[k]of kolom(l.status))o[k]=one(typeof i[k]=='object'?'':i[k]);if(l.status!='tidak'){o.masuk=baris(i.masuk);o.keluar=baris(i.keluar)}return{...l,seksi:Array.isArray(l.seksi)?l.seksi.map(String):[],isi:o}};
/* kiriman terbaru per kegiatan */
function terbaru(A){const u=new Map();for(const l of[...A].sort((x,y)=>y.id-x.id)){const k=kunciLap(l);u.has(k)?u.get(k).lama++:u.set(k,{...l,lama:0})}return u}
async function ambilLaporan(sb){const o=[];for(let a=0;;a+=500){const{data,error}=await sb.from('laporan_seksi').select('id,dikirim,pelapor,kunci,seksi,bidang,tgl,nama,status,isi').order('id',{ascending:false}).range(a,a+499);if(error)throw error;o.push(...data);if(data.length<500)break}return o.map(rapi)}
const nilai=(j,v)=>j=='d'?tgl(v):j=='#'&&v?ribu(angka(v)):v;
const isiLap=l=>{const q=(t,a)=>a.length?`<dt>${t}</dt><dd>${a.map(r=>esc(r.k||'Tanpa keterangan')+': '+rp(r.j)).join('\n')}</dd>`:'';
 return`<div class="isi"><dl>${kolom(l.status).filter(c=>l.isi[c[0]]).map(c=>`<dt>${c[1]}</dt><dd>${esc(nilai(c[2],l.isi[c[0]]))}</dd>`).join('')}${l.status=='tidak'?'':q('Pemasukan',l.isi.masuk)+q('Pengeluaran',l.isi.keluar)+`<dt>Total pemasukan</dt><dd>${rp(jumlah(l.isi.masuk))}</dd><dt>Total pengeluaran</dt><dd>${rp(jumlah(l.isi.keluar))}</dd><dt>Selisih</dt><dd>${rp(jumlah(l.isi.masuk)-jumlah(l.isi.keluar))}</dd>`}</dl></div>`};
/* pilihan periode: 'b:2027-02' satu bulan, 'p:2027-02-27' 3 bulan sampai bulan pleno kecil (sama dengan laporan PD) */
const mundur=(p,n)=>{const[y,b]=p.split('-').map(Number),d=new Date(y,b-1-n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const dalam=(t,v)=>!v||(v[0]=='b'?t.startsWith(v.slice(2)):[0,1,2].some(n=>t.startsWith(mundur(v.slice(2),n))));
const opsiPeriode=K=>`<option value="">Semua bulan</option><optgroup label="Periode pleno kecil">${PLENO.map((p,i)=>`<option value="p:${p}">Pleno ke-${i+1}: ${bulan(mundur(p,2)).replace(/ \d+$/,'')} s.d. ${bulan(p)}</option>`).join('')}</optgroup><optgroup label="Per bulan">${[...new Set(K.map(k=>k.tgl.slice(0,7)))].sort().map(b=>`<option value="b:${b}">${bulan(b)}</option>`).join('')}</optgroup>`;
/* Excel: L = laporan, B = kegiatan yang belum dilaporkan, R = rekap per seksi, st = status yang dipilih (kosong = semua lembar) */
async function bukuSeksi(judul,L,B,R,st=''){const X=await excel(),wb=new X.Workbook(),th={style:'thin'},box={left:th,right:th,top:th,bottom:th};
 const lembar=(nama,K,q,jml)=>{const w=wb.addWorksheet(nama,{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.3,right:.3,top:.4,bottom:.5,header:.2,footer:.2}},headerFooter:{oddFooter:'&L'+nama+'&RHalaman &P dari &N'},views:[{state:'frozen',ySplit:3}]});K.forEach((k,i)=>w.getColumn(i+1).width=k[1]);
  w.getCell(1,1).value=judul;w.getCell(1,1).font={bold:true,size:15};
  const h=w.getRow(3);K.forEach((k,i)=>{const c=h.getCell(i+1);c.value=k[0];c.font={bold:true};c.border=box;c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9D9D9'}}});h.height=4+16*Math.max(...K.map(k=>{let n=1,p=0;for(const t of k[0].split(' ')){if(p&&p+1+t.length*1.35>k[1]-1){n++;p=0}p+=(p?1:0)+t.length*1.35}return n}));
  const tulis=(v,tebal)=>{const r=w.addRow(v);let n=1;K.forEach((k,i)=>{const c=r.getCell(i+1),z=c.value;c.border=box;c.font={bold:!!tebal};c.alignment={vertical:'top',wrapText:true,horizontal:typeof z=='number'?'right':'left'};if(k[2])c.numFmt='#,##0';if(z)n=Math.max(n,String(z).split('\n').reduce((a,p)=>a+Math.max(1,Math.ceil(p.length*1.1/k[1])),0))});r.height=Math.min(400,4+15*n)};
  q.forEach(v=>tulis(v));if(jml&&q.length)tulis(K.map((k,i)=>i?k[2]?q.reduce((a,v)=>a+(+v[i]||0),0):'':'JUMLAH'),1);w.pageSetup.printTitlesRow='3:3'};
 const ya=L.filter(l=>l.status!='tidak'),tdk=L.filter(l=>l.status=='tidak');
 if(!st)lembar('Rekap',[['BIDANG',26],['SEKSI',34],['KEGIATAN',12,1],['TERLAKSANA',15,1],['TIDAK TERLAKSANA',15,1],['BELUM DILAPORKAN',15,1],['PEMASUKAN (Rp)',18,1],['PENGELUARAN (Rp)',18,1],['SELISIH (Rp)',18,1]],R.map(r=>[r.bidang,r.nama,r.n,r.ya,r.tdk,r.blm,r.masuk,r.keluar,r.masuk-r.keluar]),1);
 /* laporan terlaksana dibagi dua lembar supaya terbaca di kertas A4: pelaksanaan & biaya, lalu uraiannya */
 const kap=(l,k)=>nilai(kolom(l.status).find(c=>c[0]==k)[2],l.isi[k]),tk=l=>tgl(l.tgl)+(l.isi.tgl&&l.isi.tgl!=l.tgl?`\n(dilaksanakan ${tgl(l.isi.tgl)})`:''),n0=v=>v?angka(v):'';
 if(!st||st=='terlaksana')lembar('Terlaksana',[['TANGGAL',18],['BIDANG',18],['SEKSI',20],['NAMA KEGIATAN',30],['LOKASI',20],['ROMO / PEMBICARA / PENGAJAR',20],['UMAT HADIR',10,1],['TEAM / PANITIA',11,1],['PEMASUKAN (Rp)',15,1],['PENGELUARAN (Rp)',16,1],['SELISIH (Rp)',14,1],['PELAPOR',18]],
  ya.map(l=>[tk(l),semuaBidang(l.bidang),namaSemua(l.seksi),l.nama,kap(l,'lokasi'),kap(l,'pembicara'),n0(l.isi.hadir),n0(l.isi.tim),jumlah(l.isi.masuk),jumlah(l.isi.keluar),jumlah(l.isi.masuk)-jumlah(l.isi.keluar),l.pelapor]),1);
 if(!st||st=='terlaksana')lembar('Uraian kegiatan',[['TANGGAL',18],['SEKSI',20],['NAMA KEGIATAN',30],['JALANNYA KEGIATAN',42],['HASIL / BUAH KEGIATAN',34],['KENDALA',30],['USULAN / TINDAK LANJUT',32]],
  ya.map(l=>[tk(l),namaSemua(l.seksi),l.nama,...['uraian','hasil','kendala','lanjut'].map(k=>kap(l,k))]));
 if(!st||st=='terlaksana')lembar('Rincian biaya',[['TANGGAL KALENDER',18],['BIDANG',22],['SEKSI',22],['NAMA KEGIATAN',38],['JENIS',14],['KETERANGAN',44],['PEMASUKAN (Rp)',18,1],['PENGELUARAN (Rp)',18,1]],ya.flatMap(l=>[['masuk','Pemasukan'],['keluar','Pengeluaran']].flatMap(([k,t])=>l.isi[k].map(r=>[tgl(l.tgl),semuaBidang(l.bidang),namaSemua(l.seksi),l.nama,t,r.k,k=='masuk'?r.j:'',k=='keluar'?r.j:'']))),1);
 if(!st||st=='tidak')lembar('Tidak terlaksana',[['TANGGAL KALENDER',18],['BIDANG',22],['SEKSI',24],['NAMA KEGIATAN',36],['SEBAB TIDAK TERLAKSANA',50],['RENCANA PENGGANTI',40],['PELAPOR',24]],tdk.map(l=>[tgl(l.tgl),semuaBidang(l.bidang),namaSemua(l.seksi),l.nama,l.isi.sebab,l.isi.ganti,l.pelapor]));
 if(!st||st=='blm')lembar('Belum dilaporkan',[['TANGGAL KALENDER',18],['JAM',14],['BIDANG',24],['SEKSI',28],['NAMA KEGIATAN',50],['TEMPAT',34]],B.map(k=>[tgl(k.tgl),k.jam,semuaBidang(k.bidang),namaSemua(k.seksi),k.nama,k.tempat]));
 return wb.xlsx.writeBuffer()}
/* rekap per bidang dan seksi; kegiatan bersama dihitung di baris gabungannya sendiri supaya biaya tidak terhitung dua kali */
function rekap(L,B){const u=new Map(),r=(a,b)=>{b=semuaBidang(b);const k=b+'|'+[...a].sort().join('+');if(!u.has(k))u.set(k,{bidang:b,nama:namaSemua(a),n:0,ya:0,tdk:0,blm:0,masuk:0,keluar:0});return u.get(k)};
 for(const l of L){const x=r(l.seksi,l.bidang);x.n++;if(l.status=='tidak')x.tdk++;else{x.ya++;x.masuk+=jumlah(l.isi.masuk);x.keluar+=jumlah(l.isi.keluar)}}
 for(const k of B){const x=r(k.seksi,k.bidang);x.n++;x.blm++}
 return[...u.values()].sort((a,b)=>a.bidang.localeCompare(b.bidang)||a.nama.localeCompare(b.nama))}
/* Pengurus tiap seksi menurut kalender/kelompok.json: kode seksi => [awal judul grup, pola jabatan] */
const URUS={'EV - AKADEMIK':['Bidang Evangelisasi',/Akademik/],'EV - KEP/BLKEP':['Bidang Evangelisasi',/KEP/],'EV - KELASI':['Bidang Evangelisasi',/Kelasi/],'EV - OUTREACH':['Bidang Evangelisasi',/Outreach/],'FKPE':['Bidang Evangelisasi',/FKPE/],'EV - LITBANG':['Bidang Evangelisasi',/Litbang/],'EV - SEKRETARIS':['Bidang Evangelisasi',/^Sekretaris/],
'FKPM':['Bidang Pembinaan',/FKPM/],'FKPP':['Bidang Pembinaan',/FKPP/],'FKP3':['Bidang Pembinaan',/FKP3/],'SPBI':['Bidang Pembinaan',/SPBI/],'PEMB - LITBANG':['Bidang Pembinaan',/Litbang/],
'PENGELOLAAN PD':['Bidang Pengembangan',/Pembinaan PD/],'KOMBAS':['Bidang Pengembangan',/Komunitas Basis/],'DOA SYAFAAT':['Bidang Pengembangan',/Syafaat/],
'SOSMAS':['Bidang Pelayanan',/Sosial/],'KITE YCCR':['Bidang Pelayanan',/Kite/i],'FORTUNAS':['Bidang Pelayanan',/Fortunas/],'LAETITIA ADIYUSWO':['Bidang Pelayanan',/Laetitia/],'DIGITAL MINISTRY':['Bidang Pelayanan',/Media Ministry/],'PPKKPS':['Bidang Pelayanan',/PPKKPS/],
'SEKRETARIAT BPK':['Pengurus Harian',/^Sekretaris/],
'YCCR':['Bidang Kepemudaan',/^(Wakil Koordinator|Sekretaris & Bendahara Kepemudaan)$/],'YCCR - FKPM':['Bidang Kepemudaan',/FKPM/],'YCCR - FKPP':['Bidang Kepemudaan',/FKPP/],'YCCR - PEMB PD':['Bidang Kepemudaan',/Seksi Pembinaan/],'YCCR - YCCR WORSHIP':['Bidang Kepemudaan',/Worship/]};
const suku=s=>new Set(samakan(s).replace(/[^\p{L}\p{N} ]+/gu,' ').split(' ').filter(Boolean));
/* nama akun sering lebih pendek dari nama di Struktur ("Purnomo" = John Purnomo Budihardjo): cocok kalau semua kata yang satu ada di yang lain */
const senama=(a,b)=>{let x=suku(a),y=suku(b);if(x.size>y.size)[x,y]=[y,x];return x.size>0&&[...x].every(k=>y.has(k))};
/* akun pengurus sebuah seksi, urut jabatan: [{akun, jab}]. kel = isi kelompok.json, M = daftar member */
function pengurus(kode,kel,M){const o=[],u=URUS[kode],B=M.filter(a=>(a.wajib_hadir||[]).some(x=>x=='SEKSI'||x=='HARIAN'));
 if(/^YCCR/.test(kode)){const y=M.find(a=>samakan(a.nama)=='yccr');if(y)o.push({akun:y,jab:'akun YCCR'})}
 if(u)for(const k of['HARIAN','SEKSI'])for(const g of kel?.kelompok?.[k]?.grup||[])if(g.j.startsWith(u[0]))for(const[jab,nama]of g.p)if(u[1].test(jab)){const a=B.find(a=>samakan(a.nama)==samakan(nama))||B.find(a=>senama(a.nama,nama));if(a&&!o.some(x=>x.akun==a))o.push({akun:a,jab})}
 return o}
const namaFile=s=>s.replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/ +/g,' ').trim()+'.xlsx';
