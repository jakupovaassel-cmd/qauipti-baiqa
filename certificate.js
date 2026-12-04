async function awardCanvas(){
 const mascot=el('awardMascot');
 if(!mascot.complete||!mascot.naturalWidth)await mascot.decode();
 if(document.fonts)await document.fonts.load('750 72px Nunito',progress.name+' Қауіпсіздік шебері').catch(()=>{});
 const canvas=document.createElement('canvas');
 canvas.width=1440;canvas.height=1020;
 const ctx=canvas.getContext('2d');
 const blue='#0065ca', panel='#0958a9', sky='#62d1ff', ink='#10305b';
 ctx.fillStyle=blue;ctx.fillRect(0,0,1440,1020);

 function card(x,y,width,height,radius,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.roundRect(x,y,width,height,radius);ctx.fill();
 }
 function dot(x,y,radius){
  ctx.fillStyle=sky;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
 }
 function line(text,y,size,color,weight=500,max=1220){
  ctx.font=weight+' '+size+'px Nunito, system-ui, sans-serif';
  ctx.fillStyle=color;ctx.fillText(text,720,y,max);
 }

 card(45,45,1350,930,46,'#ffffff');
 card(70,70,1300,390,36,panel);
 dot(345,280,25);dot(1070,232,38);dot(1120,350,18);
 ctx.drawImage(mascot,355,161,730,189);
 ctx.textAlign='center';
 line('ҚАЗАҚТЕЛЕКОМ',134,42,'#ffffff',800);
 line('ҚАУІПТІ БАЙҚА  ·  ОЙЫН СЕРТИФИКАТЫ',414,34,'#e6f5ff',750);
 line('Қауіпсіздік шебері',569,84,ink,800);
 line(progress.name,682,72,blue,750);
 line('«Қауіпті байқа» ойынының бес деңгейін аяқтады',763,37,ink);
 card(565,795,310,65,29,'#d7f2ff');
 line(el('score').textContent,839,34,ink,750);
 line('Қауіпсіздік өзімізден басталады.',922,32,ink,700);
 return canvas;
}

async function certificatePDF(canvas){
 const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
 if(!image)throw new Error('JPEG unavailable');
 const bytes=new Uint8Array(await image.arrayBuffer());
 const encoder=new TextEncoder(), parts=[], offsets=[0];
 let length=0;
 function append(chunk){
  const data=typeof chunk==='string'?encoder.encode(chunk):chunk;
  parts.push(data);length+=data.length;
 }
 function object(id,...contents){
  offsets[id]=length;append(id+' 0 obj\n');
  contents.forEach(append);append('\nendobj\n');
 }
 append('%PDF-1.4\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 720 510] /Resources << /XObject << /Certificate 4 0 R >> >> /Contents 5 0 R >>');
 object(4,'<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n',bytes,'\nendstream');
 const drawing='q 720 0 0 510 0 0 cm /Certificate Do Q\n';
 object(5,'<< /Length '+drawing.length+' >>\nstream\n'+drawing+'endstream');
 const xref=length;
 append('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join(''));
 append('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
function downloadAward(blob,name){
 const url=URL.createObjectURL(blob), link=document.createElement('a');
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const pdfDownload=el('print'), pdfOpen=el('openPDF'), pdfStatus=el('pdfStatus');
let pdfRun=0, pdfUrl;
async function prepareAwardPDF(){
 if(el('certificate').hidden)return;
 const run=++pdfRun;
 pdfDownload.removeAttribute('href');
 pdfDownload.setAttribute('aria-disabled','true');
 pdfOpen.hidden=true;
 pdfStatus.textContent='PDF дайындалып жатыр…';
 try{
  const pdf=await certificatePDF(await awardCanvas());
  if(run!==pdfRun)return;
  const previous=pdfUrl;
  pdfUrl=URL.createObjectURL(pdf);
  pdfDownload.href=pdfOpen.href=pdfUrl;
  pdfDownload.removeAttribute('aria-disabled');
  pdfOpen.hidden=false;
  pdfStatus.textContent='';
  if(previous)setTimeout(()=>URL.revokeObjectURL(previous),60000);
 }catch{
  if(run===pdfRun)pdfStatus.textContent='PDF дайындалмады. Қайта жүктеп көр.';
 }
}
pdfDownload.addEventListener('click',event=>{
 if(pdfDownload.hasAttribute('href'))return;
 event.preventDefault();
 prepareAwardPDF();
});
el('name').addEventListener('input',prepareAwardPDF);
new MutationObserver(prepareAwardPDF).observe(el('certificate'),{attributes:true,attributeFilter:['hidden']});
prepareAwardPDF();

el('shareAward').onclick=async()=>{
 try{
  const canvas=await awardCanvas();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('PNG unavailable');
  const file=new File([blob],'Qauipsizdik-sheberi.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){
   try {await navigator.share({files:[file],text:el('awardCaption').textContent});return;}
   catch(error){if(error.name==='AbortError')return;}
  }
  downloadAward(file,file.name);
  el('awardStatus').textContent='Суретті жүктеп ал да, мәртебеңе қой.';
 }catch{el('awardStatus').textContent='Сурет жасалмады. Қайта көр.';}
};
