/* Unduh Excel untuk tab Tabel: dipakai kalender/index.html (tanpa biaya) dan Versi Harian (dengan biaya).
   Berkas ini hanya menyusun lembar dari baris yang diberikan halaman; tidak memuat data apa pun.
   Pustaka ExcelJS (MIT) ada di kalender/lib/, dimuat saat tombol diklik. */
(function(){
  const LIB=new URL('lib/exceljs.min.js',document.currentScript.src).href;
  let p;
  const muat=()=>window.ExcelJS?Promise.resolve():p||(p=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB;s.onload=ok;s.onerror=()=>{p=null;s.remove();no(new Error('ExcelJS gagal dimuat'))};document.head.appendChild(s)}));
  /* o = {judul, sub, warna:'B3121F', kolom:[{t,w,j}], baris:[{v:[...],cek}], nama}
     j: 'tgl' (Date), 'no', 'uang' (angka, dijumlahkan di baris Total), 'tebal' */
  async function unduh(o){
    await muat();
    const wb=new ExcelJS.Workbook(),K=o.kolom,N=K.length,H=4,F=(size,bold,argb)=>({name:'Calibri',size,bold:!!bold,color:{argb:'FF'+(argb||'1D1012')}});
    const ws=wb.addWorksheet('Kegiatan',{views:[{state:'frozen',ySplit:H,showGridLines:false}],pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:H+':'+H,margins:{left:.4,right:.4,top:.5,bottom:.5,header:.2,footer:.2}},headerFooter:{oddFooter:'&LKalender Kegiatan BPK PKK KAJ&RHalaman &P dari &N'}});
    K.forEach((k,i)=>ws.getColumn(i+1).width=k.w);
    const isi=(b)=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+b}}),g={style:'thin',color:{argb:'FFDCDEE6'}},kotak={top:g,left:g,bottom:g,right:g};
    ws.mergeCells(1,1,1,N);ws.getCell(1,1).value=o.judul;ws.getCell(1,1).font=F(16,1);ws.getRow(1).height=24;
    ws.mergeCells(2,1,2,N);ws.getCell(2,1).value=o.sub;ws.getCell(2,1).font=F(10,0,'6B6066');ws.getCell(2,1).alignment={wrapText:true,vertical:'top'};
    const lebar=K.reduce((a,k)=>a+k.w,0);ws.getRow(2).height=14*Math.ceil(o.sub.length/lebar);
    K.forEach((k,i)=>{const c=ws.getCell(H,i+1);c.value=k.t;c.font=F(11,1,'FFFFFF');c.fill=isi(o.warna);c.border=kotak;c.alignment={vertical:'middle',horizontal:k.j==='uang'?'right':k.j==='no'?'center':'left'}});ws.getRow(H).height=21;
    o.baris.forEach((b,r)=>{const y=H+1+r;let br=1;
      K.forEach((k,i)=>{const c=ws.getCell(y,i+1),v=b.v[i];c.value=v===''||v==null?null:v;c.font=F(11,k.j==='tebal');c.border=kotak;
        c.alignment={vertical:'top',wrapText:k.j!=='uang'&&k.j!=='no',horizontal:k.j==='uang'?'right':k.j==='no'?'center':'left'};
        if(k.j==='tgl'&&v instanceof Date)c.numFmt='dd/mm/yyyy';if(k.j==='uang')c.numFmt='"Rp" #,##0';
        if(b.cek)c.fill=isi('FBDDDF');
        if(typeof v==='string')br=Math.max(br,v.split('\n').reduce((a,z)=>a+Math.max(1,Math.ceil(z.length*(k.j==='tebal'?1.15:1.05)/k.w)),0))});
      ws.getRow(y).height=15*br+2});
    const akhir=H+o.baris.length;ws.autoFilter={from:{row:H,column:1},to:{row:akhir,column:N}};
    const u=K.findIndex(k=>k.j==='uang');
    if(u>=0){const y=akhir+1,h=ws.getColumn(u+1).letter;for(let i=1;i<=N;i++){const c=ws.getCell(y,i);c.fill=isi('EEF1F7');c.border=kotak;c.font=F(11,1)}
      ws.getCell(y,1).value='Total biaya';if(u>1)ws.mergeCells(y,1,y,u);const c=ws.getCell(y,u+1);
      c.value={formula:`SUBTOTAL(109,${h}${H+1}:${h}${akhir})`,result:o.baris.reduce((a,b)=>a+(b.v[u]||0),0)};c.numFmt='"Rp" #,##0';c.alignment={horizontal:'right'};ws.getRow(y).height=18}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    a.download=o.nama.replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-')+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  }
  window.BPKExcel={unduh,tgl:s=>new Date(s+'T00:00:00Z')};
})();
