// Internal row encoding remains compatible with existing stored workspace records.
// Unlike the server's strict validation, the editor retains incomplete rows while typing.
export function editableRows(text,width){
 if(!Number.isInteger(width)||width<1||width>20)throw Error("Invalid row structure");
 if(!text)return [];
 let rows=[],cells=[],field="",quoted=false,closed=false;
 function push(){cells.push(field);field="";closed=false;}
 function row(){push();if(cells.length!==width)throw Error("Saved line items do not match the expected columns.");rows.push(cells);cells=[];if(rows.length>100)throw Error("Maximum 100 rows.");}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(c==='"'&&!field&&!closed){quoted=true;continue}
  if(c===','){push();continue}
  if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row();continue}
  if(closed&&/\s/.test(c))continue;if(closed||c==='"')throw Error("Saved line item could not be read.");
  field+=c;
 }
 if(quoted)throw Error("Saved line item could not be read.");
 if(field||cells.length||closed)row();
 return rows;
}
export function encodeRows(rows){
 return rows.map(r=>r.map(v=>{const s=String(v);return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(",")).join("\n")
}
