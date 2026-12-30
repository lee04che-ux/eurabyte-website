import {validate,parseCSV,type Row,type Module,type Fields} from "./workspace";
import {lineSchemaFor} from "./workspace-ui";
export type Snapshot={name:string;title:string;color:string;logo:string;lines:string[][]};
export function snapshot(m:Module,r:Row,p:Fields,brand:string,rows:Row[]=[]):Snapshot{
 const {result,data}=validate(m,r.data,r.status,m.id==="chat"?rows:[],r.id);
 const lines:string[][]=[["Status",r.status],["Record",r.id]];
 if(data.discountMode===""&&data.discount)lines.push(["Discount method","Percentage"]);
 if(!data.taxMode&&data.tax)lines.push(["Tax treatment","Exclusive"]);
 if(p.contact)lines.push(["Contact",p.contact]);
 if(!data.sellerAddress&&p.sellerAddress)lines.push(["Address",p.sellerAddress]);
 for(const f of m.fields){
 const value=data[f.key];if(!value||f.kind==="logo")continue;
 const schema=lineSchemaFor(m.id,f.key);
 if(schema){lines.push([f.label,schema.columns.join(" · ")]);for(const row of parseCSV(value,schema.columns.length))lines.push(["",row.join(" · ")])}
 else lines.push([f.label,value])
 }
 for(const t of result.taxBreakdown??[])lines.push([t.label+" ("+t.rate+"%)",String(t.amount)]);
 for(const [key,value] of Object.entries(result.metrics))lines.push([key,String(value)]);
 return {name:data.seller||brand||m.name,title:m.name+" / "+String(data[m.summary]||r.id).slice(0,60),color:p.color||"#124d56",logo:data.logo||p.logo||"",lines}
}
export async function pdf(s:Snapshot,letter=false){
 const {PDFDocument}=await import("pdf-lib");
 const file=await PDFDocument.create(),canvas=document.createElement("canvas");
 const width=letter?612:595,height=letter?792:842;
 canvas.width=width*2;canvas.height=height*2;
 const ctx=canvas.getContext("2d")!;ctx.scale(2,2);
 const brand=/^#[0-9a-f]{6}$/i.test(s.color)?s.color:"#124d56";
 let logo:HTMLImageElement|null=null;
 if(/^data:image\/(png|jpeg);base64,/.test(s.logo)&&s.logo.length<=18000){logo=new Image();logo.src=s.logo;await logo.decode()}
 let y=0;
 function page(){
 ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);ctx.fillStyle=brand;ctx.fillRect(0,0,width,8);
 if(logo){const scale=Math.min(70/logo.width,44/logo.height);ctx.drawImage(logo,width-106,28,logo.width*scale,logo.height*scale)}
 ctx.fillStyle="#112a36";ctx.font="bold 21px sans-serif";ctx.fillText(s.name,34,47,width-165);
 ctx.font="14px sans-serif";ctx.fillText(s.title,34,74,width-165);y=106
 }
 async function finish(){
 ctx.font="10px sans-serif";ctx.fillStyle="#556575";ctx.fillText("Page "+(file.getPageCount()+1),width-82,height-20);
 const img=await file.embedJpg(canvas.toDataURL("image/jpeg",.93));file.addPage([width,height]).drawImage(img,{x:0,y:0,width,height})
 }
 function wrap(v:string,w:number){
 let lines:string[]=[],part="";
 for(const ch of String(v)){if(ch==="\n"||ctx.measureText(part+ch).width>w){lines.push(part);part=""}if(ch!=="\n")part+=ch}
 return [...lines,part]
 }
 page();
 for(const [label,value] of s.lines){
 ctx.font="12px sans-serif";
 const a=wrap(label,150),b=wrap(value,width-240);
 for(let i=0;i<Math.max(a.length,b.length);i++){
 if(y>height-46){await finish();page()}
 ctx.fillStyle="#445e67";ctx.font="12px sans-serif";ctx.fillText(a[i]||"",34,y);
 ctx.fillStyle="#122b35";ctx.font=label==="Total"?"bold 13px sans-serif":"12px sans-serif";ctx.fillText(b[i]||"",200,y);y+=17
 }
 ctx.fillStyle="#dfebed";ctx.fillRect(34,y-7,width-68,1);y+=10
 }
 await finish();return file.save()
}