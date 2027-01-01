export const FORMATS={square:[1080,1080],portrait:[1080,1350],story:[1080,1920]};
export const THEMES={navy:{label:'Navy & Purple',background:'#070c35',accent:'#8b35f0',highlight:'#d5b9ff',ink:'#ffffff'},plum:{label:'Scholar Plum',background:'#352040',accent:'#bc5da5',highlight:'#f6c6e1',ink:'#ffffff'},forest:{label:'Campus Green',background:'#123d38',accent:'#3c806d',highlight:'#d9ef99',ink:'#ffffff'},cream:{label:'Light & Lavender',background:'#fff8eb',accent:'#ad85ef',highlight:'#3e237e',ink:'#090e39'}};
export const courseLink=course=>`https://myuniclips.com/course/${Number(course.subjectId)}/${Number(course.scholarId)}`;
export const defaultCaption=course=>`I've created a video course on ${course.title} for ${course.abbreviation||course.university} students! 🎓\n\n${course.firstLessonFree?'Watch the first lesson for free on UniClips.':'Explore the course on UniClips.'}`;
export function captionWithLink(caption,course){const link=courseLink(course);return `${caption.trim()}${caption.includes(link)?'':'\n\n'+link}`;}
export function wrapText(ctx,text,width){
 const paragraphs=String(text||'').replace(/\r/g,'').split('\n'),lines=[];
 for(const p of paragraphs){let line='';for(const word of p.split(/\s+/).filter(Boolean)){
  if(ctx.measureText(line?line+' '+word:word).width<=width){line=line?line+' '+word:word;continue;}
  if(line){lines.push(line);line='';}for(const char of word){if(ctx.measureText(line+char).width>width&&line){lines.push(line);line='';}line+=char;}
 }lines.push(line);}return lines;
}
export function fitText(ctx,text,width,height,{max=80,min=12,weight=700}={}){
 for(let size=max;size>=min;size--){ctx.font=`${weight} ${size}px Arial, sans-serif`;const lines=wrapText(ctx,text,width),lineHeight=size*1.16;if(lines.length*lineHeight<=height)return {lines,size,lineHeight};}
 throw new Error('This text is too long to fit. Please contact support to review the course metadata.');
}
function block(ctx,text,x,y,w,h,options={}){const fit=fitText(ctx,text,w,h,options);ctx.font=`${options.weight||700} ${fit.size}px Arial, sans-serif`;fit.lines.forEach((l,i)=>ctx.fillText(l,x,y+i*fit.lineHeight));return fit;}
export function drawCard(canvas,course,options={},photo=null,logo=null){
 const [w,h]=FORMATS[options.format]||FORMATS.square,t=THEMES[options.theme]||THEMES.navy;canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');c.textBaseline='top';c.fillStyle=t.background;c.fillRect(0,0,w,h);
 const glow=c.createRadialGradient(40,0,20,40,0,h*.85);glow.addColorStop(0,t.accent+'70');glow.addColorStop(1,t.background+'00');c.fillStyle=glow;c.fillRect(0,0,w,h);
 c.save();c.globalAlpha=.6;c.fillStyle=t.accent;c.beginPath();c.moveTo(0,h*.80);c.bezierCurveTo(w*.4,h*.66,w*.8,h*.68,w,h*.36);c.lineTo(w,h*.48);c.bezierCurveTo(w*.75,h*.8,w*.3,h*.75,0,h*.83);c.closePath();c.fill();c.restore();
 c.fillStyle=t.ink;
 if(course.abbreviation){block(c,course.abbreviation,60,54,960,96,{max:88,min:16});block(c,course.university,60,158,960,106,{max:34,min:12,weight:400});}
 else block(c,course.university,60,60,960,198,{max:56,min:16});
 const withPhoto=!!photo&&options.includePhoto!==false;
 const photoY=h*.50,photoH=h-200-photoY,titleY=withPhoto?290:Math.max(300,h*.29),titleH=withPhoto?photoY-35-titleY:h-460-titleY;
 c.fillStyle=t.ink;const title=block(c,course.title,60,titleY,960,titleH,{max:withPhoto?100:122,min:14});
 c.fillStyle=t.accent;c.beginPath();c.roundRect(60,titleY+title.lines.length*title.lineHeight+14,withPhoto?300:180,10,5);c.fill();
 if(withPhoto){
  const x=515,y=photoY,pw=505,ph=photoH; c.save();c.beginPath();c.roundRect(x,y,pw,ph,40);c.clip();
  const zoom=Math.max(1,Math.min(3,Number(options.zoom)||1)),scale=Math.max(pw/photo.width,ph/photo.height)*zoom;
  const dw=photo.width*scale,dh=photo.height*scale,px=Math.max(0,Math.min(1,Number(options.positionX??.5))),py=Math.max(0,Math.min(1,Number(options.positionY??.5)));
  c.drawImage(photo,x-(dw-pw)*px,y-(dh-ph)*py,dw,dh);c.restore();
 }
 const nameY=withPhoto?photoY+40:h-330,nameW=withPhoto?410:960;
 if(options.showName!==false&&options.name){c.fillStyle=t.ink;const name=block(c,options.name,60,nameY,nameW,110,{max:48,min:14});c.fillStyle=t.highlight;block(c,'UniClips Scholar',60,nameY+name.lines.length*name.lineHeight+12,nameW,42,{max:28,min:14,weight:400});}
 if(options.message){c.fillStyle=t.ink;block(c,options.message,60,withPhoto?photoY+225:h-420,nameW,withPhoto?Math.max(70,photoH-240):75,{max:29,min:12,weight:400});}
 c.fillStyle=t.ink;block(c,course.firstLessonFree?'Watch the first lesson free':'Discover your next course',60,h-144,770,58,{max:42,min:16});
 c.fillStyle=t.highlight;c.font='700 38px Arial, sans-serif';c.fillText('myuniclips.com',60,h-75);
 if(logo){c.fillStyle='#ffffff';c.beginPath();c.roundRect(906,h-150,114,114,16);c.fill();c.drawImage(logo,921,h-146,84,84);c.fillStyle='#111e3c';c.font='700 15px Arial, sans-serif';c.fillText('UNICLIPS',926,h-65);}
 return {width:w,height:h};
}
export function canvasBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Unable to generate the image. Please try again.')),'image/png'));}
export function saveBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function photoDimensions(bytes,type){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),ascii=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
 if(type==='image/png'&&bytes.length>=24&&bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10'&&ascii(12,16)==='IHDR')return [v.getUint32(16),v.getUint32(20)];
 if(type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216){let p=2;while(p+9<bytes.length){if(bytes[p++]!==255)break;while(bytes[p]===255)p++;const marker=bytes[p++];if(marker===217||marker===218)break;const size=v.getUint16(p);if(size<2||p+size>bytes.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return [v.getUint16(p+5),v.getUint16(p+3)];p+=size;}}
 if(type==='image/webp'&&bytes.length>=30&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'){
  const kind=ascii(12,16);
  if(kind==='VP8X')return [1+bytes[24]+(bytes[25]<<8)+(bytes[26]<<16),1+bytes[27]+(bytes[28]<<8)+(bytes[29]<<16)];
  if(kind==='VP8 '&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42)return [v.getUint16(26,true)&16383,v.getUint16(28,true)&16383];
  if(kind==='VP8L'&&bytes[20]===47)return [1+bytes[21]+((bytes[22]&63)<<8),1+(bytes[22]>>6)+(bytes[23]<<2)+((bytes[24]&15)<<10)];
 }
 throw new Error('Choose a valid JPEG, PNG or WebP photograph.');
}
export async function decodePhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024||file.size<12)throw new Error('Choose a JPEG, PNG or WebP photograph up to 8 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer()),[width,height]=photoDimensions(bytes,file.type);
 if(width<200||height<200||width*height>32_000_000)throw new Error('Choose a photograph at least 200 × 200 pixels and no more than 32 megapixels.');
 if(typeof createImageBitmap!=='function')throw new Error('This browser cannot prepare photographs. Try a current browser, or create a card without a photograph.');
 let bitmap;try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});}catch{throw new Error('This photograph could not be decoded. Choose another JPEG, PNG or WebP file.');}
 if(bitmap.width<200||bitmap.height<200||bitmap.width*bitmap.height>32_000_000){bitmap.close();throw new Error('Choose a photograph at least 200 × 200 pixels and no more than 32 megapixels.');}
 // Redraw into a bounded local bitmap; only pixels, never EXIF/GPS metadata, enter the exported card.
 const scale=Math.min(1,2200/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return canvas;
}
export async function shareCard(blob,text,title,nav=navigator){
 const file=new File([blob],'uniclips-course.png',{type:'image/png'});
 try{if(!nav.share||!nav.canShare?.({files:[file]}))return {fallback:true};await nav.share({files:[file],text,title});return {shared:true};}
 catch(e){if(e.name==='AbortError')return {cancelled:true};return {fallback:true};}
}
