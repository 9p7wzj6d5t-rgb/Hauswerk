import * as BE from "./backend.js";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const today=()=>iso(new Date());
const D=s=>new Date(s+"T12:00:00");
const addDays=(s,n)=>{const x=D(s);x.setDate(x.getDate()+n);return iso(x)};
const daysUntil=s=>Math.round((D(s)-D(today()))/864e5);
const fmtD=s=>s?D(s).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric"}):"–";
const fmtDay=s=>D(s).toLocaleDateString("de-DE",{weekday:"short",day:"numeric",month:"short"});
const fmtT=ts=>new Date(ts).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
const eur=n=>((Math.round((Number(n)||0)*100)/100)||0).toLocaleString("de-DE",{style:"currency",currency:"EUR"});
const eur0=n=>(Math.round(Number(n)||0)||0).toLocaleString("de-DE",{style:"currency",currency:"EUR",maximumFractionDigits:0});
const num=(n,d=0)=>(Number(n)||0).toLocaleString("de-DE",{maximumFractionDigits:d,minimumFractionDigits:d});
const mondayOf=s=>{const x=D(s);const wd=(x.getDay()+6)%7;x.setDate(x.getDate()-wd);return iso(x)};
const weekNo=s=>{const d=D(s);d.setDate(d.getDate()+3-(d.getDay()+6)%7);const w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-3+(w1.getDay()+6)%7)/7)};

/* ---------------- demo data ---------------- */
function meterSeries(start,perMonth,season){
  const out=[];let v=start;const y=new Date().getFullYear();const nowM=new Date().getMonth();
  for(let yy=y-2;yy<=y;yy++)for(let m=0;m<12;m++){ if(yy===y&&m>nowM-1) break;
    const f=season?1+0.55*Math.cos((m)/12*2*Math.PI):1; v+=perMonth*f*(yy===y?0.93:1)*(0.9+((m*7+yy)%5)/25);
    out.push({d:iso(new Date(yy,m+1,0)),v:Math.round(v*10)/10,by:"Ablesung"}); }
  return out;
}
function extraUnits(){
  const y=new Date().getFullYear();const out=[],ten=[];
  const plan=[["4",[["EG links","Familie Albrecht"],["EG rechts","Herr Demir"],["OG links","Frau Krause"],["OG rechts",null]]],["6",[["EG","Herr und Frau Lange"],["OG","Frau Nowak"],["DG","Herr Brandt"]]]];
  let n=0;plan.forEach(([h,list])=>list.forEach(([nm,tn])=>{n++;const id="u"+h+n;const size=[64,58,72,55,80,76,48][n%7];
    const u={id,hnr:h,name:`Nr. ${h}, ${nm}`,size,rooms:size>70?3:2,floor:nm.startsWith("EG")?"Erdgeschoss":nm.startsWith("DG")?"Dachgeschoss":"Obergeschoss",tenant:null,lease:null,
      meters:[{id:"m"+id,type:"Strom",no:"1ESY11"+(70000000+n*1371),unit:"kWh",price:.34,readings:meterSeries(9000+n*1700,120+n*12,false)}],
      circuits:[{no:"F1",rating:"B16",label:"Küche"},{no:"F2",rating:"B16",label:"Wohnen"},{no:"F3",rating:"B16",label:"Bad"},{no:"Q1",rating:"40A 30mA",label:"FI Wohnung",fi:true}],
      devices:[{name:"Rauchmelder",info:"3 Stück"}],docs:[{t:"Hausordnung",d:`${y-1}-01-01`}]};
    if(tn){const t={id:"t"+id,name:tn,email:tn.split(" ").pop().toLowerCase()+"@example.de",unit:id,code:"HW-"+(1000+n*37),active:true};ten.push(t);u.tenant=t.id;u.lease={cold:480+size*2,nk:150+size,deposit:(480+size*2)*3,start:`${y-1-n%3}-0${1+n%8}-01`,notice:"3 Monate",type:"Standard",next:"",nextText:""};u.docs.unshift({t:"Mietvertrag",d:`${y-1-n%3}-0${1+n%8}-01`});}
    out.push(u);}));
  return {units:out,tenants:ten};
}
function demo(){const d=demo0();const x=extraUnits();d.units.push(...x.units);d.tenants.push(...x.tenants);
  const y=new Date().getFullYear();
  d.units.forEach(u=>{const t=d.tenants.find(z=>z.id===u.tenant);u.tenancies=t?[{tenant:t.id,name:t.name,from:u.lease?.start||`${y-1}-01-01`,to:""}]:[];
    u.docs.forEach(doc=>{doc.scope=/Mietvertrag|Übergabe|Nebenkosten/.test(doc.t)?"tenancy":"unit";});});
  const egl=d.units.find(u=>u.id==="egl");egl.tenancies.unshift({tenant:null,name:"Herr Vogel",from:`${y-9}-05-01`,to:`${y-4}-03-15`,lease:{cold:610,nk:190}});
  const ogl=d.units.find(u=>u.id==="ogl");ogl.tenancies=[{tenant:null,name:"Familie Roth",from:`${y-6}-10-01`,to:`${y}-08-31`,lease:{cold:640,nk:200,deposit:1920}}];
  ogl.docs=[{t:"Übergabeprotokoll Auszug Familie Roth",d:`${y}-08-31`,scope:"tenancy"},{t:"Hausordnung",d:`${y-6}-09-01`,scope:"unit"}];
  d.unitLog=[
    {id:uid(),unit:"egl",date:`${y-8}-11-12`,kind:"Reparatur",title:"Heizkörper Wohnzimmer ausgetauscht",text:"Alter Rippenheizkörper undicht, ersetzt durch Kermi Typ 22.",by:"Sanitär Krüger"},
    {id:uid(),unit:"egl",date:`${y-6}-03-02`,kind:"Prüfung",title:"Rauchmelder getestet",text:"4 Melder in Ordnung.",by:"Herr Vogel"},
    {id:uid(),unit:"egl",date:`${y-5}-07-20`,kind:"Modernisierung",title:"Bad: neue Armaturen und Duschwand",text:"Grohe Eurosmart, Duschwand Glas 90 cm.",by:"Sanitär Krüger"},
    {id:uid(),unit:"egl",date:`${y-4}-03-15`,kind:"Übergabe",title:"Auszug Herr Vogel",text:"Wohnung besenrein übergeben, Kaution nach Abrechnung zurückgezahlt. Wände in Wohnzimmer und Flur neu gestrichen.",by:"Vermieter"},
    {id:uid(),unit:"egl",date:`${y-4}-03-28`,kind:"Renovierung",title:"Bodenbelag Schlafzimmer erneuert",text:"Vinyl-Klickboden Eiche hell.",by:"Malerbetrieb"},
    {id:uid(),unit:"egl",date:`${y-4}-04-01`,kind:"Übergabe",title:"Einzug Familie Schmidt",text:"Übergabeprotokoll mit 24 Fotos, 3 Schlüssel übergeben.",by:"Vermieter"},
    {id:uid(),unit:"egl",date:`${y-2}-09-14`,kind:"Zähler",title:"Stromzähler getauscht",text:"Neuer Zähler 1ESY1161234567, Endstand alter Zähler 28.410 kWh.",by:"TEN Thüringer Energienetze"},
    {id:uid(),unit:"ogl",date:`${y-3}-05-10`,kind:"Reparatur",title:"Fenster Küche neu abgedichtet",text:"Dichtungen erneuert, Beschläge eingestellt.",by:"Fensterbau"},
    {id:uid(),unit:"ogl",date:`${y}-08-31`,kind:"Übergabe",title:"Auszug Familie Roth",text:"Wohnung übergeben. Kleine Bohrlöcher Wohnzimmer, Kaution einbehalten bis Nebenkostenabrechnung.",by:"Vermieter"},
    {id:uid(),unit:"ogl",date:`${y}-09-20`,kind:"Renovierung",title:"Wohnung komplett gestrichen",text:"Alle Räume weiß, Türzargen lackiert.",by:"Malerbetrieb"}];
  // Beispiel-Kontoauszug ab September: alle zahlen, Familie Schmidt zahlt November nur teilweise und Dezember nicht
  const tx=[];const nowM=new Date().getMonth()+1;for(let m=Math.min(9,nowM);m<=nowM;m++){const ms=`${y}-${String(m).padStart(2,"0")}`;
    d.units.forEach(u=>{const t=d.tenants.find(z=>z.id===u.tenant&&z.active);if(!t||!u.lease)return;let amt=(Number(u.lease.cold)||0)+(Number(u.lease.nk)||0);const dd=ms+"-02";if(dd>today())return;
      if(t.id==="t1"&&m===nowM)return;if(t.id==="t1"&&m===nowM-1)amt=500;tx.push({id:uid(),key:"demo|"+t.id+"|"+ms,d:dd,amt,name:t.name,iban:"",text:"Miete "+ms,hnr:u.hnr||"",type:"rent",tenant:t.id,tax:"inc_rent",src:"bank"});});}
  d.fin={tx,rules:{},cfg:{skr:"03",berater:"",mandant:"",afa:{}}};
  const jn=d.janitor?.name||"Hausmeister";d.staffMsgs=[{id:uid(),staff:"demo-j",by:"me",byName:"Verwaltung",text:"Kannst du morgen früh die Heizung im Keller von Nr. 4 ansehen? Familie Albrecht meldet kalte Heizkörper.",at:Date.now()-26*36e5,unread:false},{id:uid(),staff:"demo-j",by:"demo-j",byName:jn,text:"Mache ich, bin um 9 Uhr da und melde mich.",at:Date.now()-25*36e5,unread:true}];
  return d;}
function demo0(){
  const y=new Date().getFullYear();
  return {
    house:{name:"Im Gehaak 2 bis 6 (Beispiel-Wohnanlage)",street:"Im Gehaak",city:"99887 Georgenthal",built:1964},
    units:[
      {id:"egl",hnr:"2",name:"Nr. 2, EG links",size:72,rooms:3,floor:"Erdgeschoss",tenant:"t1",
       lease:{cold:690,nk:210,deposit:2070,start:`${y-4}-04-01`,notice:"3 Monate",type:"Staffelmiete",next:`${y+1}-04-01`,nextText:"Staffel: +25 € kalt"},
       meters:[{id:"m1",type:"Strom",no:"1ESY1161234567",unit:"kWh",price:.34,readings:meterSeries(30120,190,false)},{id:"mw1",type:"Wärme",no:"WMZ 24-01",unit:"kWh",price:.14,remote:true,readings:meterSeries(41000,520,true)},{id:"m2",type:"Wasser kalt",no:"WZ 22-0815",unit:"m³",price:4.4,readings:meterSeries(512,7.5,false)}],
       circuits:[{no:"F1",rating:"B16",label:"Küche Arbeitsplatte"},{no:"F2",rating:"B16",label:"Wohnzimmer + Flur"},{no:"F3",rating:"B16",label:"Bad + Waschmaschine"},{no:"F4",rating:"B10",label:"Licht alle Räume"},{no:"Q1",rating:"40A 30mA",label:"FI Wohnung",fi:true}],
       devices:[{name:"Einbauküche",info:"Nolte, 2019, Geräte Bosch"},{name:"Gastherme",info:"Vaillant ecoTEC, Wartung jährlich durch Vermieter"},{name:"Rauchmelder",info:"4 Stück, Ei Electronics, Batterie bis 2031"}],
       docs:[{t:"Mietvertrag",d:`${y-4}-03-12`},{t:"Übergabeprotokoll mit Fotos",d:`${y-4}-03-31`},{t:"Hausordnung",d:`${y-4}-03-12`},{t:`Nebenkostenabrechnung ${y-1}`,d:`${y}-05-20`}]},
      {id:"egr",hnr:"2",name:"Nr. 2, EG rechts",size:58,rooms:2,floor:"Erdgeschoss",tenant:"t2",
       lease:{cold:560,nk:180,deposit:1680,start:`${y-2}-09-01`,notice:"3 Monate",type:"Indexmiete",next:`${y+1}-01-01`,nextText:"Indexanpassung möglich"},
       meters:[{id:"m3",type:"Strom",no:"1ESY1167654321",unit:"kWh",price:.34,readings:meterSeries(14880,140,false)},{id:"mw2",type:"Wärme",no:"WMZ 24-02",unit:"kWh",price:.14,remote:true,readings:meterSeries(23000,380,true)},{id:"m4",type:"Wasser kalt",no:"WZ 22-0816",unit:"m³",price:4.4,readings:meterSeries(301,5.1,false)}],
       circuits:[{no:"F1",rating:"B16",label:"Küche"},{no:"F2",rating:"B16",label:"Wohnen + Schlafen"},{no:"F3",rating:"B16",label:"Bad"},{no:"Q1",rating:"40A 30mA",label:"FI Wohnung",fi:true}],
       devices:[{name:"Gastherme",info:"Vaillant ecoTEC"},{name:"Rauchmelder",info:"3 Stück"}],
       docs:[{t:"Mietvertrag",d:`${y-2}-08-10`},{t:"Übergabeprotokoll",d:`${y-2}-08-31`},{t:"Hausordnung",d:`${y-2}-08-10`}]},
      {id:"ogl",hnr:"2",name:"Nr. 2, OG links",size:72,rooms:3,floor:"Obergeschoss",tenant:null,
       lease:null,
       meters:[{id:"m5",type:"Strom",no:"1ESY1169998887",unit:"kWh",price:.34,readings:meterSeries(22010,30,false)}],
       circuits:[{no:"F1",rating:"B16",label:"Küche"},{no:"F2",rating:"B16",label:"Wohnzimmer"},{no:"F3",rating:"B16",label:"Bad"},{no:"Q1",rating:"40A 30mA",label:"FI Wohnung",fi:true}],
       devices:[{name:"Rauchmelder",info:"4 Stück"}],docs:[{t:"Übergabeprotokoll Auszug",d:`${y}-08-31`}]},
      {id:"ogr",hnr:"2",name:"Nr. 2, OG rechts",size:58,rooms:2,floor:"Obergeschoss",tenant:"t3",
       lease:{cold:575,nk:180,deposit:1725,start:`${y-1}-02-01`,notice:"3 Monate",type:"Standard",next:"",nextText:""},
       meters:[{id:"m6",type:"Strom",no:"1ESY1164445556",unit:"kWh",price:.34,readings:meterSeries(8800,120,false)},{id:"mw3",type:"Wärme",no:"WMZ 24-03",unit:"kWh",price:.14,remote:true,readings:meterSeries(30500,610,true)},{id:"m7",type:"Wasser kalt",no:"WZ 22-0818",unit:"m³",price:4.4,readings:meterSeries(122,4.2,false)}],
       circuits:[{no:"F1",rating:"B16",label:"Küche"},{no:"F2",rating:"B16",label:"Wohnen"},{no:"F3",rating:"B16",label:"Bad"},{no:"Q1",rating:"40A 30mA",label:"FI Wohnung",fi:true}],
       devices:[{name:"Einbauküche",info:"2023, Geräte Siemens"},{name:"Rauchmelder",info:"3 Stück"}],
       docs:[{t:"Mietvertrag",d:`${y-1}-01-08`},{t:"Übergabeprotokoll",d:`${y-1}-01-31`},{t:"Hausordnung",d:`${y-1}-01-08`}]}
    ],
    tenants:[
      {id:"t1",name:"Familie Schmidt",email:"schmidt@example.de",unit:"egl",code:"HW-4K7Q",active:true},
      {id:"t2",name:"Herr Yilmaz",email:"yilmaz@example.de",unit:"egr",code:"HW-9P2M",active:true},
      {id:"t3",name:"Frau Weber",email:"weber@example.de",unit:"ogr",code:"HW-3X8D",active:true}
    ],
    houseMeters:[{id:"hm1",type:"Gas (Heizung Haus)",no:"G4 7731209",unit:"m³",price:1.15,readings:meterSeries(41020,520,true)}],
    notices:[
      {id:uid(),title:"Wasser abgestellt",body:`Am ${fmtD(addDays(today(),6))} von 8 bis 12 Uhr wird das Wasser im ganzen Haus abgestellt (Austausch Hauptventil).`,date:addDays(today(),6),at:Date.now()-864e5},
      {id:uid(),title:"Schornsteinfeger",body:"Messung der Gasthermen in allen Wohnungen. Bitte Zugang ermöglichen.",date:addDays(today(),18),at:Date.now()-3*864e5}
    ],
    messages:[
      {id:uid(),unit:"egl",from:"tenant",text:"Hallo, die Haustür schließt seit gestern schwer. Können Sie sich das ansehen?",at:Date.now()-2*864e5},
      {id:uid(),unit:"egl",from:"landlord",text:"Danke für den Hinweis, ich schicke diese Woche jemanden vorbei.",at:Date.now()-2*864e5+3*36e5},
      {id:uid(),unit:"ogr",from:"tenant",text:"Ab wann kann ich die Nebenkostenabrechnung erwarten?",at:Date.now()-5*36e5,unread:true}
    ],
    damages:[
      {id:uid(),unit:"ogr",title:"Wasserhahn Bad tropft",desc:"Der Hahn am Waschbecken tropft auch zugedreht.",area:"Bad",urgency:"normal",status:"gemeldet",at:Date.now()-864e5,craft:"",log:[{s:"gemeldet",at:Date.now()-864e5}]},
      {id:uid(),unit:"ogr",title:"Kellerlicht flackert",desc:"Neonröhre im Kellerflur flackert und geht teilweise aus.",area:"Strom",urgency:"normal",status:"in Bearbeitung",at:Date.now()-2*864e5,craft:"janitor",log:[{s:"gemeldet",at:Date.now()-2*864e5},{s:"in Bearbeitung",at:Date.now()-864e5}]},
      {id:uid(),unit:"egl",title:"Haustür schließt schwer",desc:"Tür muss fest gedrückt werden, Schloss hakt.",area:"Hauseingang",urgency:"normal",status:"Handwerker beauftragt",at:Date.now()-3*864e5,craft:"c5",log:[{s:"gemeldet",at:Date.now()-3*864e5},{s:"in Bearbeitung",at:Date.now()-2*864e5},{s:"Handwerker beauftragt",at:Date.now()-864e5}]}
    ],
    cleaning:{areas:["Treppenhaus EG bis OG","Kellerflur und Hauseingang"],rhythm:1,winter:true,overrides:{},done:{},swaps:[]},
    waste:{bins:[
      {type:"Hausmüll",size:"2 × 240 l",loc:"Hof, links neben den Garagen",color:"#4b5563"},
      {type:"Biomüll",size:"1 × 120 l",loc:"Hof, links neben den Garagen",color:"#7c5a2b"},
      {type:"Papiertonne",size:"1 × 240 l",loc:"Hof, am Zaun",color:"#2563eb"},
      {type:"Gelbe Tonne",size:"2 × 240 l",loc:"Hof, neben der Papiertonne",color:"#eab308"}],
      dates:GEHAAK_DATES,source:GEHAAK_SRC,duty:true},
    crafts:[
      {id:"c1",trade:"Elektro",company:"Elektro Hoffmann GmbH",contact:"Herr Hoffmann",phone:"0123 45 67 80",emergency:"0171 234 56 78",note:"Kennt alle Unterverteilungen"},
      {id:"c2",trade:"Gas und Heizung",company:"Wärmetechnik Becker",contact:"Frau Becker",phone:"0123 45 11 22",emergency:"0160 999 11 22",note:"Wartungsvertrag Gasthermen, Kundennr. 4711"},
      {id:"c3",trade:"Wasser und Sanitär",company:"Sanitär Krüger",contact:"Herr Krüger",phone:"0123 45 33 44",emergency:"",note:""},
      {id:"c4",trade:"Schornsteinfeger",company:"Bezirksschornsteinfeger Lang",contact:"Herr Lang",phone:"0123 45 55 66",emergency:"",note:"Zuständig laut Feuerstättenbescheid"},
      {id:"c5",trade:"Schlüssel und Türen",company:"Schlüsseldienst Meyer",contact:"",phone:"0123 45 77 88",emergency:"0123 45 77 89",note:""}
    ],
    market:[{trade:"Dach",company:"Dachdeckerei Nord",area:"Beispielstadt + 20 km",rating:4.8,jobs:31}],
    home:{name:"Eigenheim Im Gehaak",city:"99887 Georgenthal",built:1998,size:142,
      tasks:[
        {id:uid(),title:"Dachrinne reinigen",cat:"Außen",months:6,last:addDays(today(),-200),craft:""},
        {id:uid(),title:"Heizung warten lassen",cat:"Heizung",months:12,last:addDays(today(),-340),craft:"c2"},
        {id:uid(),title:"Rauchmelder testen",cat:"Sicherheit",months:12,last:addDays(today(),-400),craft:""},
        {id:uid(),title:"FI-Schalter Prüftaste drücken",cat:"Elektrik",months:6,last:addDays(today(),-90),craft:""},
        {id:uid(),title:"Rückstauklappe Keller prüfen",cat:"Abwasser",months:6,last:addDays(today(),-150),craft:"c3"},
        {id:uid(),title:"Außenwasserhahn winterfest machen",cat:"Außen",months:12,last:addDays(today(),-330),craft:""},
        {id:uid(),title:"Schornsteinfeger Messung",cat:"Heizung",months:12,last:addDays(today(),-120),craft:"c4"}],
      circuits:[
        {area:"Keller",no:"Q1",rating:"40A 30mA",label:"FI Keller + Außen",fi:true},{area:"Keller",no:"F1",rating:"B16",label:"Waschmaschine",parent:"Q1"},{area:"Keller",no:"F2",rating:"B16",label:"Trockner",parent:"Q1"},{area:"Keller",no:"F3",rating:"B16",label:"Heizung + Pumpen",parent:""},{area:"Keller",no:"F4",rating:"B16",label:"Außensteckdosen Terrasse",parent:"Q1"},
        {area:"Erdgeschoss",no:"Q2",rating:"40A 30mA",label:"FI Erdgeschoss",fi:true},{area:"Erdgeschoss",no:"F5",rating:"B16",label:"Küche Arbeitsplatte",parent:"Q2"},{area:"Erdgeschoss",no:"F6",rating:"B3×16",label:"Herd",parent:""},{area:"Erdgeschoss",no:"F7",rating:"B16",label:"Wohnzimmer + Essen",parent:"Q2"},{area:"Erdgeschoss",no:"F8",rating:"B10",label:"Licht EG + Flur",parent:"Q2"},
        {area:"Obergeschoss",no:"Q3",rating:"40A 30mA",label:"FI Obergeschoss",fi:true},{area:"Obergeschoss",no:"F9",rating:"B16",label:"Bad OG",parent:"Q3"},{area:"Obergeschoss",no:"F10",rating:"B16",label:"Schlafzimmer + Kinderzimmer",parent:"Q3"},{area:"Obergeschoss",no:"F11",rating:"B10",label:"Licht OG",parent:"Q3"},
        {area:"Garage",no:"Q4",rating:"40A 30mA Typ B",label:"FI Wallbox",fi:true},{area:"Garage",no:"F12",rating:"C3×16",label:"Wallbox 11 kW",parent:"Q4"}],
      plans:[
        {id:uid(),title:"Grundriss Erdgeschoss",kind:"Grundriss",marks:[]},
        {id:uid(),title:"Grundriss Obergeschoss",kind:"Grundriss",marks:[]},
        {id:uid(),title:"Elektroplan Keller und EG",kind:"Elektroplan",marks:["Hauptverteiler Keller, Raum 0.03","Hausanschlusskasten Keller Nordwand"]},
        {id:uid(),title:"Abwasserplan Grundleitungen",kind:"Abwasserplan",marks:["Revisionsöffnung Keller, Waschküche","Rückstauklappe vor Kontrollschacht","Kontrollschacht Vorgarten, 1,40 m tief","Regenwasser getrennt in Zisterne"]},
        {id:uid(),title:"Wasserleitungen",kind:"Leitungsplan",marks:["Hauptabsperrung Wasser Keller, neben Zähler","Absperrung Außenwasserhahn Garage"]},
        {id:uid(),title:"Lageplan mit Hausanschlüssen",kind:"Lageplan",marks:["Gasleitung Einführung Westseite","Glasfaser Hausübergabepunkt Keller"]}],
      meters:[{id:"hm-s",type:"Strom",no:"1ESY1160001122",unit:"kWh",price:.34,readings:meterSeries(45100,330,false)},{id:"hm-g",type:"Gas",no:"G4 1122334",unit:"m³",price:1.15,readings:meterSeries(19900,140,true)},{id:"hm-w",type:"Wasser",no:"WZ 19-4455",unit:"m³",price:4.6,readings:meterSeries(1800,11,false)}],
      contracts:[
        {kind:"Wohngebäudeversicherung",provider:"Beispiel Versicherung AG",no:"WG-4711-22",premium:689,pay:"jährlich",due:addDays(today(),65),until:addDays(today(),430),notice:3},
        {kind:"Hausratversicherung",provider:"Muster Versicherung AG",no:"HR-0815",premium:14.9,pay:"monatlich",due:addDays(today(),3),until:addDays(today(),95),notice:3},
        {kind:"Stromvertrag",provider:"Stadtwerke Beispielstadt",no:"STR-55102",premium:95,pay:"monatlich",due:addDays(today(),3),until:addDays(today(),210),notice:1},
        {kind:"Wartungsvertrag Heizung",provider:"Wärmetechnik Becker",no:"WV-221",premium:189,pay:"jährlich",due:addDays(today(),120),until:"",notice:0}],
      waste:{bins:[{type:"Hausmüll",size:"120 l",loc:"Carport, rechts",color:"#4b5563"},{type:"Biomüll",size:"120 l",loc:"Carport, rechts",color:"#7c5a2b"},{type:"Papiertonne",size:"240 l",loc:"Garage, hinten links",color:"#2563eb"},{type:"Gelbe Tonne",size:"240 l",loc:"Garage, rechts",color:"#eab308"}],
        dates:GEHAAK_DATES,source:GEHAAK_SRC},
      invoices:[{id:"iv1",date:addDays(today(),-130),company:"Wärmetechnik Becker",what:"Heizungswartung",kind:"hw",labour:142,total:189,transfer:true},{id:"iv2",date:addDays(today(),-60),company:"Gartenbau Krause",what:"Heckenschnitt und Laub",kind:"dl",labour:310,total:345,transfer:true},{id:"iv3",date:addDays(today(),-20),company:"Dachdeckerei Möller",what:"Dachrinne repariert",kind:"hw",labour:260,total:410,transfer:false}]},
    emerg:{last:Date.parse("2026-11-28T15:30:00"),changes:[{at:Date.parse("2026-11-28T15:30:00"),text:"Störungsnummern Strom, Gas, Wasser für Im Gehaak, 99887 Georgenthal an den offiziellen Seiten geprüft"},{at:Date.now()-2*864e5,text:"Beispielbetrieb Sanitär Krüger: Notdienst jetzt auch am Wochenende"}],
      general:[{label:"Feuerwehr und Rettungsdienst",phone:"112"},{label:"Polizei",phone:"110"},{label:"Ärztlicher Bereitschaftsdienst",phone:"116 117"}],
      utilities:[
        {id:"u1",kind:"Strom",org:"TEN Thüringer Energienetze",phone:"0800 686-1166",src:"Stromnetz, 24 h · Quelle: thueringer-energienetze.com",tenant:true},
        {id:"u2",kind:"Gas",org:"Ohra Energie GmbH",phone:"03622 621-6",src:"24h-Notruf Gasnetz · Quelle: ohraenergie.de",tenant:true},
        {id:"u3",kind:"Wasser",org:"WAZV Apfelstädt-Ohra",phone:"03624 31703-33",src:"Bereitschaftsdienst · Quelle: wazv-ao.de",tenant:true},
        {id:"u4",kind:"Abwasser",org:"WAZV Apfelstädt-Ohra",phone:"03624 31703-33",src:"Bereitschaftsdienst · Quelle: wazv-ao.de",tenant:false}],
      verified:Date.parse("2026-11-28T15:30:00"),
      avail:{c1:{now:true,until:"22:00",upd:Date.now()-2*36e5},c2:{now:true,until:"rund um die Uhr",upd:Date.now()-30*6e4},c3:{now:false,until:"ab morgen 7:00",upd:Date.now()-5*36e5},c5:{now:true,until:"rund um die Uhr",upd:Date.now()-864e5}},
      tenantCraft:{c1:true,c2:true,c3:true,c5:true},
      market:[{trade:"Wasser und Sanitär",company:"Rohrnotdienst 24",phone:"0800 555 24 24",until:"rund um die Uhr",dist:"4 km"}],
      steps:[{t:"Wasserrohrbruch",d:"Hauptabsperrung Wasser im Keller neben dem Wasserzähler schließen, dann Sanitär-Notdienst rufen. Liegt der Schaden vor dem Wasserzähler oder in der Straße: Bereitschaftsdienst des Zweckverbands.",trade:"Wasser und Sanitär",util:"Wasser"},
             {t:"Gasgeruch",d:"Kein Licht schalten, Fenster öffnen, Haus verlassen, draußen die Gas-Störungsnummer oder 112 anrufen.",util:"Gas"},
             {t:"Stromausfall in einer Wohnung",d:"Sicherungen und FI-Schalter im Wohnungsverteiler prüfen. Ist das ganze Haus betroffen: Störung Strom anrufen.",util:"Strom"},
             {t:"Heizung ausgefallen",d:"Druck an der Therme prüfen (1 bis 2 bar), Störung quittieren. Sonst Heizungs-Notdienst.",trade:"Gas und Heizung"},
             {t:"Ausgesperrt",d:"Schlüsseldienst aus der Liste anrufen, keine Firmen aus Suchmaschinen-Werbung.",trade:"Schlüssel und Türen"}]},
    janitor:{name:"Herr Becker",company:"Hausmeisterservice Becker (Beispiel)",phone:"0170 000 00 00"},
    reports:[
      {id:uid(),at:Date.now()-3*864e5,kind:"Rundgang",title:"Monatlicher Rundgang",text:"Alles in Ordnung. Kellerfenster Nord gekippt vorgefunden und geschlossen.",min:35,material:"",photo:""},
      {id:uid(),at:Date.now()-8*864e5,kind:"Einsatz",title:"Leuchtmittel Hauseingang getauscht",text:"LED-Leuchtmittel E27 ersetzt, Bewegungsmelder neu eingestellt.",min:20,material:"1× LED E27 9 W",photo:""}],
    assign:seedAssign(),
    v:7,role:"owner",tenantView:"t1"
  };
}
const GEHAAK_DATES=[{"type": "Biomüll", "date": "2026-12-03"}, {"type": "Hausmüll", "date": "2026-12-04"}, {"type": "Gelbe Tonne", "date": "2026-12-04"}, {"type": "Papiertonne", "date": "2026-12-16"}, {"type": "Biomüll", "date": "2026-12-17"}, {"type": "Gelbe Tonne", "date": "2026-12-19"}, {"type": "Hausmüll", "date": "2026-12-30"}, {"type": "Biomüll", "date": "2026-12-31"}, {"type": "Papiertonne", "date": "2027-01-13"}, {"type": "Hausmüll", "date": "2027-01-14"}, {"type": "Biomüll", "date": "2027-01-14"}, {"type": "Gelbe Tonne", "date": "2027-01-15"}, {"type": "Biomüll", "date": "2027-01-28"}, {"type": "Hausmüll", "date": "2027-02-04"}, {"type": "Gelbe Tonne", "date": "2027-02-05"}, {"type": "Papiertonne", "date": "2027-02-10"}, {"type": "Biomüll", "date": "2027-02-11"}, {"type": "Hausmüll", "date": "2027-02-25"}, {"type": "Biomüll", "date": "2027-02-25"}, {"type": "Gelbe Tonne", "date": "2027-02-26"}, {"type": "Papiertonne", "date": "2027-03-10"}, {"type": "Biomüll", "date": "2027-03-11"}, {"type": "Hausmüll", "date": "2027-03-18"}, {"type": "Gelbe Tonne", "date": "2027-03-19"}, {"type": "Biomüll", "date": "2027-03-25"}, {"type": "Papiertonne", "date": "2027-04-07"}, {"type": "Hausmüll", "date": "2027-04-08"}, {"type": "Biomüll", "date": "2027-04-08"}, {"type": "Gelbe Tonne", "date": "2027-04-09"}, {"type": "Biomüll", "date": "2027-04-22"}, {"type": "Hausmüll", "date": "2027-04-29"}, {"type": "Gelbe Tonne", "date": "2027-04-30"}, {"type": "Biomüll", "date": "2027-05-05"}, {"type": "Papiertonne", "date": "2027-05-05"}, {"type": "Hausmüll", "date": "2027-05-20"}, {"type": "Biomüll", "date": "2027-05-20"}, {"type": "Gelbe Tonne", "date": "2027-05-21"}, {"type": "Papiertonne", "date": "2027-06-02"}, {"type": "Biomüll", "date": "2027-06-03"}, {"type": "Hausmüll", "date": "2027-06-10"}, {"type": "Gelbe Tonne", "date": "2027-06-11"}, {"type": "Biomüll", "date": "2027-06-17"}, {"type": "Papiertonne", "date": "2027-06-30"}, {"type": "Hausmüll", "date": "2027-07-01"}, {"type": "Biomüll", "date": "2027-07-01"}, {"type": "Gelbe Tonne", "date": "2027-07-02"}, {"type": "Biomüll", "date": "2027-07-15"}, {"type": "Hausmüll", "date": "2027-07-22"}, {"type": "Gelbe Tonne", "date": "2027-07-23"}, {"type": "Papiertonne", "date": "2027-07-28"}, {"type": "Biomüll", "date": "2027-07-29"}, {"type": "Hausmüll", "date": "2027-08-12"}, {"type": "Biomüll", "date": "2027-08-12"}, {"type": "Gelbe Tonne", "date": "2027-08-13"}, {"type": "Papiertonne", "date": "2027-08-25"}, {"type": "Biomüll", "date": "2027-08-26"}, {"type": "Hausmüll", "date": "2027-09-02"}, {"type": "Gelbe Tonne", "date": "2027-09-03"}, {"type": "Biomüll", "date": "2027-09-09"}, {"type": "Papiertonne", "date": "2027-09-22"}, {"type": "Hausmüll", "date": "2027-09-23"}, {"type": "Biomüll", "date": "2027-09-23"}, {"type": "Gelbe Tonne", "date": "2027-09-24"}, {"type": "Biomüll", "date": "2027-10-07"}, {"type": "Hausmüll", "date": "2027-10-14"}, {"type": "Gelbe Tonne", "date": "2027-10-15"}, {"type": "Papiertonne", "date": "2027-10-20"}, {"type": "Biomüll", "date": "2027-10-21"}, {"type": "Hausmüll", "date": "2027-11-04"}, {"type": "Biomüll", "date": "2027-11-04"}, {"type": "Gelbe Tonne", "date": "2027-11-05"}, {"type": "Papiertonne", "date": "2027-11-17"}, {"type": "Biomüll", "date": "2027-11-18"}, {"type": "Hausmüll", "date": "2027-11-25"}, {"type": "Gelbe Tonne", "date": "2027-11-26"}, {"type": "Biomüll", "date": "2027-12-02"}, {"type": "Papiertonne", "date": "2027-12-15"}, {"type": "Hausmüll", "date": "2027-12-16"}, {"type": "Biomüll", "date": "2027-12-16"}, {"type": "Gelbe Tonne", "date": "2027-12-17"}, {"type": "Biomüll", "date": "2027-12-30"}];
const GEHAAK_SRC={provider:"awido",city:"Georgenthal",street:"Im Gehaak",key:"",map:{"Hausmüll":"Hausmüll","Biomüll":"Biomüll","Gelbe Tonne":"Gelbe Tonne","Papiertonne":"Papiertonne","Problemmüll":"ignorieren"},last:Date.parse("2026-11-28T15:20:00"),live:true};
const TASK_TPL={
  "Rauchmelder testen":{repeat:12,proof:true,items:["Prüftaste an jedem Rauchmelder gedrückt, Signalton ertönt","Kein Melder abgedeckt oder verschmutzt","Keine Warnpieptöne (Batterie)"]},
  "Hausrundgang":{repeat:1,proof:false,items:["Keller trocken, kein Wasser am Boden","Keller- und Haustür schließen richtig","Treppenhausbeleuchtung funktioniert","Fluchtwege frei, nichts abgestellt","Mülltonnenplatz ordentlich"]},
  "Heizraum-Kontrolle":{repeat:1,proof:true,items:["Anlagendruck zwischen 1 und 2 bar","Keine Störungsanzeige an der Heizung","Keine Tropfen oder Pfützen an Leitungen"]},
  "Winterdienst":{repeat:0,proof:false,items:["Gehweg vor dem Haus geräumt","Gestreut (Splitt, kein Salz)","Zugang zu den Mülltonnen frei"]},
  "Sonstiges":{repeat:0,proof:false,items:[]}};
const REPEAT={0:"einmalig",1:"monatlich",3:"vierteljährlich",6:"halbjährlich",12:"jährlich"};
function seedAssign(){const y=new Date().getFullYear();return [
  {id:uid(),title:"Heizraum-Kontrolle",to:"janitor",unit:null,due:addDays(today(),2),repeat:1,proof:true,items:TASK_TPL["Heizraum-Kontrolle"].items,status:"offen",note:"Druck notieren, Foto vom Manometer.",at:Date.now()-864e5},
  {id:uid(),title:"Streugut auffüllen, Winterdienst vorbereiten",to:"janitor",unit:null,due:addDays(today(),5),repeat:0,proof:false,items:["Streugutkiste am Eingang voll","Schneeschieber vorhanden und intakt"],status:"offen",note:"",at:Date.now()-864e5},
  {id:uid(),title:"Rauchmelder testen",unit:"egl",due:addDays(today(),10),repeat:12,proof:true,items:TASK_TPL["Rauchmelder testen"].items,status:"offen",note:"Bitte alle 4 Melder testen. Wartung liegt laut Mietvertrag bei euch.",at:Date.now()-2*864e5},
  {id:uid(),title:"Rauchmelder testen",unit:"egr",due:addDays(today(),10),repeat:12,proof:true,items:TASK_TPL["Rauchmelder testen"].items,status:"offen",note:"",at:Date.now()-2*864e5},
  {id:uid(),title:"Rauchmelder testen",unit:"ogr",due:addDays(today(),10),repeat:12,proof:true,items:TASK_TPL["Rauchmelder testen"].items,status:"erledigt",note:"",at:Date.now()-2*864e5,
   result:{at:Date.now()-864e5,checks:{0:"ok",1:"ok",2:"ok"},text:"Alle 3 Melder piepen.",photo:""}},
  {id:uid(),title:"Hausrundgang",unit:"egl",due:addDays(today(),3),repeat:1,proof:false,items:TASK_TPL["Hausrundgang"].items,status:"offen",note:"Danke, dass ihr den Rundgang übernehmt (Mietminderung 20 €/Monat wie besprochen).",at:Date.now()-5*864e5}]}
const TRADES=["Elektro","Gas und Heizung","Wasser und Sanitär","Dach","Schornsteinfeger","Schlüssel und Türen","Maler","Garten","Sonstiges"];
const AREA_TRADE={"Bad":"Wasser und Sanitär","Küche":"Wasser und Sanitär","Heizung":"Gas und Heizung","Strom":"Elektro","Hauseingang":"Schlüssel und Türen","Fenster/Türen":"Schlüssel und Türen","Dach":"Dach","Sonstiges":"Sonstiges"};
const STATUSES=["gemeldet","in Bearbeitung","Handwerker beauftragt","erledigt"];

let S=null;
function save(){if(!S)return;try{S.ppDraft?localStorage.setItem(ppKey(),JSON.stringify(S.ppDraft)):localStorage.removeItem(ppKey());}catch(e){}if(S.session&&!S.session.onboarding)BE.save(S);}
function change(fn){fn();save();if(state.only&&state.only.page!=="v-tenants"){const id=state.only.id;const still=(S.assign||[]).some(a=>a.id===id&&a.status==="offen")||S.damages.some(d=>d.id===id&&(state.only.page==="v-dmg"||(d.craft==="janitor"&&d.status!=="erledigt")));if(!still)state.only=null;}render();}

const unitById=id=>S.units.find(u=>u.id===id);
const tenantById=id=>S.tenants.find(t=>t.id===id);
const tenantOf=u=>u&&u.tenant?tenantById(u.tenant):null;
const me=()=>tenantById(S.tenantView);
const myUnit=()=>{const t=me();return t?unitById(t.unit):null};
const isLL=()=>S.role==="landlord";

/* ---------------- cleaning rotation ---------------- */
function occupied(h){return S.units.filter(u=>u.tenant&&tenantById(u.tenant)?.active&&(!h||u.hnr===h))}
const hnum=h=>parseInt(h,10)||0;
function houses(){return [...new Set(S.units.map(u=>u.hnr||"2"))].sort((a,b)=>hnum(a)-hnum(b)||a.localeCompare(b))}
const short=u=>u?String(u.name).replace(/^Nr\. [^,]+, /,""):"";
const sortUnits=list=>[...list].sort((a,b)=>hnum(a.hnr)-hnum(b.hnr)||(tenantOf(a)?0:1)-(tenantOf(b)?0:1)||(tenantOf(a)?.name||"").localeCompare(tenantOf(b)?.name||"","de")||a.name.localeCompare(b.name,"de"));
function unitOptions(withAllPerHouse){return houses().map(h=>`<optgroup label="${esc(street())} ${esc(h)}">${withAllPerHouse?`<option value="__h:${esc(h)}">Alle Wohnungen in Nr. ${esc(h)}</option>`:""}${sortUnits(occupied(h)).map(u=>`<option value="${u.id}">${esc(tenantOf(u).name)} · ${esc(short(u))}</option>`).join("")}</optgroup>`).join("")}
function cleaningWeeks(n,h){h=h||houses()[0];
  const occ=occupied(h); if(!occ.length) return [];
  const base=mondayOf(today()); const out=[];
  for(let i=0;i<n;i++){const wk=addDays(base,i*7*S.cleaning.rhythm);const idx=Math.round(D(wk)/864e5/7);
    out.push({wk,kw:weekNo(wk),slots:S.cleaning.areas.map((a,ai)=>{const key=wk+"|"+ai+"|"+h;const u=S.cleaning.overrides[key]||occ[(idx+ai)%occ.length].id;return {key,area:a,unit:u,done:!!S.cleaning.done[key]}})});}
  return out;
}
/* ---------------- waste dates ---------------- */
function wasteDates(weeks,W){W=W||S.waste;
  if(W.dates&&W.source){const end=addDays(today(),weeks*7);return W.dates.filter(d=>d.date>=today()&&d.date<=end);}
  const base=mondayOf(today());const out=[];
  for(let w=0;w<weeks;w++){const mon=addDays(base,w*7);const idx=Math.round(D(mon)/864e5/7);
    (W.rules||[]).forEach(r=>{if((idx+r.off)%r.every===0){const d=addDays(mon,r.wd);if(daysUntil(d)>=0)out.push({type:r.type,date:d});}});}
  return out.sort((a,b)=>a.date.localeCompare(b.date));
}
const binColor=(t,W)=>((W||S.waste).bins.find(b=>b.type===t)||{}).color||"#888";

/* ---------------- meters ---------------- */
function monthly(m){ // consumption per month: {year:{month:value}}
  const r=[...m.readings].sort((a,b)=>a.d.localeCompare(b.d));const out={};
  for(let i=1;i<r.length;i++){const d=D(r[i].d);const y=d.getFullYear(),mo=d.getMonth();(out[y]=out[y]||{})[mo]=(out[y][mo]||0)+(r[i].v-r[i-1].v);}
  return out;
}
function yearTotal(m,y){const mm=monthly(m)[y]||{};return Object.values(mm).reduce((a,b)=>a+b,0)}
function chart(m){
  const mm=monthly(m);const y=new Date().getFullYear();const cur=mm[y]||{},prev=mm[y-1]||{};
  const vals=[...Object.values(cur),...Object.values(prev)];if(!vals.length) return '<p class="small muted">Noch zu wenig Ablesungen für eine Grafik.</p>';
  const raw=Math.max(...vals);const mag=Math.pow(10,Math.floor(Math.log10(raw/4)));const step=[1,2,2.5,5,10].map(k=>k*mag).find(k=>k*4>=raw);const max=step*4;const W=640,H=230,L=46,B=28,T=14,R=8;const bw=(W-L-R)/12;
  const Y=v=>T+(H-T-B)*(1-v/max);const ticks=[0,1,2,3,4].map(i=>step*i);
  const mon=["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
  let g=ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="var(--line)"/><text x="${L-6}" y="${(Y(t)+4).toFixed(1)}" text-anchor="end">${num(t)}</text>`).join("");
  for(let i=0;i<12;i++){const x=L+i*bw;const w=bw*0.36;
    if(prev[i]!=null) g+=`<rect x="${(x+bw*0.12).toFixed(1)}" y="${Y(prev[i]).toFixed(1)}" width="${w.toFixed(1)}" height="${(H-B-Y(prev[i])).toFixed(1)}" rx="3" fill="var(--rail)"><title>${mon[i]} ${y-1}: ${num(prev[i],1)} ${m.unit}</title></rect>`;
    if(cur[i]!=null) g+=`<rect x="${(x+bw*0.52).toFixed(1)}" y="${Y(cur[i]).toFixed(1)}" width="${w.toFixed(1)}" height="${(H-B-Y(cur[i])).toFixed(1)}" rx="3" fill="var(--accent)"><title>${mon[i]} ${y}: ${num(cur[i],1)} ${m.unit}</title></rect>`;
    g+=`<text x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle">${mon[i]}</text>`;}
  const tc=yearTotal(m,y),tp=yearTotal(m,y-1);const months=Object.keys(cur).length;
  const sameP=Object.keys(cur).reduce((s,k)=>s+(prev[k]||0),0);const diff=sameP?((tc-sameP)/sameP*100):0;
  return `<div class="legend"><span><i style="background:var(--rail)"></i>${y-1}</span><span><i style="background:var(--accent)"></i>${y}</span><span class="muted small">${m.unit} pro Monat</span></div>
  <div class="chartwrap"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Monatsverbrauch ${y} gegen ${y-1}">${g}</svg></div>
  <div class="kpis">
    <div class="kpi"><span class="l">${y} bisher</span><span class="v">${num(tc)}</span><span class="s">${m.unit} in ${months} Monaten</span></div>
    <div class="kpi"><span class="l">Vergleich Vorjahr</span><span class="v ${diff>3?"bad":diff<-3?"ok":""}">${diff>0?"+":""}${num(diff)} %</span><span class="s">gleicher Zeitraum</span></div>
    <div class="kpi"><span class="l">${y-1} gesamt</span><span class="v">${num(tp)}</span><span class="s">${m.price?eur(tp*m.price):""}</span></div>
  </div>`;
}

/* ---------------- capabilities ---------------- */
let sampleP=null;const getSample=()=>sampleP||(sampleP=Promise.resolve(window.claude?.use?.("sample")).catch(()=>null));
// Eigenes Logo: klein als PNG, ohne "data:"-Präfix gespeichert, damit es direkt in Briefe eingebettet werden kann.
function logoSrc(){const l=S.house&&S.house.logo||"";return typeof l==="string"&&/^img64:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(l)?"data:"+l.slice(6):"";}
function brand(html){const s=logoSrc();if(!s||S.role!=="landlord"&&S.role!=="manager"||typeof html!=="string")return html;const img=`<img src="${s}" alt="" style="max-height:56px;max-width:220px;display:block;margin:0 0 10px auto">`;
  if(html.includes('<div class="pg">'))return html.split('<div class="pg">').join('<div class="pg">'+img);return html.replace(/<body([^>]*)>/i,(m)=>m+img);}
function b64html(html){return btoa(unescape(encodeURIComponent(brand(html))));}
async function logoFrom(file){try{const bmp=await createImageBitmap(file);const s=Math.min(1,320/bmp.width,120/bmp.height);const c=document.createElement("canvas");c.width=Math.max(1,Math.round(bmp.width*s));c.height=Math.max(1,Math.round(bmp.height*s));c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);const d=c.toDataURL("image/png");return d.length<200000?"img64:"+d.slice(5):"";}catch(e){return ""}}
async function shrink(file,max=1800){try{const bmp=await createImageBitmap(file);const s=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=document.createElement("canvas");c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),"image/jpeg",.8));}catch(e){return file}}

/* ---------------- navigation ---------------- */
const ICONS={
  weg:'<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M9 10V4h6v6M8 15h8"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  bank:'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  euro:'<path d="M17 5.5A7 7 0 1 0 17 18.5"/><path d="M4 10h9M4 14h9"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  units:'<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 7h3M13 7h3M8 11h3M13 11h3M8 15h3M13 15h3"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',
  damage:'<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  clean:'<path d="M14 3l-4 8M6 13h12l-1.5 8h-9z"/>',
  waste:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  meter:'<path d="M3.5 16a8.5 8.5 0 1 1 17 0"/><path d="M12 16l4.5-5"/>',
  craft:'<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  flat:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M10 21v-6h4v6"/>',
  house:'<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 8l9-5 9 5M8 21v-5h8v5"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  check:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>',
  sos:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const NAV={
  eigner:[["e-start","Übersicht","home"],["e-docs","Unterlagen","units"],["e-res","Beschlüsse","check"],["e-dmg","Melden","damage"]],
  landlord:[["v-start","Übersicht","home"],["v-units","Wohnungen","units"],["v-tenants","Personen","people"],["v-msg","Nachrichten","chat"],["v-dmg","Schäden","damage"],["v-tasks","Aufgaben","check"],["v-clean","Reinigung","clean"],["v-waste","Müll","waste"],["v-sos","Notdienste","sos"],["v-meter","Zähler","meter"],["v-nk","Nebenkosten","euro"],["v-fin","Finanzen","bank"],["v-weg","WEG","weg"],["v-solar","Solar","sun"],["v-craft","Handwerker","craft"],["v-set","Einstellungen","gear"]],
  owner:[["o-start","Übersicht","home"],["o-strom","Stromkreise","bolt"],["o-plans","Pläne","map"],["o-tasks","Wartung","bell"],["o-meter","Zähler","meter"],["o-solar","Solar","sun"],["o-docs","Verträge","shield"],["o-waste","Müll","waste"],["o-sos","Notdienste","sos"],["o-craft","Handwerker","craft"],["o-set","Einstellungen","gear"]],
  janitor:[["h-start","Übersicht","home"],["h-tasks","Offene Aufgaben","check"],["h-msg","Nachrichten","chat"],["h-report","Berichte","units"],["h-house","Hausinfos","house"],["h-set","Einstellungen","gear"]],
  tenant:[["t-start","Start","home"],["t-tasks","Aufgaben","check"],["t-flat","Meine Wohnung","flat"],["t-dmg","Meldungen","damage"],["t-meter","Zähler","meter"],["t-msg","Nachrichten","chat"],["t-house","Haus","house"],["t-set","Einstellungen","gear"]]};
const state={unit:null,unitTab:"mieter",chat:null,meterUnit:null,meterId:null,mscan:null};
const HIDDEN={landlord:["v-pp","v-ppview"],tenant:["t-ppview"],owner:[],janitor:[],eigner:[]};
// Module: was gebucht ist, wird angezeigt. Ohne Liste (private Vermieter, Eigenheim, Demo) ist alles frei.
const MODULES={uebergabe:"Übergabeprotokoll",hausmeister:"Hausmeister",hausalltag:"Hausalltag (Reinigung, Müll, Notdienste)",zaehler:"Zähler",nebenkosten:"Nebenkostenabrechnung",finanzen:"Finanzen und Steuer",solar:"Solar",weg:"WEG-Verwaltung"};
const MOD_OF_ROUTE={"v-pp":"uebergabe","v-ppview":"uebergabe","v-clean":"hausalltag","v-waste":"hausalltag","v-sos":"hausalltag","v-meter":"zaehler","t-meter":"zaehler","v-nk":"nebenkosten","v-fin":"finanzen","v-solar":"solar","o-solar":"solar","v-weg":"weg"};
const hasMod=k=>!k||!S||!Array.isArray(S.modules)||S.modules.includes(k);
const navFor=role=>(NAV[role]||[]).filter(n=>hasMod(MOD_OF_ROUTE[n[0]])&&(n[0]!=="v-weg"||S?.weg?.on));
function route(){const h=location.hash.slice(1);const list=[...navFor(S.role).map(n=>n[0]),...(HIDDEN[S.role]||[]).filter(r=>hasMod(MOD_OF_ROUTE[r]))];if(h==="mehr")return "mehr";return list.includes(h)?h:list[0]}
function roleOptions(){return `<option value="owner" ${S.role==="owner"?"selected":""}>Eigenheim</option><option value="landlord" ${S.role==="landlord"?"selected":""}>Vermieter / Hausverwaltung</option><option value="janitor" ${S.role==="janitor"?"selected":""}>Hausmeister</option>`+S.tenants.filter(t=>t.active).map(t=>`<option value="${t.id}" ${S.role==="tenant"&&S.tenantView===t.id?"selected":""}>Mieter: ${esc(t.name)} (${esc(unitById(t.unit)?.name)})</option>`).join("")}

/* ---------------- views ---------------- */
const V={};
V["v-start"]=()=>{
  const occ=occupied().length;const open=S.damages.filter(d=>d.status!=="erledigt");const unread=S.messages.filter(m=>m.unread&&m.from==="tenant").length;
  const wd=wasteDates(2)[0];const cws=houses().map(h=>({h,w:cleaningWeeks(1,h)[0]})).filter(x=>x.w);
  return `<div><div class="eyebrow">${esc([S.house.name,S.house.city].filter(Boolean).join(", "))}</div><h2>Übersicht</h2></div>${startBox()}${rentHints()}
  <div class="kpis">
    <a class="kpi kbtn" href="#v-units"><span class="l">Wohnungen</span><span class="v">${occ}/${S.units.length}</span><span class="s">vermietet</span></a>
    <button type="button" class="kpi kbtn" data-sheet="ll-dmg"><span class="l">Offene Schäden</span><span class="v ${open.length?"warn":"ok"}">${open.length}</span><span class="s">${open.filter(d=>d.urgency==="dringend").length} dringend <span class="go">›</span></span></button>
    <button type="button" class="kpi kbtn" data-sheet="ll-msg"><span class="l">Neue Nachrichten</span><span class="v ${unread?"warn":""}">${unread}</span><span class="s">von Mietern <span class="go">›</span></span></button>
    <div class="kpi"><span class="l">Mieteinnahmen</span><span class="v">${eur0(S.units.reduce((s,u)=>s+(u.tenant&&u.lease?u.lease.cold:0),0))}</span><span class="s">kalt pro Monat</span></div>
  </div>
  <div class="cols">
    <section class="box"><div class="row spread"><h3>Offene Schäden</h3><a class="btn" href="#v-dmg">Alle</a></div><div class="list">${open.map(d=>`<div class="item clickable" data-open="v-dmg|${d.id}" tabindex="0" role="button"><span class="dot ${d.urgency==="dringend"?"p-bad":"p-warn"}"></span><div><div class="t">${esc(d.title)}</div><div class="d">${esc(unitById(d.unit)?.name)} · ${esc(fmtT(d.at))}</div></div><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span></div>`).join("")||'<p class="muted small">Keine offenen Schäden.</p>'}</div></section>
    <section class="box"><div class="row spread"><h3>Aufgaben an Mieter</h3><a class="btn" href="#v-tasks">Alle</a></div><div class="list">${(S.assign||[]).filter(a=>a.status==="offen").sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4).map(a=>`<div class="item clickable" data-open="v-tasks|${a.id}" tabindex="0" role="button"><span class="dot ${dueCls(a)}"></span><div><div class="t">${esc(a.title)}</div><div class="d">${esc(unitById(a.unit)?.name)}</div></div><span class="pill ${dueCls(a)}">${esc(dueTxt(a))}</span></div>`).join("")||'<p class="muted small">Keine offenen Aufgaben.</p>'}</div></section>
    <section class="box"><h3>Diese Woche</h3><div class="list">
      ${cws.flatMap(({h,w})=>w.slots.map(s=>({h,s}))).map(({h,s})=>`<div class="item"><span class="dot ${s.done?"p-ok":"p-warn"}"></span><div><div class="t">Nr. ${esc(h)}: ${esc(s.area)}</div><div class="d">${esc(tenantOf(unitById(s.unit))?.name)}, ${esc(short(unitById(s.unit)))}</div></div><span class="pill ${s.done?"p-ok":"p-mute"}">${s.done?"erledigt":"offen"}</span></div>`).join("")}
      ${wd?`<div class="item"><span class="dot" style="color:${wd&&binColor(wd.type)}"></span><div><div class="t">Müllabfuhr: ${esc(wd.type)}</div><div class="d">${esc(fmtDay(wd.date))}</div></div><span class="pill p-mute">${daysUntil(wd.date)===0?"heute":daysUntil(wd.date)===1?"morgen":"in "+daysUntil(wd.date)+" T."}</span></div>`:""}
    </div></section>
    <section class="box"><div class="row spread"><h3>Aushänge</h3><a class="btn" href="#v-msg">Neuer Aushang</a></div><div class="list">${S.notices.map(n=>`<div class="item"><span class="dot p-ok"></span><div><div class="t">${esc(n.title)}</div><div class="d">${esc(n.body)}</div></div><span></span></div>`).join("")||'<p class="muted small">Keine Aushänge.</p>'}</div></section>
  </div>`;
};
V["v-units"]=()=>{
  if(state.unit) return unitDetail(unitById(state.unit));
  const hs=houses();const H=state.uh&&hs.includes(state.uh)?state.uh:"";const q=(state.uq||"").toLowerCase();
  const shown=sortUnits(S.units.filter(u=>!H||u.hnr===H));
  return `<div><div class="eyebrow">${esc([S.house.name,S.house.city].filter(Boolean).join(", "))}</div><h2>Wohnungen</h2></div>
  <div class="row"><button type="button" class="primary" id="unitnewbtn">+ Wohnung anlegen</button><button type="button" id="impbtn">Aus Excel oder anderem Programm übernehmen</button><button type="button" id="exportcsv">Exportieren</button></div>${state.impopen?impBox():""}${state.unitnew?`<section class="box"><form class="add" id="f-unitnew" style="border:0;padding:0"><label style="flex:0 1 120px">Hausnummer<input name="hnr" required value="${esc(houses()[0]||"")}"></label><label style="flex:2 1 200px">Lage<input name="label" required placeholder="z. B. 2. OG links"></label><label style="flex:1 1 160px">Etage<select name="floor"><option>Erdgeschoss</option><option>1. Obergeschoss</option><option>2. Obergeschoss</option><option>3. Obergeschoss</option><option>Dachgeschoss</option><option>Untergeschoss</option></select></label><label style="flex:0 1 110px">m²<input name="size" type="number" min="0" step="0.1"></label><label style="flex:0 1 110px">Zimmer<input name="rooms" type="number" min="0" step="0.5"></label><button class="primary" type="submit">Anlegen</button></form></section>`:""}
  ${S.units.length?"":`<section class="box"><p style="margin:0">Noch keine Wohnungen. Leg die erste an oder übernimm deine Liste aus Excel oder deinem bisherigen Programm.</p></section>`}
  <section class="box filterbox" ${S.units.length?"":"hidden"}><div class="fstep"><span class="fnum">1</span><span class="flabel">Hausnummer</span></div>
    <div class="seg tabs hnrs"><button type="button" data-uh="" aria-pressed="${!H}">Alle <small>${S.units.length}</small></button>${hs.map(h=>`<button type="button" data-uh="${esc(h)}" aria-pressed="${h===H}">${esc(h)} <small>${S.units.filter(u=>u.hnr===h).length}</small></button>`).join("")}</div>
    <div class="fstep"><span class="fnum">2</span><label class="flabel" for="uq">Name</label></div>
    <input id="uq" type="search" placeholder="Mieter oder Wohnung suchen, z. B. Krause" value="${esc(state.uq||"")}" autocomplete="off">
    <span class="small muted" id="ucount" role="status"></span></section>
  ${(H?[H]:hs).map(h=>{const list=shown.filter(u=>u.hnr===h);return `<section class="hgroup" data-hgroup="${esc(h)}"><div class="hhead"><div class="hstreet">${esc(street())} <b>${esc(h)}</b></div><div class="hmeta"><span><b>${list.filter(u=>u.tenant).length}</b> von ${list.length} vermietet</span></div></div>
  <div class="cards">${list.map(u=>{const t=tenantOf(u);return `<button type="button" class="ucard" data-unit="${u.id}" data-q="${esc(((t?t.name:"")+" "+u.name+" "+u.floor).toLowerCase())}">
    <span class="row spread" style="width:100%"><span class="uname">${t?esc(t.name):"Frei"}</span><span class="pill ${t?"p-ok":"p-warn"}">${t?"vermietet":"leer"}</span></span>
    <span class="utenant" style="margin-top:0">Nr. ${esc(u.hnr)} · ${esc(short(u))}</span>
    <span class="small muted">${esc(u.floor)} · ${u.size} m² · ${u.rooms} Zimmer</span>
    <span class="small muted">${u.lease&&t?eur(u.lease.cold)+" kalt + "+eur(u.lease.nk)+" NK":"Mieter einladen"}</span></button>`}).join("")}</div></section>`}).join("")}
  <section class="box"><h3>Gemeinschaftszähler</h3>${S.houseMeters.map(m=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(m.type)}</div><div class="d mono">${esc(m.no)}</div></div><a class="btn" href="#v-meter">Verlauf</a></div>`).join("")||'<p class="muted small" style="margin:0">Noch keine Zähler für das ganze Haus (z. B. Allgemeinstrom, Hauswasser). Anlegen unter Zähler.</p>'}</section>`;
};
function unitDetail(u){
  const t=tenantOf(u);const tabs=[["akte","Lebensakte"],["uebergabe","Übergabe"],["mieter","Mieter & Zugang"],["vertrag","Mietvertrag"],["zaehler","Zähler"],["strom","Sicherungen"],["ausstattung","Ausstattung"],["docs","Dokumente"],["daten","Bearbeiten"]].filter(([k])=>hasMod({uebergabe:"uebergabe",zaehler:"zaehler"}[k]));
  const tab=tabs.some(x=>x[0]===state.unitTab)?state.unitTab:"akte";let body="";
  if(tab==="mieter"){
    body=t?`<div class="pairs"><span>Mieter</span><b>${esc(t.name)}</b><span>E-Mail</span><b>${esc(t.email)}</b><span>Zugangscode</span><b class="mono">${esc(t.code)}</b><span>Zugriff</span><b>nur ${esc(u.name)} + Aushänge fürs Haus</b></div>${inviteBox(t)}
      <p class="small muted" style="margin:0">Der Mieter meldet sich mit dem Code oder dem Einladungslink an und sieht nur diese Wohnung.</p>
      <div class="row"><button type="button" data-movesend="${u.id}|Einzug">Umzugs-Checkliste Einzug senden</button><button type="button" data-movesend="${u.id}|Auszug">Checkliste Auszug senden</button></div><div class="row"><button type="button" data-wgb="${u.id}">Wohnungsgeberbestätigung</button><button type="button" data-as="${t.id}">Als ${esc(t.name)} ansehen</button><button type="button" class="ghost" id="revoke">Zugang entziehen (Auszug)</button></div>`
    :`<p style="margin:0">Diese Wohnung ist frei. Lade den neuen Mieter ein. Er bekommt einen Zugang nur für ${esc(u.name)}.</p>
      <div class="row"><button type="button" class="primary" data-newfor="${u.id}">Mieter anlegen und einladen</button></div>`;
  }
  if(tab==="vertrag"){const l=u.lease;
    body=l&&t?`<div class="pairs"><span>Kaltmiete</span><b>${eur(l.cold)}</b><span>Nebenkosten-Vorauszahlung</span><b>${eur(l.nk)}</b><span>Warmmiete</span><b>${eur(l.cold+l.nk)}</b><span>Kaution</span><b>${eur(l.deposit)}</b><span>Mietbeginn</span><b>${fmtD(l.start)}</b><span>Kündigungsfrist</span><b>${esc(l.notice)}</b><span>Art</span><b>${esc(l.type)}</b></div>
      ${l.next?`<div class="callout"><b>Erinnerung ${fmtD(l.next)}:</b> ${esc(l.nextText)}</div>`:""}
      ${(l.history||[]).length?`<p class="small muted" style="margin:0">Mietänderungen: ${l.history.map(h=>`${fmtD(h.from)} ${eur(h.old)} → ${eur(h.cold)}`).join(" · ")}</p>`:""}
      ${rentRaiseBox(u)}
      <div class="row"><button type="button" data-file="${esc((u.docs.find(d=>/Mietvertrag/.test(d.t)&&d.file)||{}).file||"")}">Mietvertrag ansehen</button><span class="small muted">Der Mieter sieht den Vertrag nur zum Lesen.</span></div>`
    :'<p class="muted" style="margin:0">Kein laufender Mietvertrag.</p>';
    const past=(u.tenancies||[]).map((tc,i)=>({tc,i})).filter(x=>x.tc.to&&x.tc.to<=today());
    if(past.length)body+=`<h3>Frühere Mieter und Kaution</h3>${past.map(({tc,i})=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(tc.name||"")}</div><div class="d">${fmtD(tc.from)} bis ${fmtD(tc.to)}${tc.kaution?` · Kaution abgerechnet am ${fmtD(tc.kaution.d)}`:""}</div></div><button type="button" data-kaution="${esc(u.id)}|${i}">Kaution abrechnen</button></div>${state.kaution===u.id+"|"+i?kautionForm(u,i):""}`).join("")}`;}

  if(tab==="zaehler") body=u.meters.map(m=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(m.type)}</div><div class="d"><span class="mono">${esc(m.no)}</span> · zuletzt ${m.readings.length?`${num(m.readings.at(-1).v,1)} ${esc(m.unit)} am ${fmtD(m.readings.at(-1).d)} (${esc(m.readings.at(-1).by)})`:"noch kein Stand"}</div></div><button type="button" data-chart="${u.id}|${m.id}">Grafik</button></div>`).join("");
  if(tab==="zaehler") body+=(u.meters.length?"":'<p class="muted small" style="margin:0">Noch keine Zähler.</p>')+meterForms(u.meters);
  if(tab==="strom") body=`<div class="ftbl"><table class="keep"><thead><tr><th class="c-no">Nr.</th><th class="c-rt">Typ</th><th>Stromkreis</th><th class="c-ck"></th></tr></thead><tbody>${u.circuits.map((c,i)=>`<tr class="${c.fi?"isfi":""}"><td class="c-no">${esc(c.no)}</td><td class="c-rt">${esc(c.rating)}</td><td>${c.fi?'<span class="pill p-warn">FI-Schalter</span> ':""}${esc(c.label)}</td><td class="c-ck"><button type="button" class="ghost mini" data-circdel="${i}" aria-label="Löschen">✕</button></td></tr>`).join("")}</tbody></table></div>${circuitForm(false)}`;
  if(tab==="ausstattung") body=`<div class="list">${u.devices.map((d,i)=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(d.name)}</div><div class="d">${esc(d.info)}</div></div><button type="button" class="ghost mini" data-devdel="${i}">Löschen</button></div>`).join("")||'<p class="muted small" style="margin:0">Noch nichts eingetragen.</p>'}</div><form class="add" id="f-devnew"><label style="flex:1 1 180px">Gerät oder Ausstattung<input name="name" required placeholder="z. B. Einbauküche"></label><label style="flex:2 1 240px">Details<input name="info" placeholder="z. B. Nolte 2019, Geräte Bosch"></label><button class="primary" type="submit">Hinzufügen</button></form>`;
  if(tab==="akte") body=lifeHtml(u,false);
  if(tab==="uebergabe"){const ps=(S.protocols||[]).filter(x=>x.unit===u.id);const dr=S.ppDraft&&S.ppDraft.unit===u.id?S.ppDraft:null;
    body=`${dr?`<div class="callout">Ein Protokoll (${esc(dr.kind)}) ist in Arbeit, Schritt ${dr.step} von 5. <button type="button" class="mini" data-ppstart="${u.id}">Weitermachen</button></div>`:`<div class="row"><button type="button" class="primary" data-ppstart="${u.id}|Einzug">Protokoll Einzug</button><button type="button" class="primary" data-ppstart="${u.id}|Auszug">Protokoll Auszug</button></div>`}
    <h3>Bisherige Protokolle</h3><div class="slist">${ps.map(x=>`<button type="button" class="srow" data-ppopen="${x.id}"><span class="dot ${ppDefects(x).length?"p-warn":"p-ok"}"></span><span class="sm"><b>${esc(x.kind)} ${esc(x.tenantName)}</b><span>${fmtD(x.date)} · ${ppDefects(x).length} Mängel · ${x.rooms.reduce((s,r)=>s+r.photos.length,0)} Fotos</span></span><span class="pill p-ok">unterschrieben</span><span class="go">›</span></button>`).join("")||'<p class="muted small" style="margin:0">Noch keine digitalen Protokolle für diese Wohnung.</p>'}</div>`;}
  if(tab==="docs") body=`<div class="list">${u.docs.map(d=>`<div class="item" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="docic">${icon("units")}</span><div><div class="t">${esc(d.t)}</div><div class="d">${fmtD(d.d)} · ${d.scope==="tenancy"?"nur aktuelle Mietpartei":"für alle Mieter dieser Wohnung"}${d.file?"":" · keine Datei"}</div></div><div class="row"><button type="button" data-file="${esc(d.file||"")}">Öffnen</button><button type="button" class="ghost" data-docdel="${esc(d.id||"")}">Löschen</button></div></div>`).join("")||'<p class="muted small" style="margin:0">Noch keine Dokumente.</p>'}</div>
    <form class="add" id="f-docnew"><label style="flex:2 1 220px">Titel<input name="t" required placeholder="z. B. Mietvertrag, Hausordnung"></label><label style="flex:0 1 160px">Datum<input name="d" type="date" value="${today()}"></label><label style="flex:1 1 200px">Sichtbar für<select name="scope"><option value="tenancy">nur aktuelle Mietpartei</option><option value="unit">alle Mieter dieser Wohnung</option></select></label><label style="flex:1 1 100%">Datei (PDF oder Foto, bis 8 MB)<input name="file" type="file" accept="application/pdf,image/*"></label><button class="primary" type="submit">Hochladen</button></form>`;
  if(tab==="daten") body=`<form class="add" id="f-unitedit" style="border:0;padding:0"><label style="flex:0 1 120px">Hausnummer<input name="hnr" required value="${esc(u.hnr)}"></label><label style="flex:2 1 200px">Lage<input name="label" required value="${esc(short(u))}"></label><label style="flex:1 1 160px">Etage<select name="floor">${["Erdgeschoss","Obergeschoss","1. Obergeschoss","2. Obergeschoss","3. Obergeschoss","4. Obergeschoss","Dachgeschoss","Untergeschoss",""].map(f=>`<option ${f===u.floor?"selected":""}>${f}</option>`).join("")}</select></label><label style="flex:0 1 120px">m²<input name="size" type="number" min="0" step="0.1" value="${u.size||""}"></label><label style="flex:0 1 120px">Zimmer<input name="rooms" type="number" min="0" step="0.5" value="${u.rooms||""}"></label><button class="primary" type="submit">Speichern</button></form><div class="row"><button type="button" class="ghost" id="unitdel">Wohnung löschen</button></div>`;
  return `<div><button type="button" class="back" id="back">‹ Wohnungen</button><h2>${esc(t?t.name:short(u))}</h2><div class="eyebrow">${esc(street())} ${esc(u.hnr)} · ${esc(short(u))}</div><div class="eyebrow">${esc(u.floor)} · ${u.size} m² · ${u.rooms} Zimmer · ${t?esc(t.name):"leer"}</div></div>
  <div class="seg tabs" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" data-utab="${k}" aria-pressed="${tab===k}">${l}</button>`).join("")}</div>
  <section class="box">${body}</section>`;
}
V["v-msg"]=()=>{
  const occ=sortUnits(occupied());const unr=occ.find(u=>S.messages.some(m=>m.unit===u.id&&m.unread&&m.from==="tenant"));const cur=state.chat&&occ.some(u=>u.id===state.chat)?state.chat:(unr||occ[0])?.id;
  if(cur&&S.messages.some(m=>m.unit===cur&&m.from==="tenant"&&m.unread)){S.messages.forEach(m=>{if(m.unit===cur&&m.from==="tenant")m.unread=false});setTimeout(save,0);}
  return `<h2>Nachrichten</h2>
  <section class="box"><h3>Aushang an Mieter</h3><p class="small muted" style="margin:0">Erscheint sofort bei allen Mietern des Hauses. Termine mit Datum übernehmen sie mit einem Tipp in ihren Kalender, mit Erinnerung am Vorabend.</p>
    <form class="add" id="f-notice" style="border:0;padding:0"><label style="flex:1 1 200px">An<select name="hnr"><option value="">Alle Häuser</option>${houses().map(h=>`<option value="${esc(h)}">${esc(street())} ${esc(h)}</option>`).join("")}</select></label><label>Titel<input name="title" required placeholder="z. B. Ablesung Heizung"></label><label style="flex:0 1 170px">Datum (optional)<input name="date" type="date"></label><label style="flex:1 1 100%">Text<textarea name="body" rows="2" required placeholder="Was sollen die Mieter wissen?"></textarea></label><button class="primary" type="submit">An alle senden</button></form></section>
  ${staffChatBox()}
  <section class="box"><h3>Einzelnachrichten</h3>
    <label class="small muted" for="chatsel">Mieter (erst Hausnummer, dann Name)</label><select id="chatsel">${houses().map(h=>`<optgroup label="${esc(street())} ${esc(h)}">${sortUnits(occupied(h)).map(u=>{const n=S.messages.filter(m=>m.unit===u.id&&m.unread&&m.from==="tenant").length;return `<option value="${u.id}" ${u.id===cur?"selected":""}>${esc(tenantOf(u).name)} · ${esc(short(u))}${n?` (${n} neu)`:""}</option>`}).join("")}</optgroup>`).join("")}</select>
    ${cur?chatHtml(cur,"landlord"):""}</section>`;
};
function chatHtml(unit,side){
  const ms=S.messages.filter(m=>m.unit===unit).sort((a,b)=>a.at-b.at);const t=tenantOf(unitById(unit));
  return `<div class="chat">${ms.map(m=>`<div class="bubble ${m.from===side?"mine":""}"><div>${esc(m.text)}</div><span>${m.from==="tenant"?esc(t?.name||"Mieter"):"Vermieter"} · ${esc(fmtT(m.at))}</span></div>`).join("")||'<p class="muted small">Noch keine Nachrichten.</p>'}</div>
  <form class="chatform" id="f-chat" data-unit="${unit}" data-side="${side}"><input name="text" required placeholder="Nachricht schreiben" autocomplete="off"><button class="primary" type="submit">Senden</button></form>`;
}
const statusCls=s=>s==="erledigt"?"p-ok":s==="gemeldet"?"p-bad":"p-warn";
V["v-dmg"]=()=>{
  const oid=onlyFor("v-dmg");let list=[...S.damages].sort((a,b)=>(a.status==="erledigt")-(b.status==="erledigt")||b.at-a.at);const one=oid&&list.find(d=>d.id===oid);if(one)list=[one];
  return `${one?backBar("Alle Schäden"):""}<h2>${one?"Schaden":"Schäden"}</h2>${list.map(d=>{const u=unitById(d.unit);const trade=AREA_TRADE[d.area]||"Sonstiges";const sugg=S.crafts.filter(c=>c.trade===trade);const cr=S.crafts.find(c=>c.id===d.craft);
    return `<section class="box"><div class="row spread"><div><h3>${esc(d.title)}</h3><div class="small muted">${u?`${esc(u.name)} · ${esc(tenantOf(u)?.name||"")}`:"Gemeinschaftsfläche"} · ${esc(d.area)} · ${esc(fmtT(d.at))}</div></div><span class="pill ${d.urgency==="dringend"?"p-bad":"p-mute"}">${esc(d.urgency)}</span></div>
      ${d.photo?`<button type="button" class="dphoto" data-photo="${d.id}"><img src="${esc(d.photo)}" alt="Foto vom Schaden"></button>`:""}
      <p style="margin:0">${esc(d.desc)}</p>${d.kind==="bkw"?bkwInfo(d)+bkwAdmin(d):""}${dmgDueHtml(d,false)}
      ${d.fromTask?`<div class="linked"><span class="lbl">Entstanden aus Aufgabe</span><b>${esc(S.assign.find(x=>x.id===d.fromTask)?.title||"")}</b><span class="small muted">gemeldet von ${esc(d.fromWho||"")} am ${esc(fmtT(d.at))}</span><button type="button" class="mini" data-openrep="a:${d.fromTask}">Bericht zur Aufgabe öffnen</button></div>`:""}
      <ol class="steps">${STATUSES.map(s=>{const hit=d.log.find(l=>l.s===s);return `<li class="${hit?"on":""}"><span></span><b>${esc(s)}</b><em>${hit?esc(fmtT(hit.at)):""}</em></li>`}).join("")}</ol>
      <div class="fields"><label style="flex:1 1 200px">Status<select data-status="${d.id}">${STATUSES.map(s=>`<option ${s===d.status?"selected":""}>${s}</option>`).join("")}</select></label>
      <label style="flex:2 1 260px">Zuständig (${esc(trade)})<select data-craft="${d.id}"><option value="">nicht zugewiesen</option><option value="janitor" ${d.craft==="janitor"?"selected":""}>Hausmeister: ${esc(S.janitor.name)}</option>${(sugg.length?sugg:S.crafts).map(c=>`<option value="${c.id}" ${c.id===d.craft?"selected":""}>${esc(c.company)}</option>`).join("")}</select></label></div>
      ${d.craft==="janitor"?`<div class="callout">Beim Hausmeister: ${esc(S.janitor.name)}</div>`:""}${d.jreport?`<div class="result"><div class="small muted">Bericht vom Hausmeister · ${esc(fmtT(d.jreport.at))} · ${d.jreport.min} Min.</div><p style="margin:0">${esc(d.jreport.text)}</p></div>`:""}${cr?`<div class="callout">${esc(cr.company)} · <a href="tel:${esc(cr.phone.replace(/\s/g,""))}">${esc(cr.phone)}</a>${cr.emergency?` · Notdienst ${esc(cr.emergency)}`:""}</div>`:""}
    </section>`}).join("")||'<section class="box"><p class="muted" style="margin:0">Keine Schäden gemeldet.</p></section>'}`;
};
V["v-clean"]=()=>{
  const H=state.chh&&houses().includes(state.chh)?state.chh:houses()[0];const weeks=cleaningWeeks(8,H);const pend=S.cleaning.swaps.filter(s=>s.status==="offen");
  return `<h2>Treppenhausreinigung</h2>
  <div class="seg tabs">${houses().map(h=>`<button type="button" data-chh="${esc(h)}" aria-pressed="${h===H}">${esc(street())} ${esc(h)}</button>`).join("")}</div>
  <section class="box"><div class="row spread"><h3>Plan</h3><span class="small muted">wechselt automatisch reihum, leere Wohnungen werden übersprungen</span></div>
  <div class="ftbl"><table class="keep cleantbl"><thead><tr><th class="c-kw">KW</th><th class="c-wk">Woche</th>${S.cleaning.areas.map(a=>`<th>${esc(a)}</th>`).join("")}</tr></thead><tbody>
  ${weeks.map((w,i)=>`<tr${i===0?' class="nowrow"':""}><td class="c-kw">${w.kw}</td><td class="c-wk">${esc(fmtD(w.wk).slice(0,6))}</td>${w.slots.map(s=>`<td><span class="who">${esc(short(unitById(s.unit)))}</span><span class="small muted">${esc(tenantOf(unitById(s.unit))?.name||"")}</span>${s.done?' <span class="pill p-ok">✓</span>':""}${S.cleaning.overrides[s.key]?' <span class="pill p-mute">getauscht</span>':""}</td>`).join("")}</tr>`).join("")}
  </tbody></table></div></section>
  ${pend.length?`<section class="box"><h3>Offene Tauschanfragen</h3>${pend.map(s=>`<p style="margin:0">${esc(unitById(s.from)?.name)} möchte KW ${weekNo(s.wk)} mit ${esc(unitById(s.to)?.name)} tauschen.</p>`).join("")}</section>`:""}
  <section class="box"><h3>Einstellungen</h3>
    <form class="add" id="f-clean" style="border:0;padding:0"><label style="flex:2 1 260px">Bereiche (durch Komma getrennt)<input name="areas" value="${esc(S.cleaning.areas.join(", "))}"></label><label style="flex:0 1 170px">Rhythmus<select name="rhythm"><option value="1" ${S.cleaning.rhythm===1?"selected":""}>wöchentlich</option><option value="2" ${S.cleaning.rhythm===2?"selected":""}>alle 2 Wochen</option></select></label><button class="primary" type="submit">Speichern</button></form>
    <div class="row"><button type="button" data-print>Plan als PDF zum Aushängen</button></div></section>`;
};
V["v-waste"]=()=>wasteView(true);
function wasteView(ll,W){W=W||S.waste;
  const ds=wasteDates(6,W);
  return `<h2>Müllabfuhr</h2>
  <section class="box"><h3>Nächste Termine</h3><div class="list">${ds.map(d=>`<div class="item"><span class="bin" style="background:${d.type&&binColor(d.type,W)}"></span><div><div class="t">${esc(d.type)}</div><div class="d">${esc(fmtDay(d.date))}</div></div><span class="pill ${daysUntil(d.date)<=1?"p-warn":"p-mute"}">${daysUntil(d.date)===0?"heute":daysUntil(d.date)===1?"morgen":"in "+daysUntil(d.date)+" Tagen"}</span></div>`).join("")}</div>
  <div class="row"><button type="button" data-ics="${W===S.waste?"waste":"waste-home"}">In Kalender übernehmen</button><span class="small muted">${ll&&W===S.waste?"Mieter sehen die Termine in ihrer App und übernehmen sie dort mit einem Tipp.":"Dein Handy-Kalender erinnert dich dann am Vorabend um 18 Uhr."}</span></div></section>
  <section class="box"><h3>Wo stehen die Tonnen?</h3><div class="list">${W.bins.map(b=>`<div class="item"><span class="bin" style="background:${b.color}"></span><div><div class="t">${esc(b.type)} <span class="small muted">${esc(b.size)}</span></div><div class="d">${esc(b.loc)}</div></div><span></span></div>`).join("")}</div></section>
  ${ll?wasteEditBox(W):""}`;
}
const PROVIDERS=[
  {id:"abfallio",name:"AbfallPlus / abfall.io",hint:"Von vielen Landkreisen genutzt",fields:["key","city","street","no"]},
  {id:"abfallnavi",name:"AbfallNavi (regioIT)",hint:"z. B. Aachen, Bergisch Gladbach",fields:["city","street","no"]},
  {id:"mymuell",name:"MyMüll.de",hint:"Gemeinden mit MyMüll-App",fields:["city","street"]},
  {id:"awido",name:"AWIDO",hint:"Landkreise mit AWIDO-Abfallkalender",fields:["key","city","street","no"]},
  {id:"ics",name:"Kalender-Link (iCal/ICS)",hint:"Fast jede Gemeinde bietet einen Kalender-Download",fields:["url"]},
  {id:"custom",name:"Eigene API",hint:"Für Entsorger mit eigener Schnittstelle",fields:["url","key"]}];
const FIELD={key:["API-Schlüssel / Kunden-ID","z. B. von der Website des Entsorgers"],city:["Ort","z. B. Beispielstadt"],street:["Straße","z. B. Lindenstraße"],no:["Hausnummer","12"],url:["Adresse (URL)","https://…"]};
function sourceBox(W){
  const src=W.source;const prov=PROVIDERS.find(p=>p.id===(state.wprov||src?.provider||"abfallio"));
  if(src&&!state.wedit) return `<section class="box"><div class="row spread"><h3>Abfuhrkalender</h3><span class="pill p-ok">${src.live?"echte Daten":"verbunden"}</span></div>${src.live?`<p class="small muted" style="margin:0">Termine für Im Gehaak, 99887 Georgenthal, abgerufen vom AWIDO-Server des Landkreises Gotha am ${esc(fmtT(src.last))}. ${W.dates.filter(d=>d.date>=today()).length} kommende Termine gespeichert.</p>`:""}
    <div class="pairs"><span>Quelle</span><b>${esc(PROVIDERS.find(p=>p.id===src.provider)?.name)}</b>${src.city?`<span>Adresse</span><b>${esc([src.street,src.no].filter(Boolean).join(" "))}, ${esc(src.city)}</b>`:""}${src.url?`<span>Adresse (URL)</span><b class="mono">${esc(src.url)}</b>`:""}${src.key?`<span>API-Schlüssel</span><b class="mono">•••• ${esc(String(src.key).slice(-4))}</b>`:""}<span>Abgleich</span><b>täglich, zuletzt ${esc(fmtT(src.last))}</b></div>
    <h3 style="font-size:1rem;margin-top:4px">Zuordnung der Abfallarten</h3>
    <div class="ftbl"><table class="keep"><thead><tr><th>Name beim Entsorger</th><th>Tonne in Hauswerk</th></tr></thead><tbody>${Object.entries(src.map).map(([k,v])=>`<tr><td>${esc(k)}</td><td><select data-wmap="${esc(k)}">${W.bins.map(b=>`<option ${b.type===v?"selected":""}>${esc(b.type)}</option>`).join("")}<option ${v==="ignorieren"?"selected":""}>ignorieren</option></select></td></tr>`).join("")}</tbody></table></div>
    <div class="row"><button type="button" id="w-sync">Jetzt abgleichen</button><button type="button" id="w-edit">Ändern</button><button type="button" class="ghost" id="w-off">Trennen</button></div></section>`;
  return `<section class="box"><h3>Abfuhrkalender verbinden</h3><p class="small muted" style="margin:0">Hinterlege die Schnittstelle deines Entsorgers. Hauswerk holt die Termine dann jeden Tag automatisch, auch wenn sich etwas verschiebt (z. B. an Feiertagen).</p>
    <div class="provgrid">${PROVIDERS.map(p=>`<button type="button" class="prov" data-wprov="${p.id}" aria-pressed="${p.id===prov.id}"><b>${esc(p.name)}</b><span>${esc(p.hint)}</span></button>`).join("")}</div>
    <form class="add" id="f-wsrc" style="border:0;padding:0">${prov.fields.map(f=>`<label style="flex:${f==="url"?"1 1 100%":f==="no"?"0 1 110px":"1 1 200px"}">${FIELD[f][0]}<input name="${f}" ${f==="url"?'type="url"':""} required placeholder="${esc(FIELD[f][1])}" value="${esc(src&&src.provider===prov.id?src[f]||"":f==="city"?"Beispielstadt":f==="street"?(W===S.waste?"Lindenstraße":"Am Hang"):f==="no"?(W===S.waste?"12":"3"):"")}"></label>`).join("")}
    <button class="primary" type="submit">Verbinden und testen</button>${src?'<button type="button" id="w-cancel">Abbrechen</button>':""}</form>
    <p class="small muted" style="margin:0">Kein Zugang? Kalender als Foto oder ICS-Datei geht auch. <button type="button" class="doc mini">Foto</button> <button type="button" class="doc mini">ICS-Datei</button></p></section>`;
}
V["v-meter"]=()=>{
  const all=[...S.units.flatMap(u=>u.meters.map(m=>({u,m}))),...S.houseMeters.map(m=>({u:null,m}))];
  const sel=all.find(x=>x.m.id===state.meterId)||all[0];const y=new Date().getFullYear();
  return `<h2>Zähler</h2>
  <section class="box"><div class="row spread"><h3>Alle Zähler</h3><div class="row"><button type="button" id="req-read">Ablesung bei allen Mietern anfordern</button><button type="button" id="heatsend">Verbrauchsinformation ${esc(ymLabel(prevYm(today().slice(0,7))))} senden</button></div></div>${(S.heatInfoSent||{})[prevYm(today().slice(0,7))]?`<p class="small muted" style="margin:0">Verbrauchsinformation für ${esc(ymLabel(prevYm(today().slice(0,7))))} gesendet am ${fmtD(S.heatInfoSent[prevYm(today().slice(0,7))])} (Pflicht bei fernablesbaren Zählern, § 6a HeizkostenV).</p>`:""}
  ${(()=>{const tabs=[...houses(),...(S.houseMeters.length?["Haus"]:[])];const MH=tabs.includes(state.mh)?state.mh:tabs[0];
    const rows=MH==="Haus"?S.houseMeters.map(m=>({u:null,m})):sortUnits(S.units.filter(u=>u.hnr===MH&&!u.pseudo)).flatMap(u=>u.meters.map(m=>({u,m})));
    return `${tabs.length>1?`<div class="seg tabs">${tabs.map(h=>`<button type="button" data-mh="${esc(h)}" aria-pressed="${h===MH}">${h==="Haus"?"Gemeinschaft":esc(street())+" "+esc(h)}</button>`).join("")}</div>`:""}
    <div class="slist">${rows.map(({u,m})=>{const r=m.readings.at(-1);const old=!r||D(today())-D(r.d)>45*864e5;return `<button type="button" class="srow" data-msel="${m.id}" aria-pressed="${sel&&sel.m.id===m.id}"><span class="dot ${old?"p-warn":"p-ok"}"></span><span class="sm"><b>${esc(u?short(u):"Haus")} · ${esc(m.type)}</b><span>${r?`${num(r.v,1)} ${esc(m.unit)} am ${fmtD(r.d)}`:"noch kein Stand"} · ${y-1}: ${num(yearTotal(m,y-1))} ${esc(m.unit)}</span></span><span></span><span class="go">›</span></button>`}).join("")||'<p class="muted small" style="margin:0">Keine Zähler.</p>'}</div>`;})()}</section>
  ${sel?`<section class="box" id="chartbox"><h3>${esc(sel.u?sel.u.name:"Haus")} · ${esc(sel.m.type)}</h3>${chart(sel.m)}</section>`:""}<section class="box"><h3>Gemeinschaftszähler</h3>${(()=>{state.unit=null;return meterForms(S.houseMeters);})()}<p class="small muted" style="margin:0">Zähler einzelner Wohnungen legst du in der Wohnung unter Zähler an.</p></section>`;
};
V["v-craft"]=()=>{
  const byTrade=TRADES.map(t=>({t,list:S.crafts.filter(c=>c.trade===t)})).filter(g=>g.list.length);
  return `<h2>Handwerker</h2>
  ${byTrade.map(g=>`<section class="box"><h3>${esc(g.t)}</h3>${g.list.map(c=>`<div class="craft"><div><div class="t">${esc(c.company)}</div><div class="small muted">${esc(c.contact)}${c.note?" · "+esc(c.note):""}</div></div><div class="cphones"><span>Telefon <b class="mono">${esc(c.phone)}</b></span>${c.emergency?`<span>Notdienst <b class="mono">${esc(c.emergency)}</b></span>`:""}</div><button type="button" class="ghost" data-delc="${c.id}">Löschen</button></div>`).join("")}</section>`).join("")}
  <section class="box"><h3>Handwerker hinzufügen</h3><form class="add" id="f-craft" style="border:0;padding:0">
    <label style="flex:1 1 180px">Gewerk<select name="trade">${TRADES.map(t=>`<option>${t}</option>`).join("")}</select></label>
    <label style="flex:2 1 220px">Firma<input name="company" required></label><label>Ansprechpartner<input name="contact"></label>
    <label>Telefon<input name="phone" required></label><label>Notdienst<input name="emergency"></label><label style="flex:2 1 220px">Notiz<input name="note"></label>
    <button class="primary" type="submit">Hinzufügen</button></form></section>
  ${S.market.length?`<section class="box ad"><div class="row spread"><h3>Betriebe in deiner Nähe</h3><span class="pill p-mute">Anzeige</span></div>
    ${S.market.map(m=>`<div class="craft"><div><div class="t">${esc(m.company)}</div><div class="small muted">${esc(m.trade)} · ${esc(m.area)} · ★ ${num(m.rating,1)} aus ${m.jobs} Aufträgen</div></div><span></span><button type="button" class="doc">Anfragen</button></div>`).join("")}
    <p class="small muted" style="margin:0">Handwerksbetriebe können sich später kostenpflichtig eintragen. Bezahlte Einträge sind immer als Anzeige markiert.</p></section>`:""}`;
};

/* ---------- tenant management ---------- */
function endTenancy(t,date){const u=unitById(t.unit);t.active=false;t.out=date;if(!u)return;const tc=(u.tenancies||[]).find(x=>x.tenant===t.id&&!x.to);if(tc){tc.to=date;tc.lease=u.lease?{cold:u.lease.cold,nk:u.lease.nk,deposit:u.lease.deposit}:null;}
  S.unitLog.unshift({id:uid(),unit:u.id,date,kind:"Übergabe",title:`Auszug ${t.name}`,text:"Zugang beendet. Daten der Wohnung bleiben in der Lebensakte.",by:"Vermieter"});if(u.tenant===t.id){u.tenant=null;u.lease=null;}}
function delDue(t){const o=t&&!t.active&&t.out;return o&&/^\d{4}/.test(o)?(Number(o.slice(0,4))+3)+"-12-31":"";}
function deleteTenant(t){const u=unitById(t.unit);const old=t.name;const anon="Ehemalige Mietpartei (gelöscht)";
  if(t.active) endTenancy(t,today());
  if(u){(u.tenancies||[]).forEach(x=>{if(x.tenant===t.id){x.name=anon;x.tenant=null;x.deleted=true;}});
    S.unitLog.forEach(e=>{if(e.unit===u.id&&e.title.includes(old))e.title=e.title.replace(old,"Mietpartei");if(e.unit===u.id&&e.by===old)e.by="Mietpartei";});
    const tc=(u.tenancies||[]).find(x=>x.deleted&&x.name===anon);S.messages=S.messages.filter(m=>!(m.unit===u.id&&(!tc||(iso(new Date(m.at))>=tc.from&&(!tc.to||iso(new Date(m.at))<=tc.to)))));
    u.docs=u.docs.filter(d=>!(d.scope==="tenancy"&&tc&&d.d>=addDays(tc.from,-60)&&(!tc.to||d.d<=tc.to)));
    S.damages.forEach(d=>{if(d.fromWho===old)d.fromWho="Mietpartei";});}
  S.tenants=S.tenants.filter(x=>x.id!==t.id);
  (S.assign||[]).forEach(a=>{if(a.unit===t.unit&&a.status==="offen"&&!u?.tenant){a.status="zurückgezogen";}});S.assign=(S.assign||[]).filter(a=>a.status!=="zurückgezogen");}
V["t-ppview"]=()=>V["v-ppview"]();
V["v-tenants"]=()=>{
  const oid=onlyFor("v-tenants");
  if(oid==="__new"){const free=sortUnits(S.units.filter(u=>!u.tenant));
    return `${backBar("Alle Mieter")}<h2>Neuen Mieter anlegen</h2>
    <section class="box">${free.length?`<form class="add" id="f-newt" style="border:0;padding:0">
      <label style="flex:1 1 100%">Wohnung (erst Hausnummer, dann Lage)<select name="unit" required>${houses().map(h=>{const f=free.filter(u=>u.hnr===h);return f.length?`<optgroup label="${esc(street())} ${esc(h)}">${f.map(u=>`<option value="${u.id}" ${state.newfor===u.id?"selected":""}>Nr. ${esc(h)} · ${esc(short(u))} · ${u.size} m²</option>`).join("")}</optgroup>`:""}).join("")}</select></label>
      <label style="flex:2 1 240px">Name<input name="name" required placeholder="z. B. Familie Neumann"></label>
      <label style="flex:2 1 240px">E-Mail (für die Einladung)<input name="email" type="email" required placeholder="name@beispiel.de"></label>
      <label style="flex:1 1 180px">Telefon (optional)<input name="phone" type="tel"></label>
      <label style="flex:1 1 170px">Einzug am<input name="from" type="date" required value="${today()}"></label>
      <label style="flex:1 1 140px">Kaltmiete €<input name="cold" type="number" step="0.01" min="0" required></label>
      <label style="flex:1 1 140px">Nebenkosten €<input name="nk" type="number" step="0.01" min="0" required></label>
      <label style="flex:1 1 140px">Kaution €<input name="deposit" type="number" step="0.01" min="0"></label>
      <label style="flex:1 1 170px">Kündigungsfrist<select name="notice"><option>3 Monate</option><option>1 Monat</option><option>6 Monate</option></select></label>
      <button class="primary" type="submit">Anlegen und einladen</button></form>
      <p class="small muted" style="margin:0">Der Mieter bekommt per E-Mail einen Zugangscode. Er sieht nur seine Wohnung und Aushänge seines Hauses.</p>`
      :'<p style="margin:0">Alle Wohnungen sind vermietet. Trage zuerst bei einem Mieter den Auszug ein, dann wird die Wohnung frei.</p>'}</section>`;}
  if(oid==="__team")return teamView();
  if(oid){const t=S.tenants.find(x=>x.id===oid);if(t){const u=unitById(t.unit);const tc=u&&(u.tenancies||[]).find(x=>x.tenant===t.id);const st=state.tdel===t.id?"del":state.tout===t.id?"out":"";
    return `${backBar("Alle Mieter")}<div><div class="eyebrow">${t.active?"Aktueller Mieter":"Ehemaliger Mieter"} · ${esc(street())} ${esc(u?.hnr||"")} · ${esc(short(u))}</div><h2>${esc(t.name)}</h2></div>
    ${inviteBox(t)}<section class="box"><h3>Daten</h3><form class="add" id="f-editt" data-id="${t.id}" style="border:0;padding:0">
      <label style="flex:2 1 240px">Name<input name="name" required value="${esc(t.name)}"></label>
      <label style="flex:2 1 240px">E-Mail<input name="email" type="email" value="${esc(t.email||"")}"></label>
      <label style="flex:1 1 180px">Telefon<input name="phone" type="tel" value="${esc(t.phone||"")}"></label>
      <button type="submit">Speichern</button></form>
      <div class="pairs"><span>Wohnung</span><b>${esc(street())} ${esc(u?.hnr||"")} · ${esc(short(u))}</b><span>Mietzeit</span><b>${tc?fmtD(tc.from)+" bis "+(tc.to?fmtD(tc.to):"heute"):"–"}</b>${t.active?`<span>Zugangscode</span><b class="mono">${esc(t.code)}</b><span>Miete</span><b>${u?.lease?eur(u.lease.cold)+" kalt + "+eur(u.lease.nk)+" NK":"–"}</b>`:""}</div>
      <div class="row">${t.active?`<button type="button" class="primary" data-ppstart="${u?.id}|Einzug">Übergabeprotokoll</button><button type="button" data-resend="${t.id}">Einladung erneut senden</button><button type="button" data-as="${t.id}">Als Mieter ansehen</button>`:""}<button type="button" data-unit-open="${u?.id||""}">Wohnungsakte öffnen</button></div></section>
    ${t.active?`<section class="box"><h3>Auszug</h3>${st==="out"?`<form class="add" id="f-out" data-id="${t.id}" style="border:0;padding:0"><label style="flex:0 1 200px">Auszug am<input name="date" type="date" required value="${today()}"></label><button class="primary" type="submit">Auszug eintragen</button><button type="button" data-tcancel>Abbrechen</button></form><p class="small muted" style="margin:0">Der Zugang endet, die Wohnung wird frei. Alles bleibt in der Lebensakte der Wohnung. Tipp: Vorher das <button type="button" class="mini" data-ppstart="${u?.id}|Auszug">Übergabeprotokoll Auszug</button> machen.</p>`
      :`<div class="row"><button type="button" data-tout="${t.id}">Auszug eintragen</button><span class="small muted">Beendet den Zugang, Daten bleiben erhalten.</span></div>`}</section>`:""}
    <section class="box dangerbox"><h3>Mieter löschen</h3>${st==="del"?`<p style="margin:0"><b>${esc(t.name)} wirklich löschen?</b></p><ul class="small" style="margin:0;padding-left:1.2em"><li>Gelöscht werden: Name, Kontaktdaten, Zugang, Nachrichten und persönliche Dokumente dieser Mietzeit.</li><li>Erhalten bleiben in der Lebensakte, ohne Namen: Reparaturen, Schäden, Prüfungen und Zählerstände.</li>${t.active?"<li>Die Wohnung wird dadurch frei.</li>":""}</ul><div class="row"><button type="button" class="danger" data-tdelok="${t.id}">Endgültig löschen</button><button type="button" data-tcancel>Abbrechen</button></div>`
      :`<div class="row"><button type="button" class="ghost" data-tdel="${t.id}">Mieter löschen</button><span class="small muted">${delDue(t)?(delDue(t)<today()?"Die Aufbewahrungsfrist ist abgelaufen. Bitte löschen.":"Löschen ab "+fmtD(addDays(delDue(t),1))+" (3 Jahre nach Ende des Auszugsjahres)."):"Für falsch angelegte Mieter oder wenn die Aufbewahrungsfrist abgelaufen ist."}</span></div>`}</section>`;}}
  const act=S.tenants.filter(t=>t.active);const past=S.tenants.filter(t=>!t.active);
  const floorOrd=u=>({"Erdgeschoss":0,"Obergeschoss":1,"Dachgeschoss":2}[u.floor]??3);
  const hints=u=>{const d=S.damages.filter(x=>x.unit===u.id&&x.status!=="erledigt").length;const a=(S.assign||[]).filter(x=>x.unit===u.id&&x.status==="offen");const over=a.filter(x=>daysUntil(x.due)<0).length;const m=S.messages.filter(x=>x.unit===u.id&&x.unread&&x.from==="tenant").length;
    return [d?`<span class="hint bad">${d} ${d>1?"Schäden":"Schaden"}</span>`:"",over?`<span class="hint bad">${over} überfällig</span>`:a.length?`<span class="hint">${a.length} Aufgabe${a.length>1?"n":""}</span>`:"",m?`<span class="hint warn">${m} Nachricht${m>1?"en":""}</span>`:""].join("")||'<span class="hint ok">alles ok</span>';};
  const tr=u=>{const t=tenantOf(u);if(!t)return `<div class="trow free" data-q="frei ${esc(u.name.toLowerCase())}"><span class="tlage"><b>${esc(short(u))}</b><span>${u.size} m² · ${u.rooms} Zi.</span></span><span class="tname muted">frei</span><span class="tmiete"></span><button type="button" class="mini" data-newfor="${u.id}">+ Mieter anlegen</button></div>`;
    const tc=(u.tenancies||[]).find(x=>x.tenant===t.id);
    return `<button type="button" class="trow" data-open="v-tenants|${t.id}" data-q="${esc((t.name+" "+u.name).toLowerCase())}"><span class="tlage"><b>${esc(short(u))}</b><span>${u.size} m² · ${u.rooms} Zi.</span></span><span class="tname"><b>${esc(t.name)}</b><span>seit ${tc?esc(fmtD(tc.from).slice(3)):"–"}</span></span><span class="tmiete">${u.lease?`<b>${eur(u.lease.cold)}</b><span>kalt</span>`:""}</span><span class="thint">${hints(u)}</span><span class="go">›</span></button>`;};
  const houseSec=h=>{const us=S.units.filter(u=>u.hnr===h).sort((a,b)=>floorOrd(a)-floorOrd(b)||a.name.localeCompare(b.name,"de"));const occ=us.filter(u=>u.tenant).length;const rent=us.reduce((s,u)=>s+(u.tenant&&u.lease?u.lease.cold:0),0);
    return `<section class="hsec" data-hsec="${esc(h)}"><div class="hhead"><div class="hstreet">${esc(street())} <b>${esc(h)}</b></div><div class="hmeta"><span><b>${occ}</b> von ${us.length} vermietet</span>${us.length-occ?`<span class="warnc"><b>${us.length-occ}</b> frei</span>`:""}<span><b>${eur(rent)}</b> kalt/Monat</span></div></div>
      <div class="ttable"><div class="thead"><span>Lage</span><span>Mieter</span><span>Miete</span><span>Hinweise</span><span></span></div>${us.map(tr).join("")}</div></section>`;};
  return `<h2>Personen</h2>${teamSummary()}<h3 style="margin:8px 0 0">Mieter</h3>
  <div class="kpis k3"><div class="kpi"><span class="l">Aktive Mieter</span><span class="v">${act.length}</span></div><div class="kpi"><span class="l">Freie Wohnungen</span><span class="v ${S.units.some(u=>!u.tenant)?"warn":"ok"}">${S.units.filter(u=>!u.tenant).length}</span></div><div class="kpi"><span class="l">Ehemalige</span><span class="v">${past.length}</span></div></div>
  <input id="tq" type="search" placeholder="Mieter oder Wohnung suchen" value="${esc(state.tq||"")}" autocomplete="off" class="bigsearch">
  ${houses().map(houseSec).join("")}
  ${past.length?`<section class="box"><h3>Ehemalige Mieter</h3><div class="slist">${past.map(t=>{const u=unitById(t.unit);return `<button type="button" class="srow" data-open="v-tenants|${t.id}"><span class="dot p-mute"></span><span class="sm"><b>${esc(t.name)}</b><span>${esc(street())} ${esc(u?.hnr||"")} · ${esc(short(u))} · ausgezogen ${fmtD(t.out||"")}</span></span>${delDue(t)&&delDue(t)<today()?`<span class="pill p-warn">löschen</span>`:`<span class="pill p-mute">ehemalig</span>`}<span class="go">›</span></button>`}).join("")}</div><p class="small muted" style="margin:0">Personendaten ehemaliger Mieter sind zu löschen, wenn keine Ansprüche mehr bestehen: in der Regel 3 Jahre nach Ende des Auszugsjahres (Verjährung, § 195 BGB). Buchungen im Finanzbereich bleiben für die Steuer erhalten.</p></section>`:""}`;
};

/* ---------- sign-in (Anmeldung) ---------- */
const ROLE_LABEL={owner:"Eigenheimbesitzer",landlord:"Vermieter / Hausverwaltung",tenant:"Mieter",janitor:"Hausmeister",eigner:"Eigentümer"};
const ROLE_CARDS=[["owner","Eigenheimbesitzer","Ich verwalte mein eigenes Haus: Pläne, Technik, Wartung, Verträge.","home"],["landlord","Vermieter / Hausverwaltung","Ich vermiete Wohnungen oder verwalte Häuser für andere.","units"],["tenant","Mieter","Ich wohne zur Miete und habe einen Einladungscode von meinem Vermieter.","flat"]];
const initials=n=>String(n||"?").replace(/^(Familie|Herr und Frau|Herr|Frau)\s+/,"").split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();
function authHtml(){
  const a=state.auth||(state.auth={role:null,mode:"login",err:"",busy:false});
  const logo=`<div class="alogo"><span class="logo big" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></span><b>Hauswerk</b></div>`;
  const err=a.err?`<div class="callout warnc" role="alert">${esc(a.err)}</div>`:"";
  const legal=`<p class="small muted" style="margin:0;text-align:center"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a> · <a href="agb.html">AGB</a> · <a href="vertrag.html">Verträge hier kündigen</a></p>`;
  const demo=`<details class="demo" ${BE.configured?"":"open"}><summary>Demo ohne Anmeldung ausprobieren</summary><div class="row">${[["owner","Eigenheim"],["landlord","Vermieter"],["janitor","Hausmeister"],["t1","Mieter: Familie Schmidt"],["t3","Mieter: Frau Weber"]].map(([k,l])=>`<button type="button" class="mini" data-ademo="${k}">${esc(l)}</button>`).join("")}</div><p class="small muted" style="margin:8px 0 0">Beispieldaten, die nur in diesem Browser bleiben.</p></details>`;
  if(a.mode==="newpw") return `<div class="acard">${logo}<h1>Neues Passwort</h1>${err}<form id="f-anewpw" class="aform"><label>Neues Passwort<input name="pw" type="password" required minlength="8" autocomplete="new-password" placeholder="mindestens 8 Zeichen"></label><button class="primary big" type="submit">Speichern</button></form></div>`;
  if(a.mode==="confirm") return `<div class="acard">${logo}<h1>Fast geschafft</h1><p style="margin:0">Wir haben dir eine E-Mail an <b>${esc(a.email||"")}</b> geschickt. Klick auf den Link darin, dann geht es hier weiter.</p><p class="small muted" style="margin:0">Keine E-Mail da? Schau im Spam-Ordner nach.</p><button type="button" class="linkbtn" data-aback>‹ Zurück zur Anmeldung</button></div>`;
  if(!BE.configured&&!a.role) return `<div class="acard">${logo}<h1>Willkommen</h1><p class="muted" style="margin:0">Diese Version läuft ohne Server. Du kannst Hauswerk als Demo ausprobieren.</p>${demo}${legal}</div>`;
  if(!a.role) return `<div class="acard">${logo}<h1>Willkommen</h1><p class="muted" style="margin:0">Wie nutzt du Hauswerk?</p>
    <div class="arole">${ROLE_CARDS.map(([k,t,d,i])=>`<button type="button" class="rolecard" data-arole="${k}"><span class="ric">${icon(i)}</span><span class="rtx"><b>${t}</b><span>${d}</span></span><span class="go">›</span></button>`).join("")}</div>
    <button type="button" class="linkbtn" data-arole="janitor">Hausmeister oder Wohnungseigentümer? Mit Code anmelden</button>${demo}${legal}</div>`;
  const back=`<button type="button" class="back" data-aback>‹ Andere Rolle wählen</button>`;
  const dis=a.busy?"disabled":"";
  const social=`<div class="social"><button type="button" class="sbtn" data-asocial="google" ${dis}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5z"/><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7C4.4 19.7 7.9 22 12 22z"/><path fill="#FBBC05" d="M6.2 13.6c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.3H2.7C2 8.7 1.6 10.3 1.6 12s.4 3.3 1.1 4.7l3.5-3.1z"/><path fill="#EA4335" d="M12 5.8c1.5 0 2.9.5 4 1.6l3-3C17.2 2.7 14.8 1.6 12 1.6 7.9 1.6 4.4 4 2.7 7.3l3.5 2.7C7 7.6 9.3 5.8 12 5.8z"/></svg>Mit Google fortfahren</button>${HW_APPLE?`<button type="button" class="sbtn" data-asocial="apple" ${dis}>Mit Apple fortfahren</button>`:""}</div><div class="or"><span>oder mit E-Mail</span></div>`;
  if(a.role==="tenant"||a.role==="janitor"){const ten=a.role==="tenant";
    return `<div class="acard">${back}${logo}<h1>${ten?"Als Mieter anmelden":"Mit Code anmelden"}</h1>
      <p class="muted" style="margin:0">${ten?"Den Einladungscode bekommst du von deinem Vermieter oder deiner Hausverwaltung.":"Den Code bekommst du von deiner Hausverwaltung, als Hausmeister oder als Wohnungseigentümer."}</p>${err}
      <form id="f-acode" class="aform"><label>Einladungscode<input name="code" required autocomplete="one-time-code" value="${esc(a.code||new URLSearchParams(location.search).get("code")||"")}" placeholder="${ten?"z. B. HW-4K7Q-9P2M":"z. B. HM-B3CK7"}" style="text-transform:uppercase;font-family:var(--mono);letter-spacing:.08em"></label>
        <label>Dein Name<input name="name" required autocomplete="name" placeholder="${ten?"z. B. Familie Neumann":"z. B. Thomas Becker"}"></label>
        <label>E-Mail<input name="email" type="email" required autocomplete="email" placeholder="name@beispiel.de"></label>
        <label>Passwort (beim ersten Mal festlegen)<input name="pw" type="password" required minlength="8" autocomplete="new-password" placeholder="mindestens 8 Zeichen"></label>
        <label class="chk"><input type="checkbox" name="ok" required> Ich akzeptiere die <a href="agb.html" target="_blank">Nutzungsbedingungen</a> und die <a href="datenschutz.html" target="_blank">Datenschutzerklärung</a>.</label>
        <button class="primary big" type="submit" ${dis}>${a.busy?"Einen Moment…":"Anmelden"}</button></form>
      <p class="small muted" style="margin:0">${ten?"Kein Code? Bitte deinen Vermieter, dich in Hauswerk einzuladen. Mieter können sich nicht selbst registrieren, damit niemand fremde Wohnungen sieht.":""}</p>${legal}</div>`;}
  const reg=a.mode==="register";const ll=a.role==="landlord";
  return `<div class="acard">${back}${logo}<h1>${reg?"Konto erstellen":"Anmelden"}</h1><p class="muted" style="margin:0">als <b>${esc(ROLE_LABEL[a.role])}</b></p>${err}${social}
    <form id="f-alogin" class="aform">${reg?`<label>${ll?"Name oder Firma":"Dein Name"}<input name="name" required autocomplete="${ll?"organization":"name"}" placeholder="${ll?"z. B. Hausverwaltung Müller":"z. B. Jan Muster"}"></label>`:""}
      <label>E-Mail<input name="email" type="email" required autocomplete="email" placeholder="name@beispiel.de" value="${esc(a.email||"")}"></label>
      <label>Passwort<input name="pw" type="password" required minlength="8" autocomplete="${reg?"new-password":"current-password"}" placeholder="${reg?"mindestens 8 Zeichen":""}"></label>
      ${reg?`<label class="chk"><input type="checkbox" name="ok" required> Ich akzeptiere die <a href="agb.html" target="_blank">Nutzungsbedingungen</a> und die <a href="datenschutz.html" target="_blank">Datenschutzerklärung</a>.</label>`:`<button type="button" class="linkbtn" style="align-self:flex-end" data-aforgot>Passwort vergessen?</button>`}
      <button class="primary big" type="submit" ${dis}>${a.busy?"Einen Moment…":reg?"Konto erstellen":"Anmelden"}</button></form>
    <p style="margin:0;text-align:center">${reg?"Schon ein Konto?":"Noch kein Konto?"} <button type="button" class="linkbtn" data-amode="${reg?"login":"register"}">${reg?"Anmelden":"Jetzt registrieren"}</button></p>${legal}</div>`;
}
const HW_APPLE=import.meta.env.VITE_APPLE_LOGIN==="1";
function signIn(role,name,email,tenantId){S.session={role,name,email,tenantId:tenantId||null,at:Date.now()};S.role=role;if(tenantId)S.tenantView=tenantId;state.auth=null;state.unit=null;state.only=null;save();location.hash="";render();scrollTo(0,0);}
const authErr=e=>{const m=String(e?.message||e||"");if(/Invalid login/i.test(m))return "E-Mail oder Passwort stimmt nicht.";if(/Email not confirmed/i.test(m))return "Bitte bestätige zuerst deine E-Mail-Adresse (Link in der E-Mail).";if(/already registered/i.test(m))return "Für diese E-Mail gibt es schon ein Konto. Bitte melde dich an.";if(/rate limit/i.test(m))return "Zu viele Versuche. Bitte warte kurz.";if(/Password/i.test(m)&&/6|8|short/i.test(m))return "Das Passwort ist zu kurz.";return m||"Das hat nicht geklappt.";};
async function busy(fn){state.auth.busy=true;state.auth.err="";render();try{await fn();}catch(e){console.error(e);if(state.auth){state.auth.err=authErr(e);}}finally{if(state.auth)state.auth.busy=false;render();}}
function wireAuth(){
  on("[data-arole]","click",(e,b)=>{state.auth={role:b.dataset.arole,mode:"login",err:""};localStorage.setItem("hw.intent",b.dataset.arole);render();});
  on("[data-aback]","click",()=>{state.auth={role:null,mode:"login",err:""};render();});
  on("[data-amode]","click",(e,b)=>{state.auth.mode=b.dataset.amode;state.auth.err="";render();});
  on("[data-aforgot]","click",()=>{const em=document.querySelector("#f-alogin [name=email]").value.trim();if(!em){state.auth.err="Trag zuerst deine E-Mail-Adresse ein.";render();return;}
    busy(async()=>{await BE.resetPassword(em);toast("Wir haben dir einen Link zum Zurücksetzen geschickt.");});});
  on("[data-asocial]","click",(e,b)=>busy(()=>BE.oauth(b.dataset.asocial)));
  on("[data-ademo]","click",(e,b)=>{const k=b.dataset.ademo;BE.startDemo();S=demo();S.demo=true;if(k.startsWith("t")){const t=tenantById(k);signIn("tenant",t.name,t.email,t.id);}else signIn(k,k==="owner"?"Jan (Demo)":k==="landlord"?"Hausverwaltung (Demo)":S.janitor.name,"demo@example.de");});
  on("#f-anewpw","submit",(e,f)=>{e.preventDefault();const d=fd(f);busy(async()=>{await BE.setNewPassword(d.pw);history.replaceState(null,"",location.pathname);state.auth=null;toast("Passwort geändert.");await enter();});});
  on("#f-alogin","submit",(e,f)=>{e.preventDefault();const d=fd(f);const reg=state.auth.mode==="register";
    busy(async()=>{if(reg){const r=await BE.signUp(d.email.trim(),d.pw,d.name.trim());if(r.confirm){state.auth={role:state.auth.role,mode:"confirm",email:d.email,err:""};return;}}else await BE.signIn(d.email.trim(),d.pw);
      state.auth=null;await enter();});});
  on("#f-acode","submit",(e,f)=>{e.preventDefault();const d=fd(f);const code=d.code.trim().toUpperCase();
    busy(async()=>{localStorage.setItem("hw.code",code);localStorage.setItem("hw.codename",d.name.trim());
      try{await BE.signIn(d.email.trim(),d.pw);}catch(err){if(!/Invalid login/i.test(err.message))throw err;const r=await BE.signUp(d.email.trim(),d.pw,d.name.trim());if(r.confirm){state.auth={role:state.auth.role,mode:"confirm",email:d.email,err:""};return;}}
      state.auth=null;await enter();});});
}
function accountHtml(){const s=S.session;const prev=S.role!==s.role||(s.role==="tenant"&&S.tenantView!==s.tenantId);
  return `<div class="acct"><span class="avatar">${esc(initials(s.name))}</span><span class="ainfo"><b>${esc(s.name)}</b><span>${esc(ROLE_LABEL[s.role])}</span></span></div>
  ${prev?`<div class="prevnote">Vorschau als ${esc(S.role==="tenant"?me()?.name:ROLE_LABEL[S.role])}<button type="button" class="mini" data-endprev>Zurück</button></div>`:""}
  <button type="button" class="ghost" data-logout style="color:var(--muted);justify-content:flex-start">Abmelden</button>`;}

/* ---------- handover protocol (Übergabeprotokoll) ---------- */
const PP_ITEMS=["Wände und Decke","Boden","Fenster","Türen","Heizkörper","Steckdosen und Schalter"];
const PP_EXTRA={"Bad":["Waschbecken, WC, Dusche/Wanne","Armaturen","Fliesen und Fugen"],"Küche":["Spüle und Armatur","Einbauküche und Geräte"]};
const PP_ROOMS=["Flur","Wohnzimmer","Küche","Bad","Schlafzimmer","Kinderzimmer","Balkon","Kellerabteil"];
const PP_KEYS=["Haustür","Wohnungstür","Briefkasten","Keller","Fahrradraum"];
function ppNew(u,kind){
  const t=tenantOf(u);
  const rooms=PP_ROOMS.filter(r=>r!=="Kinderzimmer"||u.rooms>=3).map(r=>({name:r,items:Object.fromEntries([...PP_ITEMS,...(PP_EXTRA[r]||[])].filter(x=>!(r==="Balkon"&&["Heizkörper","Türen"].includes(x))&&!(r==="Kellerabteil"&&["Heizkörper","Fenster","Steckdosen und Schalter"].includes(x))).map(x=>[x,{st:"",note:""}])),photos:[],note:""}));
  return {id:uid(),unit:u.id,kind:kind||(t?"Auszug":"Einzug"),date:today(),tenantName:t?t.name:"",present:"",
    meters:u.meters.map(m=>({id:m.id,type:m.type,no:m.no,unit:m.unit,value:"",photo:""})),
    keys:PP_KEYS.map(k=>({type:k,count:k==="Wohnungstür"||k==="Haustür"?2:1})),rooms,inventory:"",agreements:"",makeDamages:true,sign:{ll:"",tn:""},step:1,created:Date.now()};
}
const ppDefects=pp=>pp.rooms.flatMap(r=>Object.entries(r.items).filter(([k,v])=>v.st==="mangel").map(([k,v])=>({room:r.name,item:k,note:v.note})));
const ppStepNames=["Allgemein","Zähler","Schlüssel","Räume","Abschluss"];
V["v-pp"]=()=>{
  const pp=S.ppDraft;if(!pp)return `<p>Kein Protokoll in Arbeit.</p>`;
  const u=unitById(pp.unit);const st=pp.step;const defects=ppDefects(pp);
  const stepper=`<ol class="stepper">${ppStepNames.map((n,i)=>`<li class="${i+1===st?"cur":i+1<st?"done":""}"><button type="button" data-ppstep="${i+1}"><span>${i+1<st?"✓":i+1}</span>${n}</button></li>`).join("")}</ol>`;
  let body="";
  if(st===1) body=`<section class="box"><h3>Allgemein</h3><div class="fields">
    <label style="flex:1 1 200px">Art der Übergabe<select data-pp="kind"><option ${pp.kind==="Einzug"?"selected":""}>Einzug</option><option ${pp.kind==="Auszug"?"selected":""}>Auszug</option></select></label>
    <label style="flex:1 1 170px">Datum<input type="date" data-pp="date" value="${pp.date}"></label>
    <label style="flex:2 1 240px">Mieter<input data-pp="tenantName" value="${esc(pp.tenantName)}" placeholder="Name des Mieters"></label>
    <label style="flex:1 1 100%">Anwesend (außer Vermieter und Mieter)<input data-pp="present" value="${esc(pp.present)}" placeholder="z. B. Hausmeister Herr Becker als Zeuge"></label></div>
    <div class="pairs"><span>Wohnung</span><b>${esc(street())} ${esc(u.hnr)} · ${esc(short(u))}, ${u.size} m², ${u.rooms} Zimmer</b><span>Vermieter</span><b>Hausverwaltung (du)</b></div></section>`;
  if(st===2) body=`<section class="box"><h3>Zählerstände</h3><p class="small muted" style="margin:0">Stand eintragen und am besten den Zähler fotografieren. Die Stände gehen auch in die Zählerliste der Wohnung.</p>
    ${pp.meters.map((m,i)=>`<div class="ppm"><div><b>${esc(m.type)}</b><div class="small muted mono">${esc(m.no)}</div></div>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Stand (${esc(m.unit)})<input type="number" step="0.1" data-ppm="${i}" value="${esc(m.value)}" placeholder="z. B. ${num(u.meters[i]?.readings.at(-1)?.v||0,1)}"></label>
      <div class="ppphoto">${m.photo?`<img src="${esc(m.photo)}" alt="Zählerfoto">`:""}<label class="btn">${m.photo?"Neues Foto":"Foto"}<input type="file" accept="image/*" data-ppmphoto="${i}" hidden></label></div></div>`).join("")}</section>`;
  if(st===3) body=`<section class="box"><h3>Schlüssel</h3><div class="keys">${pp.keys.map((k,i)=>`<div class="keyrow"><span>${esc(k.type)}</span><div class="stepperbtn"><button type="button" data-ppkey="${i}|-1" aria-label="weniger">−</button><b>${k.count}</b><button type="button" data-ppkey="${i}|1" aria-label="mehr">+</button></div></div>`).join("")}</div>
    <div class="row"><input id="ppkeynew" placeholder="Weiterer Schlüssel, z. B. Garage" style="flex:1 1 200px"><button type="button" id="ppkeyadd">Hinzufügen</button></div>
    <p class="small muted" style="margin:0">Insgesamt ${pp.keys.reduce((s,k)=>s+k.count,0)} Schlüssel ${pp.kind==="Einzug"?"übergeben":"zurückgegeben"}.</p></section>`;
  if(st===4) body=pp.rooms.map((r,ri)=>`<section class="box"><div class="row spread"><h3>${esc(r.name)}</h3><span class="small muted">${Object.values(r.items).filter(v=>v.st).length}/${Object.keys(r.items).length} geprüft${Object.values(r.items).some(v=>v.st==="mangel")?' · <b style="color:var(--bad)">Mangel</b>':""}</span></div>
    <div class="row"><button type="button" class="mini" data-ppallok="${ri}">Alles in Ordnung</button><button type="button" class="mini ghost" data-pprm="${ri}" style="color:var(--muted)">Raum entfernen</button></div>
    ${Object.entries(r.items).map(([k,v])=>`<div class="chkrow"><span>${esc(k)}</span><div class="seg"><button type="button" data-ppi="${ri}|${esc(k)}|ok" aria-pressed="${v.st==="ok"}">In Ordnung</button><button type="button" data-ppi="${ri}|${esc(k)}|mangel" aria-pressed="${v.st==="mangel"}">Mangel</button></div>
      ${v.st==="mangel"?`<input class="ppnote" data-ppn="${ri}|${esc(k)}" value="${esc(v.note)}" placeholder="Was genau? z. B. Kratzer 20 cm neben Tür">`:""}</div>`).join("")}
    <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Bemerkung zum Raum<input data-pprnote="${ri}" value="${esc(r.note)}" placeholder="optional"></label>
    <div class="ppgallery">${r.photos.map((ph,pi)=>`<div class="ppthumb"><img src="${esc(ph)}" alt="Foto ${esc(r.name)}"><button type="button" data-ppdelph="${ri}|${pi}" aria-label="Foto entfernen">✕</button></div>`).join("")}<label class="ppadd">+ Fotos<input type="file" accept="image/*" multiple data-ppphotos="${ri}" hidden></label></div></section>`).join("")+
    `<section class="box"><div class="row"><input id="pproomnew" placeholder="Weiterer Raum, z. B. Gäste-WC" style="flex:1 1 200px"><button type="button" id="pproomadd">Raum hinzufügen</button></div></section>`;
  if(st===5) body=`<section class="box"><h3>Festgestellte Mängel (${defects.length})</h3>${defects.length?`<ul class="checks big">${defects.map(d=>`<li class="bad"><span>✕</span>${esc(d.room)}: ${esc(d.item)}${d.note?" – "+esc(d.note):""}</li>`).join("")}</ul>
      <label class="chk"><input type="checkbox" id="ppmkdmg" ${pp.makeDamages?"checked":""}> Mängel als Schaden-Meldungen anlegen</label>`:'<p class="muted" style="margin:0">Keine Mängel. Die Wohnung ist in ordnungsgemäßem Zustand.</p>'}
    <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Vereinbarungen (z. B. wer behebt was bis wann, Kaution)<textarea data-pp="agreements" rows="3" placeholder="z. B. Mieter lässt Bohrlöcher im Wohnzimmer bis 15.12. fachgerecht verschließen.">${esc(pp.agreements)}</textarea></label>
    <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Mitübergebenes Inventar<input data-pp="inventory" value="${esc(pp.inventory)}" placeholder="z. B. Einbauküche mit 4 Geräten, 4 Rauchmelder"></label></section>
    <section class="box"><h3>Unterschriften</h3><p class="small muted" style="margin:0">Mit dem Finger oder der Maus im Feld unterschreiben.</p>
    <div class="signs">${[["ll","Vermieter / Hausverwaltung"],["tn","Mieter: "+(pp.tenantName||"")]].map(([k,l])=>`<div class="sign"><span class="small">${esc(l)}</span><canvas data-sign="${k}" width="600" height="200" aria-label="Unterschrift ${esc(l)}"></canvas><div class="row spread"><span class="small muted">${pp.sign[k]?"unterschrieben":"noch offen"}</span><button type="button" class="mini" data-signclr="${k}">Löschen</button></div></div>`).join("")}</div></section>`;
  const nav=`<div class="ppnav">${st>1?`<button type="button" data-ppstep="${st-1}">‹ Zurück</button>`:'<button type="button" id="ppcancel" class="ghost">Verwerfen</button>'}<span class="small muted">Schritt ${st} von 5 · wird automatisch gespeichert</span>${st<5?`<button type="button" class="primary" data-ppstep="${st+1}">Weiter ›</button>`:`<button type="button" class="primary" id="ppfinish">Protokoll abschließen</button>`}</div>`;
  return `<div><div class="eyebrow">${esc(street())} ${esc(u.hnr)} · ${esc(short(u))}</div><h2>Übergabeprotokoll ${esc(pp.kind)}</h2></div>${stepper}${body}${nav}`;
};
function ppView(pp,forTenant){
  const u=unitById(pp.unit);const defects=ppDefects(pp);
  return `<div class="row spread"><span class="pill p-ok">abgeschlossen ${esc(fmtT(pp.done))}</span><button type="button" data-print>Als PDF speichern</button></div>
  <div class="pairs"><span>Art</span><b>${esc(pp.kind)}</b><span>Datum</span><b>${fmtD(pp.date)}</b><span>Wohnung</span><b>${esc(street())} ${esc(u?.hnr||"")} · ${esc(short(u))}</b><span>Mieter</span><b>${esc(pp.tenantName)}</b>${pp.present?`<span>Anwesend</span><b>${esc(pp.present)}</b>`:""}</div>
  <h3>Zählerstände</h3><div class="ftbl"><table class="keep"><thead><tr><th>Zähler</th><th>Nummer</th><th>Stand</th></tr></thead><tbody>${pp.meters.map(m=>`<tr><td>${esc(m.type)}</td><td class="mono">${esc(m.no)}</td><td>${m.value?num(m.value,1)+" "+esc(m.unit):"–"}${m.photo?` <button type="button" class="mini" data-ppimg="${esc(m.photo)}">Foto</button>`:""}</td></tr>`).join("")}</tbody></table></div>
  <h3>Schlüssel</h3><p style="margin:0">${pp.keys.filter(k=>k.count>0).map(k=>`${k.count}× ${esc(k.type)}`).join(", ")} (insgesamt ${pp.keys.reduce((s,k)=>s+k.count,0)})</p>
  <h3>Räume</h3>${pp.rooms.map(r=>`<div class="pproom"><b>${esc(r.name)}</b><div class="small">${Object.entries(r.items).map(([k,v])=>`<span class="${v.st==="mangel"?"bad":""}">${v.st==="mangel"?"✕":v.st==="ok"?"✓":"–"} ${esc(k)}${v.note?": "+esc(v.note):""}</span>`).join(" · ")}</div>${r.note?`<div class="small muted">${esc(r.note)}</div>`:""}${r.photos.length?`<div class="ppgallery">${r.photos.map(ph=>`<button type="button" class="ppthumb" data-ppimg="${esc(ph)}"><img src="${esc(ph)}" alt="Foto ${esc(r.name)}"></button>`).join("")}</div>`:""}</div>`).join("")}
  <h3>Mängel (${defects.length})</h3>${defects.length?`<ul class="checks">${defects.map(d=>`<li class="bad"><span>✕</span>${esc(d.room)}: ${esc(d.item)}${d.note?" – "+esc(d.note):""}</li>`).join("")}</ul>`:'<p style="margin:0">Keine Mängel festgestellt.</p>'}
  ${pp.agreements?`<h3>Vereinbarungen</h3><p style="margin:0">${esc(pp.agreements)}</p>`:""}${pp.inventory?`<h3>Inventar</h3><p style="margin:0">${esc(pp.inventory)}</p>`:""}
  <h3>Unterschriften</h3><div class="signs">${[["ll","Vermieter / Hausverwaltung"],["tn","Mieter"]].map(([k,l])=>`<div class="sign"><span class="small">${esc(l)}</span>${pp.sign[k]?`<img src="${esc(pp.sign[k])}" alt="Unterschrift ${esc(l)}">`:'<span class="muted small">nicht unterschrieben</span>'}</div>`).join("")}</div>`;
}
V["v-ppview"]=()=>{const pp=(S.protocols||[]).find(x=>x.id===state.ppv);if(!pp)return "<p>Protokoll nicht gefunden.</p>";
  return `<button type="button" class="back" data-ppback>‹ Zurück</button><div><div class="eyebrow">Übergabeprotokoll</div><h2>${esc(pp.kind)} ${esc(pp.tenantName)}</h2></div><section class="box report">${ppView(pp,S.role==="tenant")}</section>`;};
function wirePP(){
  const pp=S.ppDraft;const sv=()=>{save();};
  on("[data-ppstart]","click",(e,b)=>{const [uidd,kind]=b.dataset.ppstart.split("|");if(S.ppDraft&&S.ppDraft.unit===uidd){location.hash="v-pp";return;}S.ppDraft=ppNew(unitById(uidd),kind||"");save();location.hash="v-pp";});
  on("[data-ppopen]","click",(e,b)=>{state.ppv=b.dataset.ppopen;state.ppret=location.hash;location.hash=S.role==="tenant"?"t-ppview":"v-ppview";});
  on("[data-ppback]","click",()=>{history.length>1?history.back():(location.hash=S.role==="tenant"?"t-flat":"v-units");});
  on("[data-ppimg]","click",(e,b)=>{$("#viewer-img").src=b.dataset.ppimg;$("#viewer-t").textContent="Foto";$("#viewer").hidden=false;});
  if(!pp||route()!=="v-pp")return;
  on("[data-ppstep]","click",(e,b)=>{pp.step=Number(b.dataset.ppstep);sv();render();scrollTo(0,0);});
  on("[data-pp]","input",(e,el)=>{pp[el.dataset.pp]=el.value;sv();});
  on("[data-pp]","change",(e,el)=>{pp[el.dataset.pp]=el.value;sv();if(el.dataset.pp==="kind")render();});
  on("[data-ppm]","input",(e,el)=>{pp.meters[Number(el.dataset.ppm)].value=el.value;sv();});
  on("[data-ppmphoto]","change",async(e,el)=>{const f=el.files[0];if(!f)return;pp.meters[Number(el.dataset.ppmphoto)].photo=await toData(f);sv();render();});
  on("[data-ppkey]","click",(e,b)=>{const [i,d]=b.dataset.ppkey.split("|").map(Number);pp.keys[i].count=Math.max(0,pp.keys[i].count+d);sv();render();});
  on("#ppkeyadd","click",()=>{const v=$("#ppkeynew").value.trim();if(!v)return;pp.keys.push({type:v,count:1});sv();render();});
  on("[data-ppi]","click",(e,b)=>{const [ri,k,v]=b.dataset.ppi.split("|");const it=pp.rooms[Number(ri)].items[k];it.st=it.st===v?"":v;sv();render();
    if(v==="mangel")setTimeout(()=>document.querySelector(`[data-ppn="${ri}|${CSS.escape(k)}"]`)?.focus(),0);});
  on("[data-ppn]","input",(e,el)=>{const [ri,k]=el.dataset.ppn.split("|");pp.rooms[Number(ri)].items[k].note=el.value;sv();});
  on("[data-pprnote]","input",(e,el)=>{pp.rooms[Number(el.dataset.pprnote)].note=el.value;sv();});
  on("[data-ppallok]","click",(e,b)=>{const r=pp.rooms[Number(b.dataset.ppallok)];Object.values(r.items).forEach(v=>{if(!v.st)v.st="ok";});sv();render();});
  on("[data-pprm]","click",(e,b)=>{const i=Number(b.dataset.pprm);const before=JSON.stringify(pp.rooms);pp.rooms.splice(i,1);sv();render();toast("Raum entfernt.",()=>{pp.rooms=JSON.parse(before);sv();render();});});
  on("#pproomadd","click",()=>{const v=$("#pproomnew").value.trim();if(!v)return;pp.rooms.push({name:v,items:Object.fromEntries(PP_ITEMS.map(x=>[x,{st:"",note:""}])),photos:[],note:""});sv();render();});
  on("[data-ppphotos]","change",async(e,el)=>{const r=pp.rooms[Number(el.dataset.ppphotos)];for(const f of Array.from(el.files).slice(0,8))r.photos.push(await toData(f));sv();render();});
  on("[data-ppdelph]","click",(e,b)=>{const [ri,pi]=b.dataset.ppdelph.split("|").map(Number);pp.rooms[ri].photos.splice(pi,1);sv();render();});
  on("#ppmkdmg","change",(e,c)=>{pp.makeDamages=c.checked;sv();});
  on("#ppcancel","click",(e,b)=>{if(b.dataset.sure){const u=pp.unit;S.ppDraft=null;save();state.unit=u;state.unitTab="uebergabe";location.hash="v-units";}else{b.dataset.sure="1";b.textContent="Wirklich verwerfen?";}});
  document.querySelectorAll("canvas[data-sign]").forEach(cv=>{const k=cv.dataset.sign;const g=cv.getContext("2d");g.lineWidth=3;g.lineCap="round";g.strokeStyle="#1d1d1f";
    if(pp.sign[k]){const im=new Image();im.onload=()=>g.drawImage(im,0,0);im.src=pp.sign[k];}
    let drawing=false;const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
    cv.addEventListener("pointerdown",e=>{drawing=true;cv.setPointerCapture(e.pointerId);const [x,y]=pos(e);g.beginPath();g.moveTo(x,y);});
    cv.addEventListener("pointermove",e=>{if(!drawing)return;const [x,y]=pos(e);g.lineTo(x,y);g.stroke();});
    const end=()=>{if(!drawing)return;drawing=false;pp.sign[k]=cv.toDataURL("image/png");sv();const st=cv.parentElement.querySelector(".muted");if(st)st.textContent="unterschrieben";};
    cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);});
  on("[data-signclr]","click",(e,b)=>{pp.sign[b.dataset.signclr]="";sv();render();});
  on("#ppfinish","click",()=>{
    const missing=[];if(!pp.tenantName.trim())missing.push("Name des Mieters (Schritt 1)");if(!pp.sign.ll)missing.push("Unterschrift Vermieter");if(!pp.sign.tn)missing.push("Unterschrift Mieter");
    const open=pp.rooms.reduce((s,r)=>s+Object.values(r.items).filter(v=>!v.st).length,0);
    if(missing.length){toast("Noch offen: "+missing.join(", "));return;}
    const u=unitById(pp.unit);const defects=ppDefects(pp);const done={...pp,done:Date.now(),unchecked:open};delete done.step;
    change(()=>{S.protocols=S.protocols||[];S.protocols.unshift(done);
      pp.meters.forEach(m=>{const mm=u.meters.find(x=>x.id===m.id);if(mm&&Number(m.value))mm.readings.push({d:pp.date,v:Number(m.value),by:"Übergabe "+pp.kind});});
      S.unitLog.unshift({id:uid(),unit:u.id,date:pp.date,kind:"Übergabe",title:`Übergabeprotokoll ${pp.kind} ${pp.tenantName}`,text:`${defects.length?defects.length+" Mängel":"Keine Mängel"}, ${pp.keys.reduce((s,k)=>s+k.count,0)} Schlüssel, ${pp.rooms.reduce((s,r)=>s+r.photos.length,0)} Fotos.`,by:"Vermieter",pp:done.id});
      u.docs.push({t:`Übergabeprotokoll ${pp.kind} ${pp.tenantName}`,d:pp.date,scope:"tenancy",pp:done.id});
      if(pp.makeDamages&&pp.kind==="Einzug"||pp.makeDamages&&pp.kind==="Auszug")defects.forEach(d=>S.damages.unshift({id:uid(),unit:u.id,title:`${d.room}: ${d.item}`,desc:`Aus Übergabeprotokoll ${pp.kind} vom ${fmtD(pp.date)}${d.note?": "+d.note:""}`,area:d.room==="Bad"?"Bad":d.room==="Küche"?"Küche":"Sonstiges",urgency:"normal",status:"gemeldet",at:Date.now(),craft:"",photo:"",fromPP:done.id,log:[{s:"gemeldet",at:Date.now()}]}));
      S.ppDraft=null;});
    state.ppv=done.id;location.hash="v-ppview";toast(`Protokoll abgeschlossen${open?` (${open} Punkte nicht geprüft)`:""}. Der Mieter bekommt eine Kopie.`);});
}
async function toData(file){const b=await shrink(file,900);return await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b);});}

/* ---------- life record (Lebensakte) ---------- */
const KIND_ICON={"Reparatur":"craft","Modernisierung":"units","Renovierung":"units","Übergabe":"flat","Prüfung":"check","Zähler":"meter","Schaden":"damage","Aufgabe":"check","Bericht":"units","Dokument":"units","Wartung":"bell"};
function tenancyAt(u,date){return (u.tenancies||[]).find(t=>date>=t.from&&(!t.to||date<=t.to))}
function lifeEvents(u){
  const ev=[];const dt=ts=>iso(new Date(ts));
  (S.unitLog||[]).filter(e=>e.unit===u.id).forEach(e=>ev.push({date:e.date,kind:e.kind,title:e.title,text:e.text,by:e.by,personal:e.kind==="Übergabe",ref:e.pp?"pp|"+e.pp:"log|"+e.id}));
  S.damages.filter(d=>d.unit===u.id).forEach(d=>ev.push({date:dt(d.at),kind:"Schaden",title:d.title,text:d.desc,status:d.status,by:"",personal:false,ref:"dmg|"+d.id}));
  (S.assign||[]).filter(a=>a.unit===u.id&&a.status==="erledigt"&&a.result).forEach(a=>{const bad=a.items.filter((_,i)=>a.result.checks[i]==="mangel").length;ev.push({date:dt(a.result.at),kind:"Prüfung",title:a.title,text:bad?bad+" Mangel gemeldet":"Alle Punkte in Ordnung",by:"",personal:false,ref:"task|"+a.id});});
  (S.reports||[]).filter(r=>r.share&&(r.share===u.id||r.share==="h:"+u.hnr)).forEach(r=>ev.push({date:dt(r.at),kind:"Bericht",title:r.title,text:r.text,by:"Hausmeister",personal:false,ref:"rep|"+r.id}));
  u.meters.forEach(m=>m.readings.filter(r=>r.by&&r.by!=="Ablesung").forEach(r=>ev.push({date:r.d,kind:"Zähler",title:`${m.type}: ${num(r.v,1)} ${m.unit}`,text:"Zählerstand gemeldet",by:"",personal:false,ref:"meter|"+m.id})));
  u.docs.forEach((d,i)=>{if(!d.pp)ev.push({date:d.d,kind:"Dokument",title:d.t,text:"",by:"",personal:d.scope==="tenancy",ref:"doc|"+u.id+":"+i});});
  (u.tenancies||[]).forEach(t=>ev.forEach(e=>{if(!e.tn){const tt=e.date>=t.from&&(!t.to||e.date<=t.to)?t:null;if(tt)e.tn=tt.name;}}));
  ev.forEach(e=>{if(e.kind==="Übergabe"){const own=(u.tenancies||[]).find(t=>e.title.endsWith(t.name));if(own)e.tn=own.name;}});
  return ev.sort((a,b)=>b.date.localeCompare(a.date));
}
function lifeHtml(u,forTenant){
  const myT=forTenant?(u.tenancies||[]).find(t=>t.tenant===S.tenantView):null;
  let ev=lifeEvents(u);
  if(forTenant&&myT){ev=ev.filter(e=>e.personal?e.tn===myT.name:(e.date>=myT.from||!["Dokument","Zähler","Prüfung"].includes(e.kind)));}
  const f=state.lf||"";if(!forTenant&&f) ev=ev.filter(e=>e.tn===f||(!e.tn&&f==="__none"));
  const years=[...new Set(ev.map(e=>e.date.slice(0,4)))];
  return `${!forTenant?`<div class="row spread"><div class="seg tabs">${[["","Alle"],...(u.tenancies||[]).map(t=>[t.name,t.name])].map(([k,l])=>`<button type="button" data-lf="${esc(k)}" aria-pressed="${f===k}">${esc(l)}</button>`).join("")}</div><button type="button" data-print>Akte als PDF</button></div>
    <div class="tenancybar">${(u.tenancies||[]).map(t=>`<div class="tcy ${t.to?"":"now"}"><b>${esc(t.name)}</b><span>${fmtD(t.from)} bis ${t.to?fmtD(t.to):"heute"}</span>${t.lease?`<span>${eur(t.lease.cold)} kalt</span>`:""}</div>`).join("")||'<p class="small muted">Noch kein Mietverhältnis.</p>'}</div>`:
    `<p class="small muted" style="margin:0">Alles, was in deiner Wohnung gemacht wurde. Vor deinem Einzug siehst du nur Reparaturen und Arbeiten, keine Daten deiner Vormieter.</p>`}
  <div class="timeline">${years.map(y=>`<div class="tyear">${y}</div>${ev.filter(e=>e.date.startsWith(y)).map(e=>{const before=forTenant&&myT&&e.date<myT.from;return `<div class="tev click" data-life="${esc(e.ref||"")}" data-before="${before?1:0}" tabindex="0" role="button"><span class="tic">${icon(KIND_ICON[e.kind]||"units")}</span><div><div class="row" style="gap:6px"><span class="pill p-mute">${esc(e.kind)}</span><span class="small muted">${fmtD(e.date)}</span>${e.status?`<span class="pill ${statusCls(e.status)}">${esc(e.status)}</span>`:""}${before?'<span class="pill p-mute">vor deinem Einzug</span>':""}</div><div class="t">${esc(e.title)}</div>${e.text?`<div class="d clamp">${esc(e.text)}</div>`:""}${!forTenant&&(e.tn||e.by)?`<div class="d">${e.tn?"Mietzeit: "+esc(e.tn):""}${e.tn&&e.by?" · ":""}${e.by?esc(e.by):""}</div>`:""}</div><span class="go">›</span></div>`}).join("")}`).join("")||'<p class="muted">Noch keine Einträge.</p>'}</div>`;
}

/* ---------- assigned tasks ---------- */
function dueTxt(a){const d=daysUntil(a.due);return d<0?`${-d} Tage überfällig`:d===0?"heute fällig":`fällig in ${d} Tagen`}
function dueCls(a){if(a.status==="erledigt")return "p-ok";const d=daysUntil(a.due);return d<0?"p-bad":d<=3?"p-warn":"p-mute"}
function resultHtml(a){if(!a.result)return "";const r=a.result;const bad=a.items.filter((_,i)=>r.checks[i]==="mangel");
  return `<div class="result"><div class="small muted">Erledigt am ${esc(fmtT(r.at))} von ${esc(a.to==="janitor"?S.janitor.name:tenantOf(unitById(a.unit))?.name||"")}${r.min?` · ${r.min} Min.`:""}${r.material?` · Material: ${esc(r.material)}`:""}</div>
    <ul class="checks">${a.items.map((it,i)=>`<li class="${r.checks[i]==="mangel"?"bad":"ok"}"><span>${r.checks[i]==="mangel"?"✕":"✓"}</span>${esc(it)}</li>`).join("")}</ul>
    ${r.text?`<p style="margin:0">„${esc(r.text)}“</p>`:""}${r.photo?`<button type="button" class="dphoto" data-aphoto="${a.id}"><img src="${esc(r.photo)}" alt="Nachweisfoto"></button>`:""}
    ${bad.length?linkedDmgHtml(dmgOf(a),S.role==="landlord"):""}</div>`}
function whoTxt(a){const u=unitById(a.unit);return a.to==="janitor"?`Hausmeister ${S.janitor.name}`:`${tenantOf(u)?.name||""} · ${u?u.name:""}`}
function allReports(){
  const t=(S.assign||[]).filter(a=>a.status==="erledigt"&&a.result).map(a=>{const bad=a.items.filter((_,i)=>a.result.checks[i]==="mangel").length;return {key:"a:"+a.id,at:a.result.at,title:a.title,who:whoTxt(a),hnr:unitById(a.unit)?.hnr||"",bad,min:a.result.min||0,photo:!!a.result.photo,kind:"Aufgabe",unseen:!a.seen}});
  const r=(S.reports||[]).filter(x=>!(S.assign||[]).some(a=>a.result&&a.title===x.title&&Math.abs(a.result.at-x.at)<5000)).map(x=>({key:"r:"+x.id,at:x.at,title:x.title,who:`Hausmeister ${S.janitor.name}`,hnr:"",bad:/^Mangel/.test(x.text)?1:0,min:x.min||0,photo:!!x.photo,kind:x.kind}));
  return [...t,...r].sort((a,b)=>b.at-a.at);
}
function reportDetail(key){
  const [k,id]=key.split(":");
  if(k==="a"){const a=S.assign.find(x=>x.id===id);if(!a)return "";const r=a.result;const bad=a.items.filter((_,i)=>r.checks[i]==="mangel");const dmg=dmgOf(a);
    return `<section class="box report"><div class="row spread"><button type="button" class="back" data-repclose>‹ Alle Berichte</button><span class="pill ${bad.length?"p-warn":"p-ok"}">${bad.length?bad.length+" Mangel":"alles in Ordnung"}</span></div>
      <div><div class="eyebrow">Bericht · ${esc(REPEAT[a.repeat]||"einmalig")}</div><h2 style="font-size:1.7rem">${esc(a.title)}</h2></div>
      <div class="pairs"><span>Erledigt von</span><b>${esc(a.to==="janitor"?"Hausmeister "+S.janitor.name:tenantOf(unitById(a.unit))?.name||"")}</b>${a.unit?`<span>Wohnung</span><b>${esc(street())} ${esc(unitById(a.unit)?.hnr)} · ${esc(short(unitById(a.unit)))}</b>`:""}<span>Erledigt am</span><b>${esc(fmtT(r.at))}</b><span>Fällig war</span><b>${fmtD(a.due)}${D(iso(new Date(r.at)))>D(a.due)?' <span class="pill p-warn">verspätet</span>':' <span class="pill p-ok">pünktlich</span>'}</b>${r.min?`<span>Zeitaufwand</span><b>${r.min} Minuten</b>`:""}${r.material?`<span>Material</span><b>${esc(r.material)}</b>`:""}</div>
      <h3>Checkliste</h3><ul class="checks big">${a.items.map((it,i)=>`<li class="${r.checks[i]==="mangel"?"bad":"ok"}"><span>${r.checks[i]==="mangel"?"✕":"✓"}</span>${esc(it)}<em>${r.checks[i]==="mangel"?"Mangel":"in Ordnung"}</em></li>`).join("")}</ul>
      ${r.text?`<h3>Bemerkung</h3><p style="margin:0">„${esc(r.text)}“</p>`:""}
      ${r.photo?`<h3>Foto</h3><button type="button" class="dphoto" data-aphoto="${a.id}" style="max-width:320px"><img src="${esc(r.photo)}" alt="Foto zum Bericht"></button>`:'<p class="small muted" style="margin:0">Kein Foto angehängt.</p>'}
      ${linkedDmgHtml(dmg,true)}
      ${a.note?`<p class="small muted" style="margin:0">Dein Hinweis an den Mieter war: ${esc(a.note)}</p>`:""}
      <div class="row">${a.unit?(a.shared?'<span class="pill p-ok">An den Mieter gesendet</span>':`<button type="button" class="primary" data-share="a:${a.id}">Bericht an Mieter senden</button>`):""}<button type="button" data-print>Als PDF speichern</button><button type="button" data-repmsg="${a.unit||""}" ${a.unit?"":"hidden"}>Nachricht an Mieter</button></div></section>`;}
  const x=(S.reports||[]).find(r=>r.id===id);if(!x)return "";
  return `<section class="box report"><div class="row spread"><button type="button" class="back" data-repclose>‹ Alle Berichte</button><span class="pill p-mute">${esc(x.kind)}</span></div>
    <div><div class="eyebrow">Bericht vom Hausmeister</div><h2 style="font-size:1.7rem">${esc(x.title)}</h2></div>
    <div class="pairs"><span>Von</span><b>${esc(S.janitor.name)}, ${esc(S.janitor.company)}</b><span>Datum</span><b>${esc(fmtT(x.at))}</b>${x.min?`<span>Zeitaufwand</span><b>${x.min} Minuten</b>`:""}${x.material?`<span>Material</span><b>${esc(x.material)}</b>`:""}</div>
    <h3>Was wurde gemacht</h3><p style="margin:0">${esc(x.text)}</p>
    ${x.photo?`<button type="button" class="dphoto" data-rphoto="${x.id}" style="max-width:320px"><img src="${esc(x.photo)}" alt="Foto zum Bericht"></button>`:""}
    <div class="row">${x.share?`<span class="pill p-ok">Gesendet an ${x.share.startsWith("h:")?"alle Mieter in Nr. "+esc(x.share.slice(2)):esc(tenantOf(unitById(x.share))?.name||"")}</span>`:`<select id="share-to" aria-label="An wen senden" style="width:auto">${houses().map(h=>`<option value="h:${esc(h)}">Alle Mieter in Nr. ${esc(h)}</option>`).join("")}${unitOptions(false)}</select><button type="button" class="primary" data-share="r:${x.id}">An Mieter senden</button>`}<button type="button" data-print>Als PDF speichern</button></div></section>`;
}
V["v-tasks"]=()=>{
  const all=S.assign||[];const open=all.filter(a=>a.status==="offen").sort((a,b)=>a.due.localeCompare(b.due));const reps=allReports();
  const unseen=reps.filter(r=>r.unseen).length;const tab=state.vt||"offen";
  const tplNames=Object.keys(TASK_TPL);const tpl=TASK_TPL[state.tpl||tplNames[0]];
  const tabs=`<div class="seg tabs bigtabs" role="tablist"><button type="button" data-vt="offen" aria-pressed="${tab==="offen"}">Offen <small>${open.length}</small></button><button type="button" data-vt="berichte" aria-pressed="${tab==="berichte"}">Erledigt & Berichte <small>${reps.length}</small>${unseen?` <span class="badge">${unseen} neu</span>`:""}</button><button type="button" data-vt="neu" aria-pressed="${tab==="neu"}">+ Neue Aufgabe</button></div>`;
  let body="";
  const oid=onlyFor("v-tasks");const oneA=oid&&all.find(a=>a.id===oid);
  if(oneA&&oneA.status==="offen"){const a=oneA;const u=unitById(a.unit);
    return `${backBar("Alle Aufgaben")}<div><div class="eyebrow">Aufgabe · ${esc(REPEAT[a.repeat]||"einmalig")}${a.rot?" · reihum":""}</div><h2>${esc(a.title)}</h2></div>
    <section class="box" data-focus="${a.id}"><div class="row spread"><span class="pill ${dueCls(a)}">${esc(dueTxt(a))}</span><span class="small muted">zugewiesen am ${esc(fmtT(a.at))}</span></div>
      <div class="pairs"><span>Zuständig</span><b>${a.to==="janitor"?"Hausmeister "+esc(S.janitor.name):esc(tenantOf(u)?.name||"")}</b>${u?`<span>Wohnung</span><b>${esc(street())} ${esc(u.hnr)} · ${esc(short(u))}</b>`:""}<span>Fällig bis</span><b>${fmtD(a.due)}</b><span>Foto</span><b>${a.proof?"erwünscht (freiwillig)":"nicht nötig"}</b></div>
      ${a.note?`<div class="callout">${esc(a.note)}</div>`:""}
      ${prevHtml(a,true)}
      <h3>Checkliste</h3><ul class="checks pend big">${a.items.map(it=>`<li><span>○</span>${esc(it)}</li>`).join("")}</ul>
      <form class="add" id="f-due" data-id="${a.id}" style="border-top:1px solid var(--line)"><label style="flex:0 1 200px">Frist ändern<input name="due" type="date" value="${a.due}" required></label><button type="submit">Frist speichern</button></form>
      <div class="row"><button type="button" class="primary" data-remind="${a.id}">Erinnern</button>${a.unit?`<button type="button" data-repmsg="${a.unit}">Nachricht an Mieter</button>`:""}<button type="button" class="ghost" data-adel="${a.id}">Zurückziehen</button></div></section>`;}
  if(tab==="offen") body=open.map(a=>`<section class="box" data-focus="${a.id}"><div class="row spread"><div><h3>${esc(a.title)}</h3><div class="small muted">${a.to==="janitor"?`<span class="pill p-mute">Hausmeister</span> ${esc(S.janitor.name)}`:esc(whoTxt(a))} · ${esc(REPEAT[a.repeat]||"einmalig")}${a.rot?" · reihum":""}</div></div><span class="pill ${dueCls(a)}">${esc(dueTxt(a))}</span></div>
    ${a.note?`<p class="small" style="margin:0">${esc(a.note)}</p>`:""}<ul class="checks pend">${a.items.map(it=>`<li><span>○</span>${esc(it)}</li>`).join("")}</ul><div class="row"><button type="button" data-remind="${a.id}">Erinnern</button><button type="button" class="ghost" data-adel="${a.id}">Zurückziehen</button></div></section>`).join("")||'<section class="box"><p class="muted" style="margin:0">Keine offenen Aufgaben.</p></section>';
  if(tab==="berichte"){
    if(state.rep) body=reportDetail(state.rep);
    else body=`<section class="box"><div class="row spread"><h3>Alle Berichte</h3><span class="small muted">Antippen öffnet den ganzen Bericht</span></div>
      <div class="ftbl"><table class="keep reptbl"><thead><tr><th class="c-dt">Datum</th><th>Aufgabe</th><th>Wer</th><th class="c-res">Ergebnis</th></tr></thead><tbody>
      ${reps.map(r=>`<tr data-rep="${r.key}" tabindex="0" class="${r.unseen?"newrow":""}"><td class="c-dt">${esc(fmtD(iso(new Date(r.at))).slice(0,6))}</td><td><b>${esc(r.title)}</b>${r.unseen?' <span class="badge">neu</span>':""}<br><span class="small muted">${esc(r.kind)}${r.min?" · "+r.min+" Min.":""}${r.photo?" · mit Foto":""}</span></td><td>${esc(r.who)}</td><td class="c-res"><span class="pill ${r.bad?"p-warn":"p-ok"}">${r.bad?r.bad+" Mangel":"in Ordnung"}</span></td></tr>`).join("")||'<tr><td colspan="4" class="muted">Noch keine Berichte.</td></tr>'}
      </tbody></table></div></section>`;
  }
  if(tab==="neu") body=`<section class="box"><h3>Neue Aufgabe zuweisen</h3>
    <div class="seg tabs">${tplNames.map(n=>`<button type="button" data-tpl="${esc(n)}" aria-pressed="${(state.tpl||tplNames[0])===n}">${esc(n)}</button>`).join("")}</div>
    <form class="add" id="f-assign" style="border:0;padding:0">
      <label style="flex:2 1 240px">Aufgabe<input name="title" required value="${esc(state.tpl&&state.tpl!=="Sonstiges"?state.tpl:state.tpl==="Sonstiges"?"":tplNames[0])}" placeholder="z. B. Dachbodenfenster schließen"></label>
      <label style="flex:1 1 200px">Wer?<select name="unit"><option value="__janitor" ${state.taskFor==="__janitor"?"selected":""}>Hausmeister (${esc(S.janitor.name)})</option><option value="__all">Alle Wohnungen (alle Häuser)</option><option value="__rot">Reihum (jede Runde eine andere)</option>${unitOptions(true).replace(state.taskFor&&state.taskFor!=="__janitor"?`value="${state.taskFor}"`:"\u0000",m=>m+" selected")}</select></label>
      <label style="flex:0 1 170px">Fällig bis<input name="due" type="date" required value="${addDays(today(),14)}"></label>
      <label style="flex:0 1 170px">Wiederholen<select name="repeat">${Object.entries(REPEAT).map(([k,v])=>`<option value="${k}" ${Number(k)===tpl.repeat?"selected":""}>${v}</option>`).join("")}</select></label>
      <label style="flex:1 1 100%">Checkliste (eine Zeile pro Punkt)<textarea name="items" rows="${Math.max(3,tpl.items.length)}" placeholder="Was soll geprüft werden?">${esc(tpl.items.join("\n"))}</textarea></label>
      <label style="flex:1 1 100%">Hinweis an den Mieter (optional)<input name="note" placeholder="z. B. Schlüssel für den Heizraum liegt im Briefkasten"></label>
      <label class="chk"><input type="checkbox" name="proof" ${tpl.proof?"checked":""}> Foto erwünscht (freiwillig für den Mieter)</label>
      <button class="primary" type="submit">Zuweisen</button></form></section>`;
  return `<h2>Aufgaben</h2>
  <div class="kpis"><button type="button" class="kpi kbtn" data-sheet="ll-open"><span class="l">Offen</span><span class="v">${open.length}</span><span class="s">Aufgaben anzeigen <span class="go">›</span></span></button>
  <button type="button" class="kpi kbtn" data-sheet="ll-over"><span class="l">Überfällig</span><span class="v ${open.some(a=>daysUntil(a.due)<0)?"bad":"ok"}">${open.filter(a=>daysUntil(a.due)<0).length}</span><span class="s">Aufgaben anzeigen <span class="go">›</span></span></button>
  <button type="button" class="kpi kbtn" data-vt="berichte"><span class="l">Erledigt & Berichte</span><span class="v ok">${reps.length}</span><span class="s">${unseen?unseen+" neu":"alle gelesen"}</span></button></div>
  ${tabs}${body}
  ${tab!=="berichte"?'<p class="small muted" style="margin:0">Rauchmelder: In Thüringen müssen laut Bauordnung die Bewohner die Betriebsbereitschaft sicherstellen, außer der Eigentümer übernimmt das selbst. Mit Hauswerk ist dokumentiert, dass geprüft wurde.</p>':""}`;
};
V["t-tasks"]=()=>{
  const u=myUnit();const mine=(S.assign||[]).filter(a=>a.unit===u.id).sort((a,b)=>(a.status==="erledigt")-(b.status==="erledigt")||a.due.localeCompare(b.due));
  return `<h2>Aufgaben</h2>${mine.map(a=>`<section class="box"><div class="row spread"><h3>${esc(a.title)}</h3><span class="pill ${dueCls(a)}">${a.status==="erledigt"?"erledigt":esc(dueTxt(a))}</span></div>
    <div class="small muted">vom Vermieter · ${esc(REPEAT[a.repeat]||"einmalig")} · bis ${fmtD(a.due)}</div>
    ${a.note?`<div class="callout">${esc(a.note)}</div>`:""}
    ${a.status==="erledigt"?resultHtml(a):`${prevHtml(a,false)}<form class="taskform" data-aform="${a.id}">
      ${a.items.map((it,i)=>`<div class="chkrow"><span>${esc(it)}</span><div class="seg"><button type="button" data-ck="${a.id}|${i}|ok" aria-pressed="${state.ck?.[a.id]?.[i]==="ok"}">In Ordnung</button><button type="button" data-ck="${a.id}|${i}|mangel" aria-pressed="${state.ck?.[a.id]?.[i]==="mangel"}">Mangel</button></div></div>`).join("")}
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Bemerkung (optional)<input name="text" placeholder="z. B. Melder im Flur piept leise"></label>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">${a.proof?"Foto (optional, vom Vermieter erwünscht)":"Foto (optional)"}<input name="photo" type="file" accept="image/*"></label>
      <span class="small err" data-aerr="${a.id}" hidden>Bitte jeden Punkt mit „In Ordnung“ oder „Mangel“ beantworten.</span>
      <button class="primary" type="submit">Erledigt melden</button></form>`}</section>`).join("")||'<section class="box"><p class="muted" style="margin:0">Keine Aufgaben. Wenn dein Vermieter dir etwas zuweist, erscheint es hier.</p></section>'}`;
};

/* ---------- janitor (Hausmeister) ---------- */
const jOpen=()=>[...(S.assign||[]).filter(a=>a.to==="janitor"&&a.status==="offen").map(a=>({k:"task",a,due:a.due})),...S.damages.filter(d=>d.craft==="janitor"&&d.status!=="erledigt").map(d=>({k:"dmg",d,due:addDays(iso(new Date(d.at)),d.urgency==="dringend"?1:7)}))].sort((x,y)=>x.due.localeCompare(y.due));
function reportsList(n){const r=[...(S.reports||[])].sort((a,b)=>b.at-a.at).slice(0,n);return `<div class="list">${r.map(x=>`<div class="item" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="pill p-mute">${esc(x.kind)}</span><div><div class="t">${esc(x.title)}</div><div class="d">${esc(x.text)}${x.material?" · Material: "+esc(x.material):""}</div>${x.photo?`<button type="button" class="dphoto" data-rphoto="${x.id}" style="max-width:140px;margin-top:6px"><img src="${esc(x.photo)}" alt="Foto zum Bericht"></button>`:""}</div><span class="small muted" style="text-align:right">${esc(fmtT(x.at))}<br>${x.min?x.min+" Min.":""}</span></div>`).join("")||'<p class="muted small">Noch keine Berichte.</p>'}</div>`}
V["h-start"]=()=>{
  const o=jOpen();const over=o.filter(x=>daysUntil(x.due)<0).length;const mins=(S.reports||[]).filter(r=>Date.now()-r.at<30*864e5).reduce((s,r)=>s+(r.min||0),0);
  return `<div><div class="eyebrow">${esc([S.house.name,S.house.city].filter(Boolean).join(", "))}</div><h2>Hallo ${esc(S.janitor.name)}</h2></div>
  <div class="kpis"><button type="button" class="kpi kbtn" data-sheet="j-open"><span class="l">Offen</span><span class="v ${o.length?"warn":"ok"}">${o.length}</span><span class="s">Aufgaben und Schäden <span class="go">›</span></span></button>
  <button type="button" class="kpi kbtn" data-sheet="j-over"><span class="l">Überfällig</span><span class="v ${over?"bad":"ok"}">${over}</span><span class="s">bitte zuerst <span class="go">›</span></span></button>
  <div class="kpi"><span class="l">Letzte 30 Tage</span><span class="v">${num(mins/60,1)} h</span><span class="s">${(S.reports||[]).filter(r=>Date.now()-r.at<30*864e5).length} Berichte</span></div></div>
  <section class="box"><div class="row spread"><h3>Als Nächstes</h3><a class="btn" href="#h-tasks">Alle</a></div><div class="list">${o.slice(0,5).map(x=>`<div class="item clickable" data-open="h-tasks|${(x.a||x.d).id}" tabindex="0" role="button"><span class="dot ${daysUntil(x.due)<0?"p-bad":daysUntil(x.due)<=2?"p-warn":"p-mute"}"></span><div><div class="t">${esc(x.k==="task"?x.a.title:x.d.title)}</div><div class="d">${x.k==="task"?"Aufgabe vom Vermieter":"Schaden · "+esc(unitById(x.d.unit)?.name)+" · "+esc(x.d.area)}</div></div><span class="pill ${daysUntil(x.due)<0?"p-bad":"p-mute"}">${daysUntil(x.due)<0?(-daysUntil(x.due))+" T. über":"bis "+esc(fmtD(x.due).slice(0,6))}</span></div>`).join("")||'<p class="muted small">Alles erledigt.</p>'}</div></section>
  <section class="box"><div class="row spread"><h3>Letzte Berichte</h3><a class="btn primary" href="#h-report">Bericht schreiben</a></div>${reportsList(3)}</section>`;
};
V["h-tasks"]=()=>{
  const oid=onlyFor("h-tasks");let o=jOpen();const one=oid&&o.find(x=>(x.a||x.d).id===oid);if(one)o=[one];
  return `${one?backBar("Alle offenen Aufgaben"):""}<h2>${one?"Aufgabe":"Offene Aufgaben"}</h2>${o.map(x=>x.k==="task"?(()=>{const a=x.a;return `<section class="box"><div class="row spread"><h3>${esc(a.title)}</h3><span class="pill ${dueCls(a)}">${esc(dueTxt(a))}</span></div>
    ${a.note?`<div class="callout">${esc(a.note)}</div>`:""}
    ${prevHtml(a,false)}<form class="taskform" data-aform="${a.id}">${a.items.map((it,i)=>`<div class="chkrow"><span>${esc(it)}</span><div class="seg"><button type="button" data-ck="${a.id}|${i}|ok" aria-pressed="${state.ck?.[a.id]?.[i]==="ok"}">In Ordnung</button><button type="button" data-ck="${a.id}|${i}|mangel" aria-pressed="${state.ck?.[a.id]?.[i]==="mangel"}">Mangel</button></div></div>`).join("")}
      <div class="fields"><label style="flex:0 1 140px">Zeit (Minuten)<input name="min" type="number" min="0" step="5" required placeholder="30"></label><label style="flex:1 1 200px">Material (optional)<input name="material" placeholder="z. B. 2× Leuchtmittel"></label></div>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Bericht<input name="text" placeholder="Was wurde gemacht oder festgestellt?"></label>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">${a.proof?"Foto (optional, vom Vermieter erwünscht)":"Foto (optional)"}<input name="photo" type="file" accept="image/*"></label>
      <span class="small err" data-aerr="${a.id}" hidden>Bitte jeden Punkt mit „In Ordnung“ oder „Mangel“ beantworten.</span>
      <button class="primary" type="submit">Erledigt und berichten</button></form></section>`})()
    :(()=>{const d=x.d;const u=unitById(d.unit);return `<section class="box"><div class="row spread"><div><h3>${esc(d.title)}</h3><div class="small muted">Schaden · ${esc(u?.name)} · ${esc(tenantOf(u)?.name||"")} · ${esc(d.area)}</div></div><span class="pill ${d.urgency==="dringend"?"p-bad":"p-warn"}">${esc(d.status)}</span></div>
      <p style="margin:0">${esc(d.desc)}</p>${d.photo?`<button type="button" class="dphoto" data-photo="${d.id}"><img src="${esc(d.photo)}" alt="Foto vom Schaden"></button>`:""}
      <form class="taskform" data-dform="${d.id}"><div class="fields"><label style="flex:0 1 140px">Zeit (Minuten)<input name="min" type="number" min="0" step="5" required placeholder="30"></label><label style="flex:1 1 200px">Material (optional)<input name="material"></label></div>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Bericht<input name="text" required placeholder="z. B. Röhre getauscht, Starter ersetzt"></label>
      <label class="small muted" style="display:flex;flex-direction:column;gap:4px">Foto (optional)<input name="photo" type="file" accept="image/*"></label>
      <div class="row"><button class="primary" type="submit" name="res" value="done">Behoben</button><button type="submit" name="res" value="craft">Braucht Handwerker</button></div></form></section>`})()).join("")||'<section class="box"><p class="muted" style="margin:0">Keine offenen Aufgaben.</p></section>'}`;
};
V["h-report"]=()=>`<h2>Berichte</h2>
  <section class="box"><h3>Neuer Bericht</h3><form class="add" id="f-report" style="border:0;padding:0">
    <label style="flex:0 1 180px">Art<select name="kind"><option>Rundgang</option><option>Einsatz</option><option>Beobachtung</option><option>Wartung</option></select></label>
    <label style="flex:2 1 260px">Titel<input name="title" required placeholder="z. B. Rundgang Dezember"></label>
    <label style="flex:0 1 140px">Zeit (Minuten)<input name="min" type="number" min="0" step="5" placeholder="30"></label>
    <label style="flex:1 1 100%">Was wurde gemacht oder festgestellt?<textarea name="text" rows="3" required></textarea></label>
    <label style="flex:1 1 200px">Material (optional)<input name="material"></label>
    <label style="flex:1 1 200px">Foto (optional)<input name="photo" type="file" accept="image/*"></label>
    <button class="primary" type="submit">Bericht senden</button></form></section>
  <section class="box"><h3>Verlauf</h3>${reportsList(50)}</section>`;
V["h-house"]=()=>{const E=S.emerg;return `<h2>Hausinfos</h2>
  <section class="box"><h3>Störungsnummern</h3><div class="list">${E.utilities.map(u=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(u.kind)}</div><div class="d">${esc(u.org)}</div></div>${tel(u.phone)}</div>`).join("")}</div></section>
  <section class="box"><h3>Handwerker mit Notdienst</h3><div class="list">${S.crafts.filter(c=>c.emergency).map(c=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(c.trade)}</div><div class="d">${esc(c.company)}</div></div>${tel(c.emergency)}</div>`).join("")}</div></section>
  ${wasteView(false).replace("<h2>Müllabfuhr</h2>","")}`;};

/* ---------- emergency services ---------- */
const ago=ts=>{const m=Math.round((Date.now()-ts)/6e4);return m<60?`vor ${Math.max(1,m)} Min.`:m<1440?`vor ${Math.round(m/60)} Std.`:`vor ${Math.round(m/1440)} Tagen`};
const tel=p=>`<a class="telbtn" href="tel:${esc(String(p).replace(/\s/g,""))}">${esc(p)}</a>`;
V["v-sos"]=()=>{
  const E=S.emerg;const own=S.role==="owner";const AD=own?S.home:S.house;const crafts=S.crafts.filter(c=>c.emergency);
  return `<div class="row spread"><div><div class="eyebrow">${esc([AD.name,AD.city].filter(Boolean).join(", "))}</div><h2>Notdienste</h2></div><div class="row"></div></div>
  <section class="box sosbox"><h3>Notruf</h3><div class="sosgrid">${E.general.map(g=>`<div class="sos"><span>${esc(g.label)}</span>${tel(g.phone)}</div>`).join("")}</div></section>
  <section class="box"><div class="row spread"><h3>Störungsnummern der Versorger</h3>${S.demo?'<span class="pill p-ok">echt, für 99887 Georgenthal geprüft</span>':""}</div>
    <div class="ftbl"><table class="keep emtbl"><thead><tr><th>Bereich</th><th>Zuständig</th><th>Telefon</th>${own?"":'<th class="c-vis">Mieter</th>'}</tr></thead><tbody>
    ${E.utilities.map(u=>`<tr><td><b>${esc(u.kind)}</b></td><td>${esc(u.org)}<br><span class="small muted">${esc(u.src||"")}</span></td><td>${tel(u.phone)}</td>${own?`<td><button type="button" class="ghost mini" data-utildel="${u.id}">Löschen</button></td>`:`<td class="c-vis"><input type="checkbox" data-uvis="${u.id}" ${u.tenant?"checked":""} aria-label="Für Mieter sichtbar"></td>`}</tr>`).join("")||`<tr><td colspan="4" class="muted">Noch keine Nummern. Die Störungsnummern stehen auf der Rechnung oder der Website deines Strom-, Gas- und Wasserversorgers.</td></tr>`}</tbody></table></div>${S.role==="landlord"||S.role==="owner"?`<details><summary>Nummer hinzufügen</summary><form class="add" id="f-utilnew" style="border:0;padding:8px 0 0"><label style="flex:1 1 140px">Bereich<select name="kind"><option>Strom</option><option>Gas</option><option>Wasser</option><option>Abwasser</option><option>Fernwärme</option><option>Aufzug</option><option>Sonstiges</option></select></label><label style="flex:2 1 200px">Zuständig<input name="org" required placeholder="z. B. Stadtwerke"></label><label style="flex:1 1 160px">Telefon<input name="phone" type="tel" required></label><label style="flex:2 1 200px">Hinweis<input name="src" placeholder="z. B. 24 h erreichbar"></label><button class="primary" type="submit">Speichern</button></form></details>`:""}</section>
  <section class="box"><div class="row spread"><h3>Notdienste deiner Handwerker</h3>${S.demo?'<span class="pill p-mute">Beispielbetriebe</span>':""}</div>
    <div class="ftbl"><table class="keep emtbl"><thead><tr><th>Gewerk</th><th>Betrieb</th><th>Erreichbar</th>${own?"":'<th class="c-vis">Mieter</th>'}</tr></thead><tbody>
    ${crafts.map(c=>{const a=E.avail[c.id];return `<tr><td><b>${esc(c.trade)}</b></td><td>${esc(c.company)}<br>${tel(c.emergency)}</td><td>${a?`<span class="pill ${a.now?"p-ok":"p-warn"}">${a.now?"jetzt erreichbar":"nicht erreichbar"}</span><br><span class="small muted">${esc(a.until)} · ${esc(ago(a.upd))}</span>`:'<span class="small muted">Notdienstnummer anrufen</span>'}</td>${own?"":`<td class="c-vis"><input type="checkbox" data-cvis="${c.id}" ${E.tenantCraft[c.id]?"checked":""} aria-label="Für Mieter sichtbar"></td>`}</tr>`}).join("")}</tbody></table></div>
    ${S.demo?'<p class="small muted" style="margin:0">Die Erreichbarkeit ist im Beispiel ausgedacht. Bei deinen eigenen Handwerkern steht hier die Notdienstnummer aus deiner Handwerkerliste.</p>':""}</section>
  ${E.market.length?`<section class="box ad"><div class="row spread"><h3>Notdienste in der Nähe</h3><span class="pill p-mute">Anzeige</span></div>${E.market.map(m=>`<div class="craft"><div><div class="t">${esc(m.company)}</div><div class="small muted">${esc(m.trade)} · ${esc(m.dist)} · ${esc(m.until)}</div></div><div class="cphones">${tel(m.phone)}</div><span></span></div>`).join("")}</section>`:""}
  <section class="box"><h3>Was tun bei …</h3><div class="steps2">${E.steps.map(st=>{const c=st.trade?crafts.find(x=>x.trade===st.trade):null;const u=st.util?E.utilities.find(x=>x.kind===st.util):null;return `<details><summary><b>${esc(st.t)}</b></summary><p>${esc(st.d)}</p>${c?`<p>${esc(c.company)}: ${tel(c.emergency)}</p>`:""}${u?`<p>Störung ${esc(u.kind)}: ${tel(u.phone)}</p>`:""}</details>`}).join("")}</div>
    ${own?"":'<p class="small muted" style="margin:0">Diese Anleitungen sehen auch die Mieter, zusammen mit den freigegebenen Nummern.</p>'}</section>
  <section class="box"><h3>Änderungen</h3><div class="list">${E.changes.map(c=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div class="t">${esc(c.text)}</div><span class="small muted">${esc(ago(c.at))}</span></div>`).join("")}</div></section>`;
};

/* ---------- owner (Eigenheim) views ---------- */
const H_=()=>S.home;
function tState(t){const next=t.last?addDays(t.last,Math.round(t.months*30.44)):today();const d=daysUntil(next);return {next,d,cls:d<0?"bad":d<=30?"warn":"ok",txt:d<0?`${-d} Tage überfällig`:d===0?"heute":d<=30?`in ${d} Tagen`:`in ${Math.round(d/30)} Mon.`}}
const PERY={"jährlich":1,"monatlich":12,"vierteljährlich":4,"halbjährlich":2};
const noticeBy=c=>c.until&&c.notice?addDays(c.until,-Math.round(c.notice*30.44)):"";
V["o-start"]=()=>{
  const h=H_();const ts=h.tasks.map(t=>({t,s:tState(t)})).sort((a,b)=>a.s.d-b.s.d);const over=ts.filter(x=>x.s.d<0).length,soon=ts.filter(x=>x.s.d>=0&&x.s.d<=30).length;
  const nsoon=h.contracts.filter(c=>{const n=noticeBy(c);return n&&daysUntil(n)>=0&&daysUntil(n)<=60}).length;
  const score=Math.max(0,Math.min(100,100-over*12-soon*3-nsoon*4));const tone=score>=85?"ok":score>=60?"warn":"bad";const need=over+nsoon;const C=2*Math.PI*56;
  const wd=wasteDates(2,h.waste)[0];const year=h.contracts.reduce((s,c)=>s+c.premium*(PERY[c.pay]||1),0);
  return `<div><div class="eyebrow">${esc(new Date().toLocaleDateString("de-DE",{weekday:"long",day:"numeric",month:"long"}))}</div><h2>${esc(h.name)}</h2></div>
  <section class="hero"><div class="ring" role="img" aria-label="Haus-Score ${score}"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="56" fill="none" stroke="var(--fill)" stroke-width="12"/><circle class="v" cx="66" cy="66" r="56" fill="none" stroke="var(--${tone})" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-score/100)).toFixed(1)}"/></svg><div class="n"><b>${score}</b><span>Haus-Score</span></div></div>
    <div><p class="msg">${need===0?"Alles im grünen Bereich.":need===1?"Eine Sache braucht dich.":need+" Dinge brauchen dich."}</p><p>${[over?over+" Wartung"+(over>1?"en":"")+" überfällig":"",nsoon?nsoon+" Kündigungsfrist läuft bald ab":"",soon?soon+" in den nächsten 30 Tagen":""].filter(Boolean).join(" · ")||"Keine Fristen offen."}</p><div class="row"><a class="btn primary" href="#o-tasks">Aufgaben ansehen</a><button type="button" data-akte>Hausakte als PDF</button></div><p class="small muted" style="margin:0">Der Haus-Score startet bei 100 und sinkt für überfällige Wartungen, bald fällige Aufgaben und nahe Kündigungsfristen.</p></div></section>
  <div class="kpis">
    <div class="kpi"><span class="l">Baujahr / Fläche</span><span class="v">${h.built}</span><span class="s">${h.size} m² Wohnfläche</span></div>
    <div class="kpi"><span class="l">Verträge / Jahr</span><span class="v">${eur(year)}</span><span class="s">${h.contracts.length} Verträge</span></div>
    <div class="kpi"><span class="l">Stromkreise</span><span class="v">${h.circuits.filter(c=>!c.fi).length}</span><span class="s">in ${new Set(h.circuits.map(c=>c.area)).size} Bereichen</span></div>
    <div class="kpi"><span class="l">Nächste Abfuhr</span><span class="v" style="font-size:1.4rem">${wd?esc(wd.type):"–"}</span><span class="s">${wd?esc(fmtDay(wd.date)):""}</span></div>
  </div>
  <section class="box"><h3>Als Nächstes</h3><div class="list">${ts.slice(0,5).map(({t,s})=>`<div class="item"><span class="dot p-${s.cls}"></span><div><div class="t">${esc(t.title)}</div><div class="d">fällig ${fmtD(s.next)}</div></div><span class="pill p-${s.cls}">${esc(s.txt)}</span></div>`).join("")}</div></section>`;
};
V["o-strom"]=()=>{
  const h=H_();const areas=[...new Set(h.circuits.map(c=>c.area))];
  return `<h2>Stromkreise</h2>${areas.map(a=>{const rows=h.circuits.filter(c=>c.area===a).sort((x,y)=>(x.fi?0:1)-(y.fi?0:1)||x.no.localeCompare(y.no,"de",{numeric:true}));
    return `<section class="box"><div class="ghead"><h3>${esc(a)}</h3><span class="muted small">${rows.length} Einträge</span></div><div class="ftbl"><table class="keep"><thead><tr><th class="c-no">Nr.</th><th class="c-rt">Typ</th><th>Stromkreis</th><th class="c-fi">FI</th></tr></thead><tbody>
    ${rows.map(c=>`<tr class="${c.fi?"isfi":""}"><td class="c-no">${esc(c.no)}</td><td class="c-rt">${esc(c.rating)}</td><td>${c.fi?'<span class="pill p-warn">FI-Schalter</span> ':""}${esc(c.label)}</td><td class="c-fi">${c.fi?"":esc(c.parent||"–")}</td></tr>`).join("")}</tbody></table></div></section>`}).join("")}
  <section class="box">${circuitForm(true)}</section>`;
};
V["o-plans"]=()=>{
  const h=H_();const kinds=["Grundriss","Elektroplan","Abwasserplan","Leitungsplan","Lageplan","Sonstiges"];
  return `<h2>Hauspläne</h2>
  <div class="plangrid">${[...h.plans].sort((x,y)=>kinds.indexOf(x.kind)-kinds.indexOf(y.kind)).map(p=>`<article class="plan"><button type="button" class="pimg" data-plan="${p.id}" aria-label="${esc(p.title)} ansehen">${p.img?`<img src="${esc(p.img)}" alt="">`:planSketch(p.kind)}</button><div class="pbody"><span class="pill p-mute" style="align-self:flex-start">${esc(p.kind)}</span><b>${esc(p.title)}</b>${p.marks.length?`<ul class="marks">${p.marks.map(m=>`<li>${esc(m)}</li>`).join("")}</ul>`:""}</div></article>`).join("")}</div>
  <section class="box"><h3>Plan hinzufügen</h3><form class="add" id="f-oplan" style="border:0;padding:0"><label style="flex:2 1 220px">Titel<input name="title" required placeholder="z. B. Abwasserplan Keller"></label><label style="flex:1 1 170px">Art<select name="kind">${kinds.map(k=>`<option>${k}</option>`).join("")}</select></label><label style="flex:2 1 220px">Wichtige Stellen (durch Komma)<input name="marks" placeholder="z. B. Revisionsöffnung Waschküche"></label><label style="flex:1 1 100%">Bild<input name="file" type="file" accept="image/*"></label><button class="primary" type="submit">Speichern</button></form></section>`;
};
function planSketch(k){
  const st='fill="none" stroke="currentColor" stroke-width="2"';
  const body=k==="Abwasserplan"?`<rect x="20" y="20" width="160" height="90" ${st}/><path d="M40 90H150V125" ${st} stroke-dasharray="6 4"/><circle cx="150" cy="128" r="7" ${st}/><path d="M70 90V60M120 90V50" ${st} stroke-dasharray="6 4"/>`
   :k==="Elektroplan"?`<rect x="20" y="20" width="160" height="100" ${st}/><path d="M40 40h20v20H40zM100 70l-8 14h10l-6 14" ${st}/><path d="M60 50H140V100" ${st} stroke-dasharray="3 3"/>`
   :k==="Leitungsplan"?`<rect x="20" y="20" width="160" height="100" ${st}/><path d="M30 110H90V40H170" ${st}/><circle cx="90" cy="110" r="5" ${st}/>`
   :k==="Lageplan"?`<rect x="60" y="40" width="80" height="55" ${st}/><path d="M10 125H190M100 95V125" ${st}/><path d="M20 30l15 10" ${st}/>`
   :`<rect x="20" y="20" width="160" height="100" ${st}/><path d="M90 20V70H20M90 70H180M130 70V120" ${st}/><path d="M90 45a14 14 0 0 1 14 14" ${st}/>`;
  return `<svg viewBox="0 0 200 140" aria-hidden="true">${body}</svg>`;
}
V["o-tasks"]=()=>{
  const h=H_();const ts=h.tasks.map(t=>({t,s:tState(t)})).sort((a,b)=>a.s.d-b.s.d);
  return `<h2>Wartung</h2><section class="box"><div class="list">${ts.map(({t,s})=>{const c=S.crafts.find(x=>x.id===t.craft);return `<div class="item"><span class="dot p-${s.cls}"></span><div><div class="t">${esc(t.title)} <span class="small muted">· ${esc(t.cat)}</span></div><div class="d">alle ${t.months} Monate · fällig ${fmtD(s.next)}${c?" · "+esc(c.company)+" "+esc(c.phone):""}</div></div><div class="row"><span class="pill p-${s.cls}">${esc(s.txt)}</span><button type="button" data-odone="${t.id}">Erledigt</button></div></div>`}).join("")}</div><div class="row"><button type="button" data-ics="tasks">In Kalender übernehmen</button><span class="small muted">mit allen Fälligkeiten und Kündigungsfristen</span></div></section>
  <section class="box"><h3>Aufgabe hinzufügen</h3><form class="add" id="f-otask" style="border:0;padding:0"><label style="flex:2 1 220px">Aufgabe<input name="title" required placeholder="z. B. Dachfenster abdichten"></label><label style="flex:1 1 150px">Bereich<select name="cat">${["Außen","Heizung","Elektrik","Abwasser","Wasser","Sicherheit","Dach","Garten"].map(c=>`<option>${c}</option>`).join("")}</select></label><label style="flex:0 1 120px">Alle … Monate<input name="months" type="number" min="1" value="12"></label><label style="flex:1 1 200px">Handwerker<select name="craft"><option value="">keiner</option>${S.crafts.map(c=>`<option value="${c.id}">${esc(c.trade)}: ${esc(c.company)}</option>`).join("")}</select></label><button class="primary" type="submit">Hinzufügen</button></form></section>`;
};
V["o-meter"]=()=>{const h=H_();const sel=h.meters.find(m=>m.id===state.meterId)||h.meters[0];
  return `<h2>Zähler</h2><section class="box">${meterForms(h.meters)}</section>
  ${sel?`<section class="box"><div class="row spread"><h3>Verbrauch</h3><div class="seg">${h.meters.map(m=>`<button type="button" data-tm="${m.id}" aria-pressed="${m.id===sel.id}">${esc(m.type)}</button>`).join("")}</div></div>${chart(sel)}</section>`:'<section class="box"><p class="muted" style="margin:0">Noch keine Zähler. Leg oben deinen ersten Zähler an.</p></section>'}`;};
V["o-docs"]=()=>{const h=H_();const year=h.contracts.reduce((s,c)=>s+c.premium*(PERY[c.pay]||1),0);
  return `<h2>Verträge</h2><div class="kpis"><div class="kpi"><span class="l">Summe pro Jahr</span><span class="v">${eur(year)}</span><span class="s">${eur(year/12)} im Monat</span></div></div>
  <section class="box"><div class="tbl"><table><thead><tr><th>Vertrag</th><th>Anbieter</th><th class="num">Beitrag</th><th>Nächste Zahlung</th><th>Kündigen bis</th></tr></thead><tbody>
  ${h.contracts.map(c=>{const n=noticeBy(c);const nd=n?daysUntil(n):null;const dd=daysUntil(c.due);return `<tr><td><b>${esc(c.kind)}</b></td><td>${esc(c.provider)}<br><span class="small muted mono">${esc(c.no)}</span></td><td class="num">${eur(c.premium)}<br><span class="small muted">${esc(c.pay)}</span></td><td><span class="pill ${dd<=14?"p-bad":dd<=45?"p-warn":"p-ok"}">${fmtD(c.due)}</span></td><td>${n?`<span class="pill ${nd<=30?"p-bad":nd<=90?"p-warn":"p-ok"}">${fmtD(n)}</span>`:"–"}</td></tr>`}).join("")}
  </tbody></table></div></section><section class="box"><details><summary>Vertrag hinzufügen</summary><form class="add" id="f-contractnew" style="border:0;padding:8px 0 0"><label style="flex:2 1 200px">Vertrag<input name="kind" required placeholder="z. B. Wohngebäudeversicherung"></label><label style="flex:2 1 200px">Anbieter<input name="provider" required></label><label style="flex:1 1 140px">Vertragsnummer<input name="no"></label><label style="flex:0 1 120px">Beitrag €<input name="premium" inputmode="decimal" required></label><label style="flex:0 1 150px">Zahlweise<select name="pay"><option>monatlich</option><option>vierteljährlich</option><option>halbjährlich</option><option>jährlich</option></select></label><label style="flex:0 1 160px">Nächste Zahlung<input name="due" type="date"></label><label style="flex:0 1 160px">Läuft bis<input name="until" type="date"></label><label style="flex:0 1 140px">Kündigungsfrist (Monate)<input name="notice" type="number" min="0" value="3"></label><button class="primary" type="submit">Speichern</button></form></details></section>${taxSection()}`;};
V["o-waste"]=()=>wasteView(true,H_().waste);
V["o-craft"]=()=>V["v-craft"]();
V["o-sos"]=()=>V["v-sos"]();

/* ---------- tenant views ---------- */
V["t-start"]=()=>{
  const t=me(),u=myUnit();if(!t||!u) return "<p>Kein Zugang.</p>";
  const cw=cleaningWeeks(6,u.hnr);const mine=cw.flatMap(w=>w.slots.filter(s=>s.unit===u.id).map(s=>({...s,wk:w.wk,kw:w.kw})));const nowS=cw[0]?.slots.find(s=>s.unit===u.id);
  const wd=wasteDates(2)[0];const myD=S.damages.filter(d=>d.unit===u.id&&d.status!=="erledigt");const unread=S.messages.filter(m=>m.unit===u.id&&m.from==="landlord"&&m.unreadT).length;
  const incoming=S.cleaning.swaps.filter(s=>s.status==="offen"&&s.to===u.id);
  const myTasks=(S.assign||[]).filter(a=>a.unit===u.id&&a.status==="offen").sort((a,b)=>a.due.localeCompare(b.due));
  return `<div><div class="eyebrow">${esc(street())} ${esc(u.hnr)}, ${esc(S.house.city)} · ${esc(short(u))}</div><h2>Hallo ${esc(t.name)}</h2></div>
  ${incoming.map(s=>`<section class="box callbox"><b>${esc(unitById(s.from)?.name)} fragt:</b> Können wir die Reinigung tauschen? Du übernimmst KW ${weekNo(s.wk)}, dafür übernimmt ${esc(unitById(s.from)?.name)} deine KW ${weekNo(s.wk2)}.<div class="row"><button type="button" class="primary" data-swapok="${s.id}">Annehmen</button><button type="button" data-swapno="${s.id}">Ablehnen</button></div></section>`).join("")}
  <div class="tiles">
    ${myTasks.length?`<section class="tile hot"><span class="ti">${icon("check")}</span><b>${myTasks.length===1?"Eine Aufgabe für dich":myTasks.length+" Aufgaben für dich"}</b><span>${esc(myTasks[0].title)}, ${esc(dueTxt(myTasks[0]))}</span><a class="btn primary" href="#t-tasks">Ansehen</a></section>`:""}
    <section class="tile ${nowS&&!nowS.done&&!myTasks.length?"hot":""}"><span class="ti">${icon("clean")}</span><b>${nowS?(nowS.done?"Reinigung erledigt":"Diese Woche bist du dran"):"Diese Woche frei"}</b><span>${nowS?esc(nowS.area):mine[0]?`Nächstes Mal: KW ${mine[0].kw}, ${esc(mine[0].area)}`:""}</span>${nowS&&!nowS.done?`<button type="button" class="primary" data-cdone="${nowS.key}">Erledigt</button>`:""}</section>
    <section class="tile"><span class="ti">${icon("waste")}</span><b>${wd?(daysUntil(wd.date)<=1?(daysUntil(wd.date)===0?"Heute":"Morgen")+": "+esc(wd.type):esc(wd.type)+" am "+esc(fmtDay(wd.date))):"Keine Abfuhr"}</b><span>${wd?esc(S.waste.bins.find(b=>b.type===wd.type)?.loc||""):""}</span></section>
    <section class="tile"><span class="ti">${icon("flat")}</span><b>Deine Miete</b><span>${u.lease?eur(u.lease.cold)+" kalt + "+eur(u.lease.nk)+" Nebenkosten":""}</span><a class="btn" href="#t-flat">Mietvertrag</a></section>
    <section class="tile"><span class="ti">${icon("damage")}</span><b>${myD.length?myD.length+" Meldung"+(myD.length>1?"en":"")+" offen":"Alles in Ordnung?"}</b><span>${myD[0]?esc(myD[0].title)+": "+esc(myD[0].status):"Melde Schäden mit Foto."}</span><a class="btn" href="#t-dmg">${myD.length?"Meine Meldungen":"Schaden melden"}</a></section>
  </div>
  ${tenantRaiseBox(u)}
  <section class="box"><div class="row spread"><h3>Aushänge im Haus</h3>${unread?`<a class="btn" href="#t-msg">${unread} neue Nachricht${unread>1?"en":""}</a>`:""}</div><div class="list">${S.notices.filter(n=>!n.hnr||n.hnr===u.hnr).map(n=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(n.title)}</div><div class="d">${esc(n.body)}</div></div>${n.date?`<div class="row"><span class="pill p-warn">${esc(fmtD(n.date).slice(0,6))}</span><button type="button" class="ghost mini" data-icsn="${n.id}" aria-label="In Kalender">+ Kalender</button></div>`:""}</div>`).join("")||'<p class="muted small">Keine Aushänge.</p>'}</div></section>`;
};
function tenantReports(u){
  const a=(S.assign||[]).filter(x=>x.shared&&x.unit===u.id&&x.result).map(x=>({at:x.result.at,title:x.title,text:x.items.map((it,i)=>(x.result.checks[i]==="mangel"?"✕ ":"✓ ")+it).join(" · ")+(x.result.text?` · „${x.result.text}“`:""),from:"Vermieter"}));
  const r=(S.reports||[]).filter(x=>x.share===u.id||x.share==="h:"+u.hnr).map(x=>({at:x.at,title:x.title,text:x.text,from:"Hausmeister"}));
  const all=[...a,...r].sort((p,q)=>q.at-p.at);if(!all.length)return "";
  return `<section class="box"><h3>Berichte für dich</h3><div class="list">${all.map(x=>`<div class="item" style="grid-template-columns:auto minmax(0,1fr)"><span class="docic">${icon("units")}</span><div><div class="t">${esc(x.title)}</div><div class="d">${esc(fmtT(x.at))} · vom ${esc(x.from)}</div><div class="d">${esc(x.text)}</div></div></div>`).join("")}</div></section>`;
}
V["t-flat"]=()=>{
  const u=myUnit();const l=u.lease;const em=S.crafts.filter(c=>c.emergency);
  return `<div><div class="eyebrow">${esc(street())} ${esc(u.hnr)}, ${esc(S.house.city)}</div><h2>${esc(short(u))}</h2></div>
  <section class="box"><h3>Mietvertrag</h3>${l?`<div class="pairs"><span>Kaltmiete</span><b>${eur(l.cold)}</b><span>Nebenkosten</span><b>${eur(l.nk)}</b><span>Warmmiete</span><b>${eur(l.cold+l.nk)}</b><span>Kaution</span><b>${eur(l.deposit)}</b><span>Mietbeginn</span><b>${fmtD(l.start)}</b><span>Kündigungsfrist</span><b>${esc(l.notice)}</b></div>`:""}
    <div class="list">${u.docs.filter(d=>{const my=(u.tenancies||[]).find(t=>t.tenant===S.tenantView);return d.scope!=="tenancy"||!my||d.d>=addDays(my.from,-60)}).map(d=>`<div class="item" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="docic">${icon("units")}</span><div><div class="t">${esc(d.t)}</div><div class="d">${fmtD(d.d)}</div></div>${d.pp?`<button type="button" data-ppopen="${d.pp}">Öffnen</button>`:`<button type="button" data-file="${esc(d.file||"")}">Öffnen</button>`}</div>`).join("")}</div>
    <p class="small muted" style="margin:0">Nur zum Lesen. Änderungen am Vertrag laufen über deinen Vermieter.</p></section>
  ${tenantReports(u)}
  <section class="box"><h3>Anträge und Umzug</h3><div class="slist">
    <button type="button" class="srow" id="bkwbtn"><span class="dot ${(()=>{const b=S.damages.find(d=>d.unit===u.id&&d.kind==="bkw");return !b?"p-mute":b.bkw?.decision?.ok?"p-ok":"p-warn";})()}"></span><span class="sm"><b>Balkonkraftwerk</b><span>${(()=>{const b=S.damages.find(d=>d.unit===u.id&&d.kind==="bkw");return b?(b.bkw?.decision?(b.bkw.decision.ok?"Genehmigt, Erlaubnis bei den Dokumenten":"Abgelehnt, neuer Antrag möglich"):"Antrag liegt beim Vermieter"):"Antrag stellen, meist muss der Vermieter zustimmen";})()}</span></span><span></span><span class="go">${state.bkwNew?"×":"›"}</span></button>
    <details class="srowd"><summary class="srow"><span class="dot p-mute"></span><span class="sm"><b>Umzug</b><span>Checkliste für deinen Auszug</span></span><span></span><span class="go">›</span></summary><ol class="small">${moveChecklist(u,"Auszug").map(x=>`<li>${esc(x)}</li>`).join("")}</ol></details></div></section>
  ${state.bkwNew?bkwForm():""}
  <section class="box"><h3>Wohnungsakte</h3>${lifeHtml(u,true)}</section>
  <section class="box"><details><summary><h3 style="display:inline">Sicherungen deiner Wohnung</h3></summary><div class="ftbl"><table class="keep"><thead><tr><th class="c-no">Nr.</th><th class="c-rt">Typ</th><th>Stromkreis</th></tr></thead><tbody>${u.circuits.map(c=>`<tr class="${c.fi?"isfi":""}"><td class="c-no">${esc(c.no)}</td><td class="c-rt">${esc(c.rating)}</td><td>${c.fi?'<span class="pill p-warn">FI-Schalter</span> ':""}${esc(c.label)}</td></tr>`).join("")}</tbody></table></div>
    <p class="small muted" style="margin:0">Der Sicherungskasten ist im Flur neben der Wohnungstür.</p></details></section>
  <section class="box"><details><summary><h3 style="display:inline">Ausstattung</h3></summary><div class="list">${u.devices.map(d=>`<div class="item" style="grid-template-columns:minmax(0,1fr)"><div><div class="t">${esc(d.name)}</div><div class="d">${esc(d.info)}</div></div></div>`).join("")}</div></details></section>
  <section class="box sosbox"><h3>Notfall</h3><div class="sosgrid">${S.emerg.general.map(g=>`<div class="sos"><span>${esc(g.label)}</span>${tel(g.phone)}</div>`).join("")}</div>
    <div class="list">${S.emerg.utilities.filter(u=>u.tenant).map(u=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">Störung ${esc(u.kind)}</div><div class="d">${esc(u.org)}</div></div>${tel(u.phone)}</div>`).join("")}
    ${em.filter(c=>S.emerg.tenantCraft[c.id]).map(c=>{const a=S.emerg.avail[c.id];return `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(c.trade)}</div><div class="d">${esc(c.company)}${a?" · "+(a.now?"jetzt erreichbar":"nicht erreichbar, "+esc(a.until)):""}</div></div>${tel(c.emergency)}</div>`}).join("")}</div>
    <div class="steps2">${S.emerg.steps.map(st=>`<details><summary><b>${esc(st.t)}</b></summary><p>${esc(st.d)}</p></details>`).join("")}</div></section>`;
};
V["t-meter"]=()=>{
  const u=myUnit();const sel=u.meters.find(m=>m.id===state.meterId)||u.meters[0];const sc=state.mscan;
  return `<h2>Zählerstand</h2>${heatInfoBox(u)}
  <section class="box scan"><label class="drop" for="m-photo">${icon("meter")}<b>Zähler fotografieren</b><span class="small muted">Foto zur Dokumentation. Den Stand trägst du unten ein.</span></label>
    <input type="file" id="m-photo" accept="image/*" hidden>
    ${sc&&sc.preview?`<div class="thumbs"><img src="${esc(sc.preview)}" alt="Zählerfoto"></div>`:""}
    <div class="row"><span class="small" role="status">${sc?sc.msg||"":""}</span></div>
    ${sc&&sc.ready?meterConfirm(u,sc):""}
    <details open><summary class="small">Stand eintragen</summary><form class="add" id="f-mread"><label>Zähler<select name="m">${u.meters.map(m=>`<option value="${m.id}">${esc(m.type)} · ${esc(m.no)}</option>`).join("")}</select></label><label>Stand<input name="v" type="number" step="0.1" required></label><button class="primary" type="submit">Übernehmen</button></form></details>
  </section>
  ${sel?`<section class="box"><div class="row spread"><h3>Verbrauch</h3><div class="seg">${u.meters.map(m=>`<button type="button" data-tm="${m.id}" aria-pressed="${m.id===sel.id}">${esc(m.type)}</button>`).join("")}</div></div>${chart(sel)}</section>`:'<section class="box"><p class="muted" style="margin:0">Dein Vermieter hat noch keine Zähler eingetragen.</p></section>'}`;
};
function meterConfirm(u,sc){
  const m=u.meters.find(x=>x.id===sc.meter);const last=m?m.readings.at(-1):null;
  let warn="";
  if(!m) warn="Die Zählernummer passt zu keinem Zähler deiner Wohnung. Bitte wähle den Zähler aus.";
  else if(last&&sc.value<last.v) warn=`Der Stand ist kleiner als der letzte (${num(last.v,1)}). Bitte prüfen.`;
  else if(last&&m.readings.length>1){const p=m.readings.at(-2);const perDay=(last.v-p.v)/Math.max(1,(D(last.d)-D(p.d))/864e5);const days=Math.max(1,(D(today())-D(last.d))/864e5);if(sc.value-last.v>perDay*days*3+1) warn="Der Verbrauch seit der letzten Ablesung ist ungewöhnlich hoch. Bitte prüfen.";}
  return `<div class="review"><div class="pairs"><span>Erkannt</span><b>${esc(sc.type||"Zähler")}</b><span>Zählernummer</span><b class="mono">${esc(sc.no||"–")}</b><span>Wohnung</span><b>${esc(u.name)} · ${esc(me().name)}</b><span>Datum</span><b>${fmtD(today())}</b></div>
    <div class="fields"><label>Zähler<select id="mc-m">${u.meters.map(x=>`<option value="${x.id}" ${x.id===sc.meter?"selected":""}>${esc(x.type)} · ${esc(x.no)}</option>`).join("")}</select></label><label>Stand<input id="mc-v" type="number" step="0.1" value="${esc(sc.value)}"></label></div>
    ${warn?`<div class="callout warnc">${esc(warn)}</div>`:""}
    <div class="row"><button type="button" class="primary" id="mc-ok">Stand übernehmen</button><button type="button" id="mc-no">Verwerfen</button></div></div>`;
}
const isOpenD=d=>d.status!=="erledigt";
V["t-dmg"]=()=>{
  const u=myUnit();const mine=S.damages.filter(d=>d.unit===u.id).sort((a,b)=>isOpenD(b)-isOpenD(a)||b.at-a.at);
  const oid=onlyFor("t-dmg");const one=oid&&mine.find(d=>d.id===oid);
  if(one){const d=one;const cr=d.craft==="janitor"?"Hausmeister "+S.janitor.name:S.crafts.find(c=>c.id===d.craft)?.company;const from=d.fromTask&&S.assign.find(x=>x.id===d.fromTask);
    return `${backBar("Alle Meldungen")}<div><div class="eyebrow">Meldung vom ${esc(fmtT(d.at))}</div><h2>${esc(d.title)}</h2></div>
    <section class="box"><div class="row" style="gap:8px"><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span><span class="pill ${d.urgency==="dringend"?"p-bad":"p-mute"}">${esc(d.urgency)}</span><span class="pill p-mute">${esc(d.area)}</span></div>
      <ol class="steps">${STATUSES.map(st=>{const hit=d.log.find(l=>l.s===st);return `<li class="${hit?"on":""}"><span></span><b>${esc(st)}</b><em>${hit?esc(fmtT(hit.at)):""}</em></li>`}).join("")}</ol>
      ${d.desc?`<p style="margin:0">${esc(d.desc)}</p>`:""}${d.kind==="bkw"?bkwInfo(d)+(d.bkw?.decision?`<div class="callout ${d.bkw.decision.ok?"":"warnc"}">${d.bkw.decision.ok?"Genehmigt":"Abgelehnt"} am ${fmtD(d.bkw.decision.d)}${d.bkw.decision.why?`: ${esc(d.bkw.decision.why)}`:""}.</div>`:""):""}${dmgDueHtml(d,true)}
      ${d.photo?`<button type="button" class="dphoto" data-photo="${d.id}"><img src="${esc(d.photo)}" alt="Foto vom Schaden"></button>`:""}
      ${cr?`<div class="callout">Kümmert sich: <b>${esc(cr)}</b></div>`:isOpenD(d)?'<p class="small muted" style="margin:0">Dein Vermieter hat die Meldung erhalten und entscheidet, wer sich kümmert.</p>':""}
      ${d.jreport?`<div class="result"><div class="small muted">Bericht vom Hausmeister · ${esc(fmtT(d.jreport.at))}</div><p style="margin:0">${esc(d.jreport.text)}</p></div>`:""}
      ${from?`<div class="linked prev"><span class="lbl">Entstanden aus deiner Aufgabe</span><b>${esc(from.title)}</b></div>`:""}
      <div class="row"><a class="btn" href="#t-msg">Nachricht an Vermieter</a></div></section>`;}
  const f=state.tdf||"alle";const cnt={offen:mine.filter(d=>d.status==="gemeldet").length,arbeit:mine.filter(d=>isOpenD(d)&&d.status!=="gemeldet").length,erledigt:mine.filter(d=>!isOpenD(d)).length};
  const list=mine.filter(d=>f==="alle"||(f==="offen"&&d.status==="gemeldet")||(f==="arbeit"&&isOpenD(d)&&d.status!=="gemeldet")||(f==="erledigt"&&!isOpenD(d)));
  return `<div class="row spread"><h2>Meldungen</h2><button type="button" class="primary" id="td-new">${state.tdNew?"Abbrechen":"+ Neue Meldung"}</button></div>
  ${state.tdNew?`<section class="box"><h3>Schaden oder Mangel melden</h3><form class="add" id="f-dmg" style="border:0;padding:0">
    <label style="flex:1 1 100%">Was ist kaputt?<input name="title" required placeholder="z. B. Heizung im Bad wird nicht warm"></label>
    <label style="flex:1 1 180px">Wo?<select name="area">${Object.keys(AREA_TRADE).map(a=>`<option>${a}</option>`).join("")}</select></label>
    <label style="flex:1 1 180px">Wie dringend?<select name="urgency"><option value="normal">normal</option><option value="dringend">dringend (z. B. Wasser läuft aus)</option></select></label>
    <label style="flex:1 1 100%">Beschreibung<textarea name="desc" rows="3" placeholder="Seit wann? Was hast du schon versucht?"></textarea></label>
    <label style="flex:1 1 100%">Foto (optional)<input name="photo" type="file" accept="image/*"></label>
    <button class="primary" type="submit">Meldung senden</button></form></section>`:""}
  <div class="kpis k3">
    <button type="button" class="kpi kbtn" data-tdf="offen" aria-pressed="${f==="offen"}"><span class="l">Gemeldet</span><span class="v ${cnt.offen?"bad":""}">${cnt.offen}</span><span class="s">wartet auf Vermieter</span></button>
    <button type="button" class="kpi kbtn" data-tdf="arbeit" aria-pressed="${f==="arbeit"}"><span class="l">In Bearbeitung</span><span class="v ${cnt.arbeit?"warn":""}">${cnt.arbeit}</span><span class="s">jemand kümmert sich</span></button>
    <button type="button" class="kpi kbtn" data-tdf="erledigt" aria-pressed="${f==="erledigt"}"><span class="l">Erledigt</span><span class="v ok">${cnt.erledigt}</span><span class="s">behoben</span></button>
  </div>
  <section class="box"><div class="row spread"><h3>${f==="alle"?"Alle meine Meldungen":f==="offen"?"Gemeldet":f==="arbeit"?"In Bearbeitung":"Erledigt"} (${list.length})</h3>${f!=="alle"?'<button type="button" class="mini" data-tdf="alle">Alle zeigen</button>':""}</div>
    <div class="slist">${list.map(d=>`<button type="button" class="srow" data-open="t-dmg|${d.id}"><span class="dot ${statusCls(d.status)}"></span><span class="sm"><b>${esc(d.title)}</b><span>${esc(fmtD(iso(new Date(d.at))))} · ${esc(d.area)}${d.fromTask?" · aus Aufgabe":""}</span></span><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span><span class="go">›</span></button>`).join("")||'<p class="muted" style="margin:0">Keine Meldungen. Wenn etwas kaputt ist: „+ Neue Meldung“.</p>'}</div></section>`;
};
V["t-msg"]=()=>{const u=myUnit();S.messages.forEach(m=>{if(m.unit===u.id&&m.from==="landlord")m.unreadT=false});return `<h2>Nachrichten</h2><section class="box"><h3>Mit deinem Vermieter</h3>${chatHtml(u.id,"tenant")}</section>`;};
V["t-house"]=()=>{
  const u=myUnit();const weeks=cleaningWeeks(8,u.hnr);
  return `<h2>Haus</h2>
  <section class="box"><h3>Reinigungsplan</h3><div class="ftbl"><table class="keep cleantbl"><thead><tr><th class="c-kw">KW</th>${S.cleaning.areas.map(a=>`<th>${esc(a)}</th>`).join("")}</tr></thead><tbody>
  ${weeks.map(w=>`<tr>${`<td class="c-kw">${w.kw}</td>`}${w.slots.map(s=>`<td class="${s.unit===u.id?"mine":""}"><span class="who">${s.unit===u.id?"Du":esc(short(unitById(s.unit)))}</span>${s.done?' <span class="pill p-ok">✓</span>':""}${s.unit===u.id&&!s.done?`<button type="button" class="mini" data-swap="${s.key}">Tauschen</button>`:""}</td>`).join("")}</tr>`).join("")}
  </tbody></table></div><p class="small muted" style="margin:0">Tauschen: Dein Nachbar bekommt eine Anfrage und bestätigt in der App.</p></section>
  ${wasteView(false)}`;
};
V["mehr"]=()=>{const all=navFor(S.role);return `<h2>Mehr</h2><section class="box">${accountHtml()}</section><section class="box"><div class="row spread"><h3>Schriftgröße</h3>${sizeCtl()}</div></section><nav class="more">${all.slice(4).map(([k,l,i])=>`<a href="#${k}"><span class="ic">${icon(i)}</span>${l}<span class="chev" aria-hidden="true">›</span></a>`).join("")}</nav>${S.demo?'<button type="button" id="reset-m">Demo zurücksetzen</button>':""}`;};

/* ---------------- render & wire ---------------- */
function render(){
  const authEl=$("#auth");const appEl=document.querySelector(".app");
  if(!S.session||S.session.onboarding){authEl.hidden=false;appEl.hidden=true;$("#tabbar").hidden=true;if(S.session?.onboarding){authEl.innerHTML=onboardHtml();wireOnboard();}else{authEl.innerHTML=authHtml();wireAuth();}return;}
  document.querySelector(".banner").hidden=!S.demo;$("#reset-side").hidden=!S.demo;
  authEl.hidden=true;appEl.hidden=false;$("#tabbar").hidden=false;
  if(S.role==="landlord"&&S.session.role==="landlord"&&applyRaises())setTimeout(save,0);
  $("#acct-side").innerHTML=accountHtml();$("#acct-m").textContent=initials(S.session.name);
  if(S.session.role==="tenant"&&!(tenantById(S.session.tenantId)?.active)){S.session=null;save();render();toast("Dein Zugang wurde beendet.");return;}
  if(S.role==="tenant"&&!(me()&&me().active)){const t=S.tenants.find(x=>x.active);if(t)S.tenantView=t.id;else S.role="landlord";}
  const r=route();const nav=navFor(S.role);
  $("#nav").innerHTML=nav.map(([k,l,i])=>{const b=k==="v-msg"?S.messages.filter(m=>m.unread&&m.from==="tenant").length+staffUnread(null):k==="h-msg"?staffUnread():k==="v-dmg"?S.damages.filter(d=>d.status==="gemeldet").length:k==="t-msg"?S.messages.filter(m=>m.unit===myUnit()?.id&&m.from==="landlord"&&m.unreadT).length:k==="t-tasks"?(S.assign||[]).filter(a=>a.unit===myUnit()?.id&&a.status==="offen").length:k==="v-tasks"?(S.assign||[]).filter(a=>a.status==="erledigt"&&!a.seen).length:k==="h-tasks"?jOpen().length:0;return `<a href="#${k}" ${k===r?'aria-current="page"':""}>${icon(i)}<span style="flex:1">${l}</span>${b?`<span class="badge">${b}</span>`:""}</a>`}).join("");
  const tabs=[...nav.slice(0,4),["mehr","Mehr","more"]];const tr=tabs.some(t=>t[0]===r)?r:"mehr";
  $("#tabbar").innerHTML=tabs.map(([k,l,i])=>`<a href="#${k}" ${k===tr?'aria-current="page"':""}>${icon(i)}<span>${({"Meldungen":"Meldungen","Meine Wohnung":"Wohnung","Offene Aufgaben":"Aufgaben"})[l]||l}</span></a>`).join("");
  $("#view").innerHTML=`<div style="display:flex;flex-direction:column;gap:18px">${V[r]()}</div>`;
  document.querySelectorAll("#view table:not(.keep)").forEach(t=>{const hs=[...t.querySelectorAll("thead th")].map(h=>h.textContent.trim());t.classList.add("rs");t.querySelectorAll("tbody tr").forEach(tr=>[...tr.children].forEach((td,i)=>{td.setAttribute("data-label",hs[i]||"");td.innerHTML=`<span class="cv">${td.innerHTML}</span>`;}));});
  if(S.role!==S.session.role||(S.session.role==="tenant"&&S.tenantView!==S.session.tenantId)){$("#view").insertAdjacentHTML("afterbegin",`<div class="prevnote" style="margin-bottom:12px">Vorschau: So sieht es ${esc(S.role==="tenant"?me()?.name:ROLE_LABEL[S.role])} <button type="button" class="mini" data-endprev>Vorschau beenden</button></div>`);}
  wire();autoLabel();
  if(state.focus){const id=state.focus;state.focus=null;const el=document.querySelector(`[data-aform="${id}"],[data-dform="${id}"],[data-status="${id}"],[data-focus="${id}"]`);const box=el&&el.closest(".box");if(box){box.classList.add("flash");box.scrollIntoView({block:"center"});setTimeout(()=>box.classList.remove("flash"),2200);}}
}
function fd(f){return Object.fromEntries(new FormData(f).entries())}
function on(sel,ev,fn){document.querySelectorAll(sel).forEach(el=>el.addEventListener(ev,e=>fn(e,el)));}
function setRole(v){ if(v==="landlord"||v==="owner"||v==="janitor"){S.role=v;} else {S.role="tenant";S.tenantView=v;} state.unit=null;state.mscan=null;save(); location.hash=""; render(); scrollTo(0,0); }
function wire(){
  wirePP();wireExtra();wireNK();wireFin();wireImp();wireSolar();wirePflicht();wireOp();wireMieter();wireTeam();wireStart();wireWeg();wireWeg2();wirePlus();wireRent();wireStaffChat();
  on("[data-unit]","click",(e,b)=>{state.unit=b.dataset.unit;state.unitTab="akte";state.lf="";render();});
  on("#back","click",()=>{state.unit=null;render();});
  on("[data-utab]","click",(e,b)=>{state.unitTab=b.dataset.utab;render();});
  on("[data-as]","click",(e,b)=>{toast("Ansicht gewechselt: Mieter");setRole(b.dataset.as);});
  on("#revoke","click",()=>{const u=unitById(state.unit);const t=tenantOf(u);change(()=>{t.active=false;const tc=(u.tenancies||[]).find(x=>x.tenant===t.id&&!x.to);if(tc){tc.to=today();tc.lease=u.lease?{cold:u.lease.cold,nk:u.lease.nk,deposit:u.lease.deposit}:null;}S.unitLog.unshift({id:uid(),unit:u.id,date:today(),kind:"Übergabe",title:`Auszug ${t.name}`,text:"Zugang beendet. Daten der Wohnung bleiben in der Lebensakte.",by:"Vermieter"});u.tenant=null;u.lease=null;});toast(`Zugang für ${t.name} entzogen. Die Wohnungsakte bleibt erhalten.`);});
  on("#f-invite","submit",(e,f)=>{e.preventDefault();const d=fd(f);const u=unitById(state.unit);const code="HW-"+Math.random().toString(36).slice(2,6).toUpperCase();const t={id:"t"+uid(),name:d.name,email:d.email,unit:u.id,code,active:true};
    change(()=>{S.tenants.push(t);u.tenant=t.id;u.lease={cold:620,nk:190,deposit:1860,start:today(),notice:"3 Monate",type:"Standard",next:"",nextText:""};u.tenancies=u.tenancies||[];u.tenancies.push({tenant:t.id,name:t.name,from:today(),to:""});S.unitLog.unshift({id:uid(),unit:u.id,date:today(),kind:"Übergabe",title:`Einzug ${t.name}`,text:"Zugang eingerichtet.",by:"Vermieter"});u.docs.push({t:"Mietvertrag",d:today(),scope:"tenancy"});});toast(`Einladung an ${d.email} verschickt. Code ${code}.`);});
  on("[data-chart]","click",(e,b)=>{const [u,m]=b.dataset.chart.split("|");state.meterId=m;location.hash="v-meter";});
  on("[data-mh]","click",(e,b)=>{state.mh=b.dataset.mh;render();});
  on("[data-msel]","click",(e,b)=>{state.meterId=b.dataset.msel;render();$("#chartbox")?.scrollIntoView({behavior:"smooth"});});
  on("[data-tm]","click",(e,b)=>{state.meterId=b.dataset.tm;render();});
  on("#f-notice","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>S.notices.unshift({id:uid(),title:d.title,body:d.body,date:d.date||"",hnr:d.hnr||"",at:Date.now()}));toast(`Aushang an ${occupied(d.hnr||undefined).length} Wohnungen gesendet.`);});
  on("[data-chat]","click",(e,b)=>{state.chat=b.dataset.chat;render();});
  on("#f-chat","submit",(e,f)=>{e.preventDefault();const t=new FormData(f).get("text").trim();if(!t)return;const side=f.dataset.side;change(()=>S.messages.push({id:uid(),unit:f.dataset.unit,from:side,text:t,at:Date.now(),unread:side==="tenant",unreadT:side==="landlord"}));const c=document.querySelector(".chat");if(c)c.scrollTop=c.scrollHeight;});
  const c=document.querySelector(".chat");if(c)c.scrollTop=c.scrollHeight;
  on("[data-status]","change",(e,s)=>{const d=S.damages.find(x=>x.id===s.dataset.status);change(()=>{d.status=s.value;if(!d.log.find(l=>l.s===s.value))d.log.push({s:s.value,at:Date.now()});});toast("Status geändert. Der Mieter sieht ihn sofort.");});
  on("[data-craft]","change",(e,s)=>{const d=S.damages.find(x=>x.id===s.dataset.craft);change(()=>{d.craft=s.value;if(s.value&&d.status!=="erledigt"){d.status=s.value==="janitor"?"in Bearbeitung":"Handwerker beauftragt";if(!d.log.find(l=>l.s===d.status))d.log.push({s:d.status,at:Date.now()});}});});
  on("[data-photo]","click",(e,b)=>{const d=S.damages.find(x=>x.id===b.dataset.photo);$("#viewer-img").src=d.photo;$("#viewer-t").textContent=d.title;$("#viewer").hidden=false;});
  on("#f-clean","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>{S.cleaning.areas=d.areas.split(",").map(s=>s.trim()).filter(Boolean);S.cleaning.rhythm=Number(d.rhythm)||1;S.cleaning.overrides={};S.cleaning.done={};});toast("Reinigungsplan neu verteilt.");});
  on("[data-cdone]","click",(e,b)=>{change(()=>S.cleaning.done[b.dataset.cdone]=true);toast("Danke! Als erledigt markiert.");});
  on("[data-swap]","click",(e,b)=>{const u=myUnit();const weeks=cleaningWeeks(8,u.hnr);const [wk,ai]=b.dataset.swap.split("|");
    const other=weeks.flatMap(w=>w.slots.map(s=>({...s,wk:w.wk}))).find(s=>s.unit!==u.id&&s.key.split("|")[1]===ai&&s.wk!==wk&&!s.done);
    if(!other){toast("Gerade kein Tausch möglich.");return;}
    change(()=>S.cleaning.swaps.push({id:uid(),from:u.id,to:other.unit,wk:other.wk,wk2:wk,ai,status:"offen"}));toast(`Anfrage an ${unitById(other.unit).name} gesendet (KW ${weekNo(other.wk)}).`);});
  on("[data-swapok]","click",(e,b)=>{const s=S.cleaning.swaps.find(x=>x.id===b.dataset.swapok);change(()=>{const hh=unitById(s.from).hnr;S.cleaning.overrides[s.wk+"|"+s.ai+"|"+hh]=s.from;S.cleaning.overrides[s.wk2+"|"+s.ai+"|"+hh]=s.to;s.status="angenommen";});toast("Getauscht. Der Plan ist aktualisiert.");});
  on("[data-swapno]","click",(e,b)=>{const s=S.cleaning.swaps.find(x=>x.id===b.dataset.swapno);change(()=>s.status="abgelehnt");});
  on("#f-craft","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>S.crafts.push({id:uid(),...d}));toast("Handwerker gespeichert.");});
  on("[data-delc]","click",(e,b)=>{const before=JSON.stringify(S.crafts);change(()=>S.crafts=S.crafts.filter(c=>c.id!==b.dataset.delc));toast("Gelöscht.",()=>{S.crafts=JSON.parse(before);save();render();});});
  on("#req-read","click",()=>{change(()=>S.notices.unshift({id:uid(),title:"Bitte Zählerstände melden",body:"Bitte fotografiert bis Ende der Woche eure Zähler in der App. Danke!",date:addDays(today(),5),at:Date.now()}));toast(`Anfrage an ${occupied().length} Wohnungen gesendet.`);});
  on("#td-new","click",()=>{state.tdNew=!state.tdNew;render();});
  on("[data-tdf]","click",(e,b)=>{state.tdf=state.tdf===b.dataset.tdf?"alle":b.dataset.tdf;render();});
  on("#f-dmg","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const file=f.querySelector("[name=photo]").files[0];let photo="";
    if(file){const b=await shrink(file,1200);photo=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b);});}
    change(()=>{S.damages.unshift({id:uid(),unit:myUnit().id,title:d.title,desc:d.desc||"",area:d.area,urgency:d.urgency,status:"gemeldet",at:Date.now(),craft:"",photo,log:[{s:"gemeldet",at:Date.now()}]});state.tdNew=false;state.tdf="alle";});toast("Gemeldet. Dein Vermieter wurde benachrichtigt.");});
  on("#f-mread","submit",(e,f)=>{e.preventDefault();const d=fd(f);const m=myUnit().meters.find(x=>x.id===d.m);const v=deNum(d.v);const err=readingErr(m,v,today());if(err){toast(err);return;}change(()=>addReading(m,{d:today(),v,by:me().name+" (von Hand)"}));toast("Zählerstand gespeichert.");});
  on("#m-photo","change",async(e,inp)=>{const file=inp.files[0];if(!file)return;const blob=await shrink(file,1600);state.mscan={preview:URL.createObjectURL(blob),msg:"Lese den Zähler…"};render();
    const s=await getSample();let lim=null;try{lim=s&&await s.limits();}catch(err){}
    if(!s||!lim?.images){state.mscan.msg="Automatisches Lesen kommt bald. Trag den Stand unten von Hand ein.";render();return;}
    try{const u=myUnit();const r=await s.json(`Auf dem Foto ist ein Verbrauchszähler (Strom, Wasser, Gas oder Wärme). Antworte NUR mit JSON: {"art": "Strom"|"Wasser kalt"|"Wasser warm"|"Gas"|"Wärme"|"unbekannt", "zaehlernummer": string (wie aufgedruckt, sonst ""), "stand": Zahl (nur die Vorkommastellen plus Nachkommastelle, falls rot oder abgesetzt erkennbar), "einheit": string}. Erfinde nichts.`,{images:[blob],modelTier:"default"});
      const norm=x=>String(x||"").replace(/[\s\-]/g,"").toLowerCase();const m=u.meters.find(x=>norm(x.no)===norm(r.zaehlernummer))||u.meters.find(x=>x.type.split(" ")[0]===String(r.art).split(" ")[0]);
      state.mscan={...state.mscan,ready:true,type:r.art,no:r.zaehlernummer,value:Number(r.stand)||0,meter:m?.id||"",msg:"Erkannt. Bitte kurz prüfen:"};}
    catch(err){state.mscan.msg="Das Foto konnte nicht gelesen werden. Versuch es näher und ohne Spiegelung, oder trag den Stand von Hand ein.";}
    render();});
  on("#mc-ok","click",()=>{const u=myUnit();const m=u.meters.find(x=>x.id===$("#mc-m").value);const v=deNum($("#mc-v").value);if(!m)return;const err=readingErr(m,v,today());if(err){toast(err);return;}change(()=>{addReading(m,{d:today(),v,by:me().name+" (Foto)"});state.meterId=m.id;state.mscan=null;});toast("Zählerstand übernommen. Dein Vermieter sieht ihn sofort.");});
  on("#mc-no","click",()=>{state.mscan=null;render();});
  on("[data-odone]","click",(e,b)=>{change(()=>{const t=H_().tasks.find(x=>x.id===b.dataset.odone);t.last=today();});toast("Erledigt. Nächster Termin ist eingetragen.");});
  on("#f-otask","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>H_().tasks.push({id:uid(),title:d.title,cat:d.cat,months:Number(d.months)||12,last:today(),craft:d.craft}));toast("Aufgabe angelegt.");});
  on("#f-oplan","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const file=f.querySelector("[name=file]").files[0];let img="";
    if(file){const b=await shrink(file,1000);img=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b);});}
    change(()=>H_().plans.push({id:uid(),title:d.title,kind:d.kind,marks:String(d.marks||"").split(",").map(x=>x.trim()).filter(Boolean),img}));toast("Plan gespeichert.");});
  on("[data-plan]","click",(e,b)=>{const p=H_().plans.find(x=>x.id===b.dataset.plan);if(p&&p.img){$("#viewer-img").src=p.img;$("#viewer-t").textContent=p.title;$("#viewer").hidden=false;}else toast("Beispielplan. Lade dein eigenes Bild hoch, dann öffnet es sich groß.");});
  
  const curW=()=>S.role==="owner"?H_().waste:S.waste;
  on("[data-wprov]","click",(e,b)=>{state.wprov=b.dataset.wprov;render();});
  on("#w-edit","click",()=>{state.wedit=true;state.wprov=curW().source.provider;render();});
  on("#w-cancel","click",()=>{state.wedit=false;state.wprov=null;render();});
  on("#w-off","click",()=>{const W=curW();const before=W.source;change(()=>{W.source=null;if(!W.rules)W.rules=[{type:W.bins[0].type,wd:3,every:2,off:0}];});toast("Abfuhrkalender getrennt.",()=>{W.source=before;save();render();});});
  on("#w-sync","click",()=>{toast("Im Prototyp nicht live. Die Termine wurden einmalig am 28.11.2026 abgerufen, in der echten App holt der Server sie täglich.");});
  on("[data-wmap]","change",(e,sel)=>{change(()=>{curW().source.map[sel.dataset.wmap]=sel.value;remapWaste(curW());});});
  on("#f-wsrc","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const btn=f.querySelector("button.primary");btn.disabled=true;btn.textContent="Verbinde…";
    await new Promise(r=>setTimeout(r,900));
    const W=curW();const names={"Restmüll":"Restabfall 14-tägl.","Bio":"Bioabfall","Papier":"Altpapier / PPK","Gelbe Tonne":"Leichtverpackungen (LVP)","Gelber Sack":"Leichtverpackungen (LVP)"};
    const map={};W.bins.forEach(b=>map[names[b.type]||b.type]=b.type);map["Schadstoffmobil"]="ignorieren";
    change(()=>{W.source={provider:state.wprov||"abfallio",...d,map,last:Date.now()};state.wedit=false;state.wprov=null;});
    toast(`Verbunden. ${wasteDates(8,W).length} Termine für die nächsten 8 Wochen geladen.`);});
  on("#sos-sync","click",()=>{change(()=>{S.emerg.last=Date.now();const a=S.emerg.avail.c3;if(a&&!a.now){a.now=true;a.until="bis 20:00";a.upd=Date.now();S.emerg.changes.unshift({at:Date.now(),text:"Sanitär Krüger: wieder erreichbar bis 20:00"});}});toast("Abgleich simuliert. In der echten App prüft der Server die Nummern regelmäßig.");});
  on("[data-uvis]","change",(e,c)=>{change(()=>S.emerg.utilities.find(u=>u.id===c.dataset.uvis).tenant=c.checked);toast(c.checked?"Für Mieter sichtbar.":"Für Mieter ausgeblendet.");});
  on("[data-cvis]","change",(e,c)=>{change(()=>S.emerg.tenantCraft[c.dataset.cvis]=c.checked);toast(c.checked?"Für Mieter sichtbar.":"Für Mieter ausgeblendet.");});
  on("[data-share]","click",(e,b)=>{const [k,id]=b.dataset.share.split(":");
    if(k==="a"){const a=S.assign.find(x=>x.id===id);change(()=>a.shared=true);toast(`Bericht an ${tenantOf(unitById(a.unit))?.name} gesendet.`);}
    else{const x=S.reports.find(r=>r.id===id);const to=$("#share-to").value;change(()=>x.share=to);toast(to.startsWith("h:")?`Bericht an alle Mieter in Nr. ${to.slice(2)} gesendet.`:`Bericht an ${tenantOf(unitById(to))?.name} gesendet.`);}});
  on("#f-newt","submit",(e,f)=>{e.preventDefault();const d=fd(f);const u=unitById(d.unit);const code=newCode("HW");const t={id:"t"+uid(),name:d.name.trim(),email:d.email,phone:d.phone||"",unit:u.id,code,active:true};
    change(()=>{S.tenants.push(t);u.tenant=t.id;u.lease={cold:Number(d.cold),nk:Number(d.nk),deposit:Number(d.deposit)||Number(d.cold)*3,start:d.from,notice:d.notice,type:"Standard",next:"",nextText:""};u.tenancies=u.tenancies||[];u.tenancies.push({tenant:t.id,name:t.name,from:d.from,to:""});
      S.unitLog.unshift({id:uid(),unit:u.id,date:d.from,kind:"Übergabe",title:`Einzug ${t.name}`,text:"Mieter angelegt, Zugang eingerichtet.",by:"Vermieter"});u.docs.push({t:"Mietvertrag",d:d.from,scope:"tenancy"});state.only={page:"v-tenants",id:t.id};});
    toast(`${t.name} angelegt. Schick jetzt die Einladung.`);});
  on("#f-editt","submit",(e,f)=>{e.preventDefault();const d=fd(f);const t=S.tenants.find(x=>x.id===f.dataset.id);const u=unitById(t.unit);const old=t.name;
    change(()=>{t.name=d.name.trim();t.email=d.email;t.phone=d.phone;(u?.tenancies||[]).forEach(x=>{if(x.tenant===t.id)x.name=t.name;});state.only={page:"v-tenants",id:t.id};});toast("Gespeichert.");});
  on("[data-resend]","click",(e,b)=>mailInvite(tenantById(b.dataset.resend)));
  on("[data-unit-open]","click",(e,b)=>{if(!b.dataset.unitOpen)return;state.unit=b.dataset.unitOpen;state.unitTab="akte";location.hash="v-units";});
  on("[data-tout]","click",(e,b)=>{state.tout=b.dataset.tout;state.tdel=null;render();});
  on("[data-tdel]","click",(e,b)=>{state.tdel=b.dataset.tdel;state.tout=null;render();});
  on("[data-tcancel]","click",()=>{state.tdel=null;state.tout=null;render();});
  on("#f-out","submit",(e,f)=>{e.preventDefault();const t=S.tenants.find(x=>x.id===f.dataset.id);change(()=>{endTenancy(t,new FormData(f).get("date"));state.tout=null;state.only={page:"v-tenants",id:t.id};});toast(`Auszug für ${t.name} eingetragen. Die Wohnung ist frei.`);});
  on("[data-tdelok]","click",(e,b)=>{const t=S.tenants.find(x=>x.id===b.dataset.tdelok);const name=t.name;change(()=>{deleteTenant(t);state.tdel=null;state.only=null;});toast(`${name} gelöscht. Die Lebensakte der Wohnung bleibt ohne Namen erhalten.`);});
  const tq=$("#tq");if(tq){const ap=()=>{const q=tq.value.trim().toLowerCase();state.tq=tq.value;document.querySelectorAll(".trow").forEach(r=>r.hidden=!!q&&!r.dataset.q.includes(q));document.querySelectorAll("[data-hsec]").forEach(sec=>sec.hidden=!!q&&![...sec.querySelectorAll(".trow")].some(r=>!r.hidden));};tq.addEventListener("input",ap);ap();}
  on("[data-newfor]","click",(e,b)=>{state.newfor=b.dataset.newfor;state.only={page:"v-tenants",id:"__new"};render();scrollTo(0,0);});
  on("[data-life]","click",(e,el)=>{if(el.dataset.life)openLife(el.dataset.life,el.dataset.before==="1");});
  on("[data-life]","keydown",(e,el)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();el.click();}});
  on("[data-lf]","click",(e,b)=>{state.lf=b.dataset.lf;render();});
  on("[data-openrep]","click",(e,b)=>{state.vt="berichte";state.rep=b.dataset.openrep;location.hash="v-tasks";});
  on("[data-open]","click",(e,el)=>{const [page,id]=el.dataset.open.split("|");if(page==="v-tasks"){state.vt="offen";state.rep=null;}state.only={page,id};if(location.hash==="#"+page)render();else location.hash=page;});
  on("[data-open]","keydown",(e,el)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();el.click();}});
  on("[data-onlyback]","click",()=>{state.only=null;render();scrollTo(0,0);});
  on("#f-due","submit",(e,f)=>{e.preventDefault();const a=S.assign.find(x=>x.id===f.dataset.id);change(()=>a.due=new FormData(f).get("due"));toast("Frist geändert. Der Zuständige wird informiert.");});
  on("[data-sheet]","click",(e,b)=>openSheet(b.dataset.sheet));
  on("[data-vt]","click",(e,b)=>{state.vt=b.dataset.vt;state.rep=null;render();});
  on("tr[data-rep]","click",(e,tr)=>{state.rep=tr.dataset.rep;if(tr.dataset.rep.startsWith("a:")){const a=S.assign.find(x=>x.id===tr.dataset.rep.slice(2));if(a){a.seen=true;save();}}render();scrollTo(0,0);});
  on("tr[data-rep]","keydown",(e,tr)=>{if(e.key==="Enter"){e.preventDefault();tr.click();}});
  on("[data-repclose]","click",()=>{state.rep=null;render();});
  on("[data-repmsg]","click",(e,b)=>{state.chat=b.dataset.repmsg;location.hash="v-msg";});
  on("[data-uh]","click",(e,b)=>{state.uh=b.dataset.uh;render();});
  on("[data-chh]","click",(e,b)=>{state.chh=b.dataset.chh;render();});
  on("#chatsel","change",(e,sel)=>{state.chat=sel.value;render();});
  const uq=$("#uq");if(uq){const apply=()=>{const q=uq.value.trim().toLowerCase();state.uq=uq.value;let n=0;document.querySelectorAll(".ucard").forEach(c=>{const hit=!q||c.dataset.q.includes(q);c.hidden=!hit;if(hit)n++;});document.querySelectorAll("[data-hgroup]").forEach(g=>g.hidden=![...g.querySelectorAll(".ucard")].some(c=>!c.hidden));$("#ucount").textContent=q?`${n} Treffer`:"";};uq.addEventListener("input",apply);apply();}
  on("[data-tpl]","click",(e,b)=>{state.tpl=b.dataset.tpl;render();});
  on("#f-assign","submit",(e,f)=>{e.preventDefault();const d=fd(f);const items=String(d.items||"").split("\n").map(x=>x.trim()).filter(Boolean);
    const base={title:d.title.trim(),due:d.due,repeat:Number(d.repeat)||0,proof:!!d.proof,items,status:"offen",note:d.note||"",at:Date.now()};
    if(d.unit==="__janitor"){change(()=>{S.assign=S.assign||[];S.assign.unshift({id:uid(),...base,unit:null,to:"janitor"});state.tpl=null;state.vt="offen";});toast("An den Hausmeister zugewiesen.");return;}
    const occ=occupied();let units=d.unit.startsWith("__h:")?occupied(d.unit.slice(4)).map(u=>u.id):d.unit==="__all"?occ.map(u=>u.id):d.unit==="__rot"?[occ[(S.assign||[]).filter(a=>a.rot&&a.title===base.title).length%occ.length].id]:[d.unit];
    change(()=>{S.assign=S.assign||[];units.forEach(u=>S.assign.unshift({id:uid(),...base,unit:u,rot:d.unit==="__rot"}));state.tpl=null;state.vt="offen";});
    toast(units.length>1?`An ${units.length} Wohnungen zugewiesen. Die Mieter werden benachrichtigt.`:`Zugewiesen an ${unitById(units[0]).name}. Der Mieter wird benachrichtigt.`);});
  on("[data-remind]","click",()=>toast("Erinnerung an den Mieter gesendet."));
  on("[data-adel]","click",(e,b)=>{const before=JSON.stringify(S.assign);change(()=>S.assign=S.assign.filter(a=>a.id!==b.dataset.adel));toast("Aufgabe zurückgezogen.",()=>{S.assign=JSON.parse(before);save();render();});});
  on("[data-ck]","click",(e,b)=>{const [id,i,v]=b.dataset.ck.split("|");state.ck=state.ck||{};state.ck[id]=state.ck[id]||{};state.ck[id][i]=v;
    b.parentElement.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));});
  on("[data-aform]","submit",async(e,f)=>{e.preventDefault();const a=S.assign.find(x=>x.id===f.dataset.aform);const ck=(state.ck||{})[a.id]||{};
    if(a.items.some((_,i)=>!ck[i])){f.querySelector(`[data-aerr="${a.id}"]`).hidden=false;return;}
    const file=f.querySelector("[name=photo]")?.files[0];let photo="";if(file){const bl=await shrink(file,1000);photo=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(bl);});}
    const fdv=new FormData(f);const text=fdv.get("text")||"";const min=Number(fdv.get("min"))||0;const material=fdv.get("material")||"";const bad=a.items.filter((_,i)=>ck[i]==="mangel");
    change(()=>{a.status="erledigt";a.seen=false;a.result={at:Date.now(),checks:{...ck},text,photo,min,material};
      if(a.to==="janitor") S.reports.unshift({id:uid(),at:Date.now(),kind:/Rundgang|Kontrolle/.test(a.title)?"Rundgang":"Einsatz",title:a.title,text:(bad.length?"Mangel: "+bad.join("; ")+". ":"Alle Punkte in Ordnung. ")+text,min,material,photo});
      if(bad.length){const did=uid();a.result.damage=did;S.damages.unshift({id:did,fromTask:a.id,fromWho:a.to==="janitor"?"Hausmeister "+S.janitor.name:(tenantOf(unitById(a.unit))?.name||""),unit:a.unit||null,title:`Mangel bei „${a.title}“`,desc:bad.join("; ")+(text?". "+text:""),area:/Heiz/.test(a.title)?"Heizung":/Rauch/.test(a.title)?"Sonstiges":"Hauseingang",urgency:"normal",status:"gemeldet",at:Date.now(),craft:"",photo,log:[{s:"gemeldet",at:Date.now()}]});}
      if(a.repeat>0){const nx=new Date(D(a.due));nx.setMonth(nx.getMonth()+a.repeat);S.assign.push({...a,id:uid(),due:iso(nx),status:"offen",result:null,seen:false,shared:false,at:Date.now(),prev:a.id});}
      delete state.ck[a.id];});
    toast(bad.length?"Gemeldet. Der Mangel wurde als Schaden an den Vermieter geschickt.":"Danke! Dein Vermieter sieht, dass alles erledigt ist.");});
  on("[data-dform]","submit",async(e,f)=>{e.preventDefault();const d=S.damages.find(x=>x.id===f.dataset.dform);const res=e.submitter?.value||"done";const v=new FormData(f);
    const file=f.querySelector("[name=photo]").files[0];let photo="";if(file){const bl=await shrink(file,1000);photo=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(bl);});}
    const rep={at:Date.now(),text:v.get("text"),min:Number(v.get("min"))||0,material:v.get("material")||""};
    change(()=>{d.jreport=rep;S.reports.unshift({id:uid(),kind:"Einsatz",title:d.title,photo,...rep});
      if(res==="done"){d.status="erledigt";d.log.push({s:"erledigt",at:Date.now()});}else{d.craft="";d.status="in Bearbeitung";}});
    toast(res==="done"?"Als behoben gemeldet. Vermieter und Mieter sehen den Status.":"Zurück an den Vermieter: braucht einen Handwerker.");});
  on("#f-report","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const file=f.querySelector("[name=photo]").files[0];let photo="";if(file){const bl=await shrink(file,1000);photo=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(bl);});}
    change(()=>S.reports.unshift({id:uid(),at:Date.now(),kind:d.kind,title:d.title,text:d.text,min:Number(d.min)||0,material:d.material||"",photo}));toast("Bericht gesendet. Der Vermieter sieht ihn sofort.");});
  on("[data-rphoto]","click",(e,b)=>{const r=S.reports.find(x=>x.id===b.dataset.rphoto);$("#viewer-img").src=r.photo;$("#viewer-t").textContent=r.title;$("#viewer").hidden=false;});
  on("[data-aphoto]","click",(e,b)=>{const a=S.assign.find(x=>x.id===b.dataset.aphoto);$("#viewer-img").src=a.result.photo;$("#viewer-t").textContent=a.title;$("#viewer").hidden=false;});
  on(".doc","click",()=>toast("Diese Funktion kommt bald."));
  on("#view [data-size]","click",(e,b)=>setSize(b.dataset.size));
  on("#reset-m","click",resetDemo);
}
const dmgOf=a=>a&&a.result&&(a.result.damage?S.damages.find(d=>d.id===a.result.damage):S.damages.find(d=>d.title===`Mangel bei „${a.title}“`&&Math.abs(d.at-a.result.at)<5000));
function linkedDmgHtml(d,canOpen){if(!d)return "";return `<div class="linked"><div class="row spread"><span class="lbl">Daraus entstandene Meldung</span><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span></div>
  <b>${esc(d.title)}</b><span class="small muted">${esc(d.desc)}</span>
  <ol class="steps">${STATUSES.map(st=>{const hit=d.log.find(l=>l.s===st);return `<li class="${hit?"on":""}"><span></span><b>${esc(st)}</b><em>${hit?esc(fmtT(hit.at)):""}</em></li>`}).join("")}</ol>
  ${d.craft?`<span class="small muted">Zuständig: ${d.craft==="janitor"?"Hausmeister "+esc(S.janitor.name):esc(S.crafts.find(c=>c.id===d.craft)?.company||"")}</span>`:""}
  ${canOpen?`<button type="button" class="mini" data-open="v-dmg|${d.id}">Meldung öffnen</button>`:""}</div>`}
const prevOf=a=>a&&a.prev?S.assign.find(x=>x.id===a.prev):null;
function prevHtml(a,canOpen){const p=prevOf(a);if(!p||!p.result)return "";const d=dmgOf(p);const bad=p.items.filter((_,i)=>p.result.checks[i]==="mangel");
  return `<div class="linked prev"><span class="lbl">Letztes Mal (${esc(fmtD(iso(new Date(p.result.at))))})</span><span>${bad.length?`${bad.length} Mangel: ${esc(bad.join("; "))}`:"Alle Punkte in Ordnung"}</span>${d?`<span class="small">Meldung „${esc(d.title)}“: <b>${esc(d.status)}</b></span>${canOpen?`<button type="button" class="mini" data-open="v-dmg|${d.id}">Meldung öffnen</button>`:""}`:""}</div>`}
const onlyFor=page=>state.only&&state.only.page===page?state.only.id:null;
const backBar=(label)=>`<button type="button" class="back" data-onlyback>‹ ${esc(label)}</button>`;
function sheetRow(o){const d=daysUntil(o.due);const cls=o.done?"p-ok":d<0?"p-bad":d<=3?"p-warn":"p-mute";const txt=o.badge||(d<0?`${-d} Tage überfällig`:d===0?"heute fällig":`fällig in ${d} Tagen`);
  return `<button type="button" class="srow" data-go="${esc(o.go)}"><span class="dot ${cls}"></span><span class="sm"><b>${esc(o.title)}</b><span>${esc(o.sub)}</span></span><span class="pill ${cls}">${esc(txt)}</span><span class="go">›</span></button>`}
function openSheet(key){
  let title="",items=[];
  const taskItem=a=>({title:a.title,sub:a.to==="janitor"?"Hausmeister "+S.janitor.name:whoTxt(a),due:a.due,go:"v-tasks|"+a.id});
  if(key==="ll-open"||key==="ll-over"){let l=(S.assign||[]).filter(a=>a.status==="offen");if(key==="ll-over")l=l.filter(a=>daysUntil(a.due)<0);l.sort((a,b)=>a.due.localeCompare(b.due));title=key==="ll-over"?`Überfällige Aufgaben (${l.length})`:`Offene Aufgaben (${l.length})`;items=l.map(taskItem);}
  if(key==="ll-dmg"){const l=S.damages.filter(d=>d.status!=="erledigt").sort((a,b)=>(b.urgency==="dringend")-(a.urgency==="dringend")||a.at-b.at);title=`Offene Schäden (${l.length})`;items=l.map(d=>({title:d.title,sub:`${tenantOf(unitById(d.unit))?.name||""} · ${unitById(d.unit)?.name||""}`,due:today(),badge:d.status,go:"v-dmg|"+d.id}));}
  if(key==="ll-msg"){const us=[...new Set(S.messages.filter(m=>m.unread&&m.from==="tenant").map(m=>m.unit))];title=`Neue Nachrichten (${us.length})`;items=us.map(u=>{const m=S.messages.filter(x=>x.unit===u&&x.unread).at(-1);return {title:tenantOf(unitById(u))?.name||"",sub:m.text,due:today(),badge:"neu",go:"v-msg|"+u}});}
  if(key==="j-open"||key==="j-over"){let l=jOpen();if(key==="j-over")l=l.filter(x=>daysUntil(x.due)<0);title=key==="j-over"?`Überfällig (${l.length})`:`Offene Aufgaben und Schäden (${l.length})`;
    items=l.map(x=>x.k==="task"?{title:x.a.title,sub:"Aufgabe vom Vermieter",due:x.due,go:"h-tasks|"+x.a.id}:{title:x.d.title,sub:`Schaden · ${unitById(x.d.unit)?.name||""} · ${x.d.area}`,due:x.due,go:"h-tasks|"+x.d.id});}
  $("#sheet-t").textContent=title;
  $("#sheet-b").innerHTML=items.length?`<div class="slist">${items.map(sheetRow).join("")}</div>`:'<p class="muted" style="margin:0">Nichts offen. Gut gemacht!</p>';
  $("#sheet").hidden=false;$("#sheet-x").focus();
  document.querySelectorAll("#sheet [data-go]").forEach(b=>b.addEventListener("click",()=>{const [page,id]=b.dataset.go.split("|");closeSheet();
    if(page==="v-tasks"){state.vt="offen";state.rep=null;}if(page==="v-msg")state.chat=id;else state.only={page,id};
    if(location.hash==="#"+page)render();else location.hash=page;}));
}
function infoSheet(title,html){$("#sheet-t").textContent=title;$("#sheet-b").innerHTML=html;$("#sheet").hidden=false;$("#sheet-x").focus();
  document.querySelectorAll("#sheet [data-photo]").forEach(b=>b.addEventListener("click",()=>{const d=S.damages.find(x=>x.id===b.dataset.photo);$("#viewer-img").src=d.photo;$("#viewer-t").textContent=d.title;$("#viewer").hidden=false;}));}
function openLife(ref,before){
  const [type,id]=ref.split("|");const ten=S.role==="tenant";
  if(type==="dmg"){if(ten&&!before){state.only={page:"t-dmg",id};location.hash="t-dmg";return;}if(!ten){state.only={page:"v-dmg",id};location.hash="v-dmg";return;}
    const d=S.damages.find(x=>x.id===id);return infoSheet(d.title,`<div class="row" style="gap:6px"><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span><span class="pill p-mute">${esc(d.area)}</span><span class="small muted">${esc(fmtD(iso(new Date(d.at))))}</span></div><p>${esc(d.desc)}</p><p class="small muted">Gemeldet vor deinem Einzug.</p>`);}
  if(type==="task"){if(!ten){state.vt="berichte";state.rep="a:"+id;location.hash="v-tasks";return;}const a=S.assign.find(x=>x.id===id);return infoSheet(a.title,`<div class="small muted">Erledigt am ${esc(fmtT(a.result.at))}</div>${resultHtml(a)}`);}
  if(type==="meter"){state.meterId=id;location.hash=ten?"t-meter":"v-meter";return;}
  if(type==="log"){const e=S.unitLog.find(x=>x.id===id);return infoSheet(e.title,`<div class="row" style="gap:6px"><span class="pill p-mute">${esc(e.kind)}</span><span class="small muted">${fmtD(e.date)}</span>${before?'<span class="pill p-mute">vor deinem Einzug</span>':""}</div><p style="margin:0">${esc(e.text)}</p>${!ten||!before?`<div class="pairs"><span>Ausgeführt von</span><b>${esc(e.by||"–")}</b></div>`:""}`);}
  if(type==="rep"){const r=S.reports.find(x=>x.id===id);return infoSheet(r.title,`<div class="row" style="gap:6px"><span class="pill p-mute">${esc(r.kind)}</span><span class="small muted">${esc(fmtT(r.at))}</span></div><p style="margin:0">${esc(r.text)}</p>${r.material?`<div class="pairs"><span>Material</span><b>${esc(r.material)}</b></div>`:""}${r.photo?`<img src="${esc(r.photo)}" alt="Foto zum Bericht" style="border-radius:12px;max-width:100%">`:""}<span class="small muted">vom Hausmeister</span>`);}
  if(type==="pp"){state.ppv=id;location.hash=ten?"t-ppview":"v-ppview";return;}
  if(type==="doc"){const [uidd,i]=id.split(":");const d=unitById(uidd).docs[Number(i)];if(d.file){window.open(d.file,"_blank","noopener");return;}return infoSheet(d.t,`<div class="small muted">vom ${fmtD(d.d)}</div><p style="margin:0">Zu diesem Eintrag ist keine Datei hinterlegt.</p>`);}
}
function closeSheet(){$("#sheet").hidden=true;}
$("#sheet-x").addEventListener("click",closeSheet);
$("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet")closeSheet();});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#sheet").hidden)closeSheet();});
$("#reset-side").addEventListener("click",resetDemo);
document.addEventListener("click",e=>{if(e.target.closest("[data-logout]"))logout();if(e.target.closest("[data-endprev]")){closeSheet();const s=S.session;S.role=s.role;if(s.tenantId)S.tenantView=s.tenantId;location.hash="";render();}});
$("#acct-m").addEventListener("click",()=>{infoSheet("Konto",accountHtml().replace('class="ghost" data-logout','class="primary" data-logout'));});

const SIZE_KEY="hauswerk.size";
const sizeCtl=()=>`<div class="seg" role="group" aria-label="Schriftgröße">${[["m","a1","Normal"],["l","a2","Groß"],["xl","a3","Sehr groß"]].map(([k,c,l])=>`<button type="button" data-size="${k}" aria-pressed="${(document.documentElement.dataset.size||"m")===k}" aria-label="Schrift ${l}"><span class="${c}">A</span></button>`).join("")}</div>`;
function setSize(k){if(k==="m")delete document.documentElement.dataset.size;else document.documentElement.dataset.size=k;try{localStorage.setItem(SIZE_KEY,k)}catch(e){}$("#size-side").innerHTML=sizeCtl();render();}
try{const k=localStorage.getItem(SIZE_KEY);if(k==="l"||k==="xl")document.documentElement.dataset.size=k;}catch(e){}
$("#size-side").innerHTML=sizeCtl();
$("#size-side").addEventListener("click",e=>{const b=e.target.closest("[data-size]");if(b)setSize(b.dataset.size);});
let tT=null;function toast(text,undo){const t=$("#toast");t.innerHTML=`<span></span>${undo?'<button type="button">Rückgängig</button>':""}`;t.firstChild.textContent=text;t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>t.hidden=true,6000);const b=t.querySelector("button");if(b)b.addEventListener("click",()=>{t.hidden=true;undo();});}
$("#viewer-x").addEventListener("click",()=>{$("#viewer").hidden=true;});
$("#viewer").addEventListener("click",e=>{if(e.target.id==="viewer")$("#viewer").hidden=true;});
addEventListener("hashchange",()=>{if(!location.hash.startsWith("#v-units"))state.unit=null;if(state.only&&location.hash!=="#"+state.only.page)state.only=null;render();scrollTo(0,0);});
/* ================= Hauswerk: echte Daten, Einrichtung, Einstellungen ================= */
function blank(){return {v:7,session:null,house:{name:"",city:"",street:""},units:[],tenants:[],houseMeters:[],notices:[],messages:[],damages:[],assign:[],reports:[],unitLog:[],protocols:[],
  cleaning:{areas:["Treppenhaus","Kellerflur und Hauseingang"],rhythm:1,winter:false,overrides:{},done:{},swaps:[]},waste:BE.defaults.waste(),crafts:[],market:[],emerg:BE.defaults.emerg(),
  janitor:{name:"",company:"",phone:""},home:BE.defaults.home({}),role:"owner",tenantView:null};}
const street=()=>S.house?.street||"";
const isLive=()=>!!(S.session&&S.session.live);
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode(prefix){const a=new Uint32Array(8);crypto.getRandomValues(a);const s=[...a].map(x=>ALPH[x%ALPH.length]).join("");return `${prefix}-${s.slice(0,4)}-${s.slice(4)}`;}
const appUrl=()=>location.origin+location.pathname;
function inviteText(t){const u=unitById(t.unit);return `Hallo ${t.name},\n\ndu bist zu Hauswerk eingeladen, der App für dein Haus (${street()} ${u?.hnr||""}, ${short(u)}).\n\nSo meldest du dich an:\n1. Öffne ${appUrl()}?code=${encodeURIComponent(t.code)}\n2. Wähle „Mieter“\n3. Dein Einladungscode: ${t.code}\n\nDort kannst du Schäden melden, Zählerstände eintragen, Nachrichten schreiben und siehst Aushänge, Müll- und Putztermine.\n\nViele Grüße`;}
function shareInvite(t){const text=inviteText(t);if(navigator.share){navigator.share({title:"Einladung zu Hauswerk",text}).catch(()=>{});}else{location.href=`mailto:${encodeURIComponent(t.email||"")}?subject=${encodeURIComponent("Einladung zu Hauswerk")}&body=${encodeURIComponent(text)}`;}}
function mailInvite(t){location.href=`mailto:${encodeURIComponent(t.email||"")}?subject=${encodeURIComponent("Einladung zu Hauswerk")}&body=${encodeURIComponent(inviteText(t))}`;}
function inviteBox(t){if(!t||!t.active||t.linked||S.demo&&false)return "";return `<div class="callout"><b>${esc(t.name)} ist noch nicht angemeldet.</b> Einladungscode <b class="mono">${esc(t.code)}</b><div class="row" style="margin-top:8px"><button type="button" class="primary" data-invmail="${t.id}">Per E-Mail einladen</button><button type="button" data-invshare="${t.id}">Teilen (WhatsApp, SMS …)</button><button type="button" data-invcopy="${t.id}">Code kopieren</button></div></div>`;}

/* ---------- Start und Anmeldung ---------- */
function ppKey(){return "hw.ppdraft."+(BE.info().pid||"demo");}
async function enter(pid){
  $("#view").innerHTML="";
  const pending=localStorage.getItem("hw.code");
  if(pending){try{await BE.acceptCode(pending,localStorage.getItem("hw.codename")||"");toast("Einladung angenommen. Willkommen!");}catch(e){toast(e.message);}localStorage.removeItem("hw.code");}
  const r=await BE.load(pid);
  if(!r){const intent=localStorage.getItem("hw.intent");const u=await BE.currentUser();S=blank();
    if(intent==="tenant"||intent==="janitor"){S.session=null;state.auth={role:intent,mode:"login",err:"Dein Konto ist angemeldet, aber noch mit keinem Haus verbunden. Gib deinen Einladungscode ein."};render();return;}
    S.session={role:intent==="owner"?"owner":"landlord",name:u?.user_metadata?.name||"",email:u?.email||"",onboarding:true};state.ob=state.ob||{houses:"1",per:"4"};render();return;}
  S=r.S;state.places=r.places;try{const d=JSON.parse(localStorage.getItem(ppKey())||"null");if(d)S.ppDraft=d;}catch(e){}
  if(location.hash&&!/^#[a-z]-/.test(location.hash))history.replaceState(null,"",location.pathname);
  render();
}
async function boot(){
  BE.onError(e=>{const m=String(e.message||e);if(m.includes("HW_PLAN_LIMIT")){toast("Für weitere Wohnungen brauchst du ein Abo. Du findest es unter Einstellungen.");BE.load().then(r=>{if(r){S=r.S;render();}}).catch(()=>{});return;}
    toast("Speichern hat nicht geklappt: "+m+". Bitte Internetverbindung prüfen, dann neu laden.");});
  BE.onRemote(async()=>{if(!isLive())return;try{const keep={dr:S.ppDraft};const r=await BE.load();if(r){S=r.S;if(keep.dr)S.ppDraft=keep.dr;render();}}catch(e){console.error(e);}});
  if(/type=recovery|^#neues-passwort/.test(location.hash)){state.auth={role:null,mode:"newpw",err:""};}
  if(BE.configured){try{const u=await BE.currentUser();if(u&&!state.auth){await enter();return;}}catch(e){console.error(e);toast("Verbindung zum Server fehlgeschlagen.");}}
  const d=BE.loadDemo();if(d&&d.session&&d.demo){BE.startDemo();S=d;}
  render();
}
function logout(){closeSheet();if(S.demo){BE.clearDemo();S=blank();state.auth=null;location.hash="";render();toast("Demo beendet.");return;}
  BE.signOut().finally(()=>{S=blank();state.auth=null;location.hash="";render();toast("Abgemeldet.");});}
function resetDemo(){if(!S.demo)return;const ses=S.session;S=demo();S.demo=true;S.session=ses;if(ses){S.role=ses.role;if(ses.tenantId&&tenantById(ses.tenantId))S.tenantView=ses.tenantId;}state.unit=null;state.mscan=null;save();location.hash="";render();toast("Demo zurückgesetzt.");}

/* ---------- Einrichtung neuer Konten ---------- */
const FLOOR_LABELS=["EG links","EG rechts","1. OG links","1. OG rechts","2. OG links","2. OG rechts","3. OG links","3. OG rechts","4. OG links","4. OG rechts","DG links","DG rechts"];
const floorOf=l=>l.startsWith("EG")?"Erdgeschoss":l.startsWith("DG")?"Dachgeschoss":l.replace(/ (links|rechts)$/,"").replace("OG","Obergeschoss");
function onboardHtml(){const own=S.session.role==="owner";const o=state.ob||{};const err=o.err?`<div class="callout warnc" role="alert">${esc(o.err)}</div>`:"";
  return `<div class="acard"><div class="alogo"><span class="logo big" aria-hidden="true">${icon("home")}</span><b>Hauswerk</b></div>
  <h1>${own?"Dein Zuhause":"Dein Haus"}</h1><p class="muted" style="margin:0">${own?"Ein paar Angaben, dann ist alles eingerichtet. Wartungsplan und Notrufnummern sind schon vorbereitet.":"Leg dein erstes Haus an. Weitere Häuser und Wohnungen kannst du jederzeit ergänzen."}</p>${err}
  <form id="f-onboard" class="aform">
    ${own?`<label>Name (für dich)<input name="name" required value="${esc(o.name||"Mein Zuhause")}"></label>`:`<label>Name der Verwaltung oder Wohnanlage<input name="name" required value="${esc(o.name||S.session.name||"")}" placeholder="z. B. Wohnanlage Lindenstraße"></label>`}
    <label>Straße${own?" und Hausnummer":" (ohne Hausnummer)"}<input name="street" required autocomplete="address-line1" value="${esc(o.street||"")}" placeholder="${own?"z. B. Am Hang 3":"z. B. Lindenstraße"}"></label>
    <div class="fields"><label style="flex:0 1 120px">PLZ<input name="postcode" required inputmode="numeric" pattern="[0-9]{5}" autocomplete="postal-code" value="${esc(o.postcode||"")}"></label><label style="flex:1 1 180px">Ort<input name="city" required autocomplete="address-level2" value="${esc(o.city||"")}"></label></div>
    ${own?`<div class="fields"><label style="flex:1 1 140px">Baujahr<input name="built" type="number" min="1600" max="2100" value="${esc(o.built||"")}"></label><label style="flex:1 1 140px">Wohnfläche m²<input name="size" type="number" min="10" value="${esc(o.size||"")}"></label></div>`
    :`<label>Hausnummern (durch Komma)<input name="houses" required value="${esc(o.houses||"1")}" placeholder="z. B. 2, 4, 6"></label>
    <label>Wohnungen pro Haus<input name="per" type="number" min="1" max="12" required value="${esc(o.per||"4")}"></label>
    <p class="small muted" style="margin:0">Die Wohnungen heißen erst EG links, EG rechts, 1. OG links und so weiter. Namen, Größe und Zimmer änderst du später unter Wohnungen.</p>`}
    <button class="primary big" type="submit" ${o.busy?"disabled":""}>${o.busy?"Wird eingerichtet…":"Fertig, los geht's"}</button></form>
  <button type="button" class="linkbtn" data-logout>Abmelden</button></div>`;}
function wireOnboard(){
  on("#f-onboard","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const own=S.session.role==="owner";state.ob={...d,busy:true};render();
    try{const x=blank();x.house={name:d.name.trim(),street:d.street.trim(),postcode:d.postcode,town:d.city.trim(),city:`${d.postcode} ${d.city.trim()}`,built:Number(d.built)||""};
      if(own){x.home=BE.defaults.home({name:d.name.trim(),postcode:d.postcode,city:d.city.trim()});x.home.built=Number(d.built)||"";x.home.size=Number(d.size)||"";x.home.waste=BE.defaults.waste();}
      else{const hs=String(d.houses).split(/[,;\s]+/).map(s=>s.trim()).filter(Boolean);const per=Math.max(1,Math.min(12,Number(d.per)||1));
        hs.forEach(h=>{for(let i=0;i<per;i++){const l=per===1?"Wohnung":FLOOR_LABELS[i];x.units.push({id:BE.uuid(),hnr:h,name:`Nr. ${h}, ${l}`,size:0,rooms:0,floor:per===1?"":floorOf(l),tenant:null,lease:null,meters:[],circuits:[],devices:[],docs:[],tenancies:[]});}});}
      S=x;S.session={role:own?"owner":"landlord",name:"",email:"",live:true};
      await BE.createProperty(own?"eigenheim":"vermietung",{name:d.name.trim(),street:d.street.trim(),postcode:d.postcode,city:d.city.trim(),memberName:d.name.trim()},S);
      state.ob=null;localStorage.removeItem("hw.intent");await enter();toast(own?"Eingerichtet. Willkommen bei Hauswerk!":"Haus angelegt. Als Nächstes: Mieter anlegen und einladen.");
    }catch(err){console.error(err);state.ob={...d,busy:false,err:"Das hat nicht geklappt: "+(err.message||err)};S.session={role:own?"owner":"landlord",onboarding:true,name:"",email:""};render();}});
}

/* ---------- Einstellungen ---------- */
// Preise laut Businessplan: Vermieter 1. Wohnung gratis, dann 1 € je Wohnung und Monat bei Jahreszahlung (1,20 € monatlich),
// ab der 11. Wohnung 0,70 €, Eigenheim Plus 24,90 € im Jahr
// Staffel (Jan 06.12.): ab der 11. Wohnung 0,70 € (monatlich 0,84 €). Der alte Mengenpreis ab 50 Wohnungen gilt nur, wenn er günstiger ist.
const PRICES={wegUnit:0.3,unitYear:1.0,unitMonth:1.2,tierFrom:11,tierYear:0.7,tierMonth:0.84,bulkFrom:50,bulkYear:0.8,bulkMin:40,ownerPlusYear:24.9,monthMin:5};
function priceFor(n,yearly){n=Math.max(0,Math.floor(Number(n)||0));if(n<=1)return 0;const hi=Math.max(0,n-PRICES.tierFrom+1),lo=n-1-hi;
  const t=Math.round((lo*(yearly?PRICES.unitYear:PRICES.unitMonth)+hi*(yearly?PRICES.tierYear:PRICES.tierMonth))*100)/100;
  if(n<PRICES.bulkFrom)return t;const v=Math.max(PRICES.bulkMin,n*PRICES.bulkYear);return Math.min(t,yearly?v:Math.round(v*1.2*100)/100);}
function settingsView(){const adm=S.role==="landlord"||S.role==="owner";const h=S.house||{};const sd=state.setData||{};
  if(isLive()&&!state.setLoading&&!state.setData){state.setLoading=true;Promise.all([adm?BE.listMembers().catch(()=>[]):[],adm?BE.planInfo().catch(()=>null):null,BE.isOperator().catch(()=>false)]).then(async([members,plan,op])=>{state.setData={members,plan};state.isOp=op;if(op)state.opList=await BE.opList().catch(()=>[]);state.setLoading=false;render();});}
  const units=S.units.length;const plan=sd.plan?.plan||"free";
  const withRef=link=>link?`${link}?client_reference_id=${encodeURIComponent(BE.info().pid||"")}&prefilled_email=${encodeURIComponent(S.session.email||"")}`:"";
  const payUrl=withRef(S.role==="owner"?import.meta.env.VITE_STRIPE_LINK_OWNER:(priceFor(units,false)>=PRICES.monthMin?import.meta.env.VITE_STRIPE_LINK_LANDLORD:""));
  const payUrlYear=S.role==="owner"?"":withRef(import.meta.env.VITE_STRIPE_LINK_LANDLORD_YEAR);
  return `<h2>Einstellungen</h2>
  ${adm?`<section class="box"><h3>${S.role==="owner"?"Dein Haus":"Haus und Verwaltung"}</h3><form class="add" id="f-house" style="border:0;padding:0">
    <label style="flex:2 1 240px">Name<input name="name" required value="${esc(h.name||"")}"></label>
    <label style="flex:2 1 240px">Straße<input name="street" required value="${esc(h.street||"")}"></label>
    <label style="flex:0 1 110px">PLZ<input name="postcode" value="${esc(h.postcode||"")}"></label><label style="flex:1 1 160px">Ort<input name="town" value="${esc(h.town||h.city||"")}"></label>
    <button type="submit">Speichern</button></form>${S.role==="landlord"?`<div class="row" style="margin-top:10px;align-items:center;gap:10px">${logoSrc()?`<img src="${logoSrc()}" alt="Logo" style="max-height:40px;max-width:160px">`:""}<label class="small" style="margin:0">${logoSrc()?"Logo ändern":"Eigenes Logo für Briefe"}<input type="file" id="logo-up" accept="image/png,image/jpeg,image/webp"></label>${logoSrc()?`<button type="button" class="ghost" id="logo-del">Entfernen</button>`:""}</div><p class="small muted" style="margin:4px 0 0">Erscheint oben rechts auf Briefen, Abrechnungen und Aushängen.</p>`:""}</section>`:""}
  ${S.role==="landlord"?`<section class="box"><div class="slist"><button type="button" class="srow" data-open="v-tenants|__team"><span class="dot p-ok"></span><span class="sm"><b>Personen und Rollen</b><span>Verwaltung, Hausmeister und Zugänge</span></span><span></span><span class="go">›</span></button></div></section><section class="box"><div class="row spread"><h3>WEG-Verwaltung</h3><button type="button" id="wegon" class="${S.weg?.on?"":"primary"}">${S.weg?.on?"Ausschalten":"Einschalten"}</button></div><p class="small muted" style="margin:0">Für Eigentümergemeinschaften: Eigentümer mit Anteilen, Wirtschaftsplan und Hausgeld, Jahresabrechnung mit Vermögensbericht, Eigentümerversammlung mit Einladung und Niederschrift, Beschluss-Sammlung. Für Verwaltungen mit Modultarif kostet das Modul 0,30 € je Einheit und Monat; im Wohnungspreis privater Vermieter ist es enthalten.</p></section>`:""}
  ${adm?`<section class="box"><div class="row spread"><h3>Abo</h3><span class="pill ${plan==="free"?"p-mute":"p-ok"}">${plan==="free"?"kostenlos":"aktiv"}</span></div>
    ${S.role==="owner"?`<p style="margin:0">Hauswerk für dein Eigenheim ist kostenlos. <b>Eigenheim Plus</b> für ${eur(PRICES.ownerPlusYear)} im Jahr bringt die <b>Hausakte als PDF</b> (für Versicherung, Bank, Verkauf oder Erben) und die <b>Steuerhilfe für Handwerkerrechnungen</b> nach § 35a EStG mit Jahresübersicht. Alles andere bleibt kostenlos.${S.plus&&!S.demo?" Eigenheim Plus ist bei dir gerade aktiv.":""}</p>`
    :`<p style="margin:0">Die erste Wohnung ist kostenlos. Die 2. bis 10. Wohnung kostet je ${eur(PRICES.unitYear)} im Monat bei jährlicher Zahlung oder ${eur(PRICES.unitMonth)} bei monatlicher Zahlung, ab der 11. je ${eur(PRICES.tierYear)} oder ${eur(PRICES.tierMonth)} (monatlich ab ${eur(PRICES.monthMin)} je Rechnung, sonst jährlich). Neue Häuser testen 30 Tage alles kostenlos. Mieter und Hausmeister zahlen nie etwas.</p>
    <p style="margin:0">Du hast <b>${units}</b> Wohnung${units===1?"":"en"}: ${units<=1?"<b>kostenlos</b>":`<b>${eur(priceFor(units,true))}</b> im Monat bei jährlicher Zahlung (${eur(priceFor(units,true)*12)} im Jahr)${priceFor(units,false)>=PRICES.monthMin?` oder ${eur(priceFor(units,false))} bei monatlicher Zahlung`:""}`}.</p>`}
    ${plan==="free"&&(payUrl||payUrlYear)?`<div class="row">${payUrlYear?`<a class="btn primary" href="${esc(payUrlYear)}" target="_blank" rel="noopener">Jährlich zahlen</a>`:""}${payUrl?`<a class="btn ${payUrlYear?"":"primary"}" href="${esc(payUrl)}" target="_blank" rel="noopener">${payUrlYear?"Monatlich zahlen":"Abo abschließen"}</a>`:""}<span class="small muted">sicher über Stripe</span></div>`:plan==="free"?'<p class="small muted" style="margin:0">Bezahlen ist bald möglich. Bis dahin ist alles kostenlos.</p>':`<p class="small muted" style="margin:0">Aktiv bis ${esc(fmtD(sd.plan?.plan_until||""))}. <a href="vertrag.html">Verträge hier kündigen</a> · <a href="vertrag.html?a=widerruf">Vertrag widerrufen</a></p>`}</section>`:""}
  ${S.role==="landlord"&&sd.plan?`<section class="box"><h3>Umfang</h3><p style="margin:0">${sd.plan.allows===Infinity?(BE.trialEnds(sd.plan)&&BE.trialEnds(sd.plan)>today()?`Testzeit: Alles ist frei bis ${fmtD(BE.trialEnds(sd.plan))}.`:"Unbegrenzt."):`Dein Tarif umfasst <b>${sd.plan.allows}</b> Wohnung${sd.plan.allows===1?"":"en"}.`}${Array.isArray(S.modules)?` Gebuchte Module: ${S.modules.map(k=>esc(MODULES[k]||k)).join(", ")||"nur Basis"}.`:""}</p></section>`:""}
  ${state.isOp?opBox():""}
  <section class="box"><h3>Konto</h3><div class="pairs"><span>E-Mail</span><b>${esc(S.session.email||"–")}</b><span>Rolle</span><b>${esc(ROLE_LABEL[S.session.role]||"")}</b></div>
    ${state.places&&state.places.length>1?`<label class="small muted" style="display:flex;flex-direction:column;gap:4px">Haus wechseln<select id="placesel">${state.places.map(p=>`<option value="${p.pid}" ${p.pid===BE.info().pid?"selected":""}>${esc(p.name)} (${esc({owner:"Eigentümer",manager:"Verwaltung",janitor:"Hausmeister",tenant:"Mieter"}[p.role])})</option>`).join("")}</select></label>`:""}
    <div class="row"><span class="small muted">Schriftgröße</span>${sizeCtl()}</div>
    <div class="row">${isLive()?`<button type="button" id="exportme">Meine Daten herunterladen</button>`:""}<button type="button" data-logout>Abmelden</button></div></section>
  ${isLive()?`<section class="box dangerbox"><h3>Konto löschen</h3>${state.delme?`<p style="margin:0"><b>Wirklich löschen?</b> Dein Login wird entfernt. ${adm?"Häuser, die nur du verwaltest, werden mit allen Daten gelöscht.":"Deine Daten in der Wohnungsakte bleiben beim Vermieter."} Das lässt sich nicht rückgängig machen.</p><div class="row"><button type="button" class="danger" id="delmeok">Endgültig löschen</button><button type="button" id="delmeno">Abbrechen</button></div>`:`<div class="row"><button type="button" class="ghost" id="delme">Konto löschen</button></div>`}</section>`:""}
  <p class="small muted" style="margin:0"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a> · <a href="agb.html">AGB</a>${adm?' · <a href="avv.html">Auftragsverarbeitung (AVV)</a>':""} · <a href="vertrag.html">Verträge hier kündigen</a> · <a href="vertrag.html?a=widerruf">Vertrag widerrufen</a></p>`;}
V["v-set"]=settingsView;V["o-set"]=settingsView;V["h-set"]=settingsView;V["t-set"]=settingsView;
function wireExtra(){
  on("[data-invmail]","click",(e,b)=>mailInvite(tenantById(b.dataset.invmail)));
  on("[data-invshare]","click",(e,b)=>shareInvite(tenantById(b.dataset.invshare)));
  on("[data-invcopy]","click",(e,b)=>{navigator.clipboard?.writeText(tenantById(b.dataset.invcopy).code);toast("Code kopiert.");});
  on("[data-copy]","click",(e,b)=>{navigator.clipboard?.writeText(b.dataset.copy);toast("Kopiert.");});
  on("#f-house","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>{Object.assign(S.house,{name:d.name.trim(),street:d.street.trim(),postcode:d.postcode.trim(),town:d.town.trim(),city:`${d.postcode.trim()} ${d.town.trim()}`.trim()});if(S.role==="owner"){S.home.name=d.name.trim();S.home.city=S.house.city;}});toast("Gespeichert.");});
  on("#logo-up","change",async(e,f)=>{const file=f.files&&f.files[0];if(!file)return;if(!file.type.startsWith("image/")){toast("Bitte ein Bild wählen.");return;}const v=await logoFrom(file);if(!v){toast("Das Bild ließ sich nicht lesen.");return;}change(()=>{S.house.logo=v;});toast("Logo gespeichert.");});
  on("#logo-del","click",()=>{change(()=>{delete S.house.logo;});toast("Logo entfernt.");});
  on("#f-janitor","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>Object.assign(S.janitor,{name:d.name.trim(),company:d.company.trim(),phone:d.phone.trim()}));toast("Gespeichert.");});
  on("#jinv","click",async()=>{try{state.jcode=await BE.createInvite("janitor",S.janitor.name||"");render();}catch(e){toast("Das hat nicht geklappt: "+e.message);}});
  on("[data-rmmember]","click",async(e,b)=>{try{await BE.removeMember(b.dataset.rmmember);state.setData=null;state.team=null;state.rmAsk=null;render();toast("Zugang entfernt.");}catch(err){toast(err.message);}});
  on("#placesel","change",async(e,s)=>{state.setData=null;await enter(s.value);location.hash="";});
  on("#exportme","click",async()=>{try{const d=await BE.exportData();const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:"application/json"}));a.download="hauswerk-meine-daten.json";a.click();}catch(err){toast(err.message);}});
  on("#delme","click",()=>{state.delme=true;render();});on("#delmeno","click",()=>{state.delme=false;render();});
  on("#delmeok","click",async()=>{try{await BE.deleteAccount();S=blank();state.delme=false;location.hash="";render();toast("Dein Konto wurde gelöscht.");}catch(err){toast(err.message);}});
  on("[data-print]","click",()=>window.print());
  on("[data-file]","click",async(e,b)=>{const f=b.dataset.file;if(!f){toast("Zu diesem Eintrag ist noch keine Datei hinterlegt.");return;}
    if(/^data:text\/html|\.html(\?|$)/.test(f)){const w=window.open("","_blank");try{const t=await (await fetch(f)).text();const url=URL.createObjectURL(new Blob([t],{type:"text/html"}));if(w)w.location=url;else window.open(url,"_blank");}catch{w&&w.close();toast("Die Datei konnte nicht geladen werden.");}return;}
    window.open(f,"_blank","noopener");});
  // Wohnungen
  on("#f-unitnew","submit",async(e,f)=>{e.preventDefault();const d=fd(f);if(!(await canAddUnits(1)))return;const u={id:BE.uuid(),hnr:d.hnr.trim(),name:`Nr. ${d.hnr.trim()}, ${d.label.trim()}`,size:Number(d.size)||0,rooms:Number(d.rooms)||0,floor:d.floor,tenant:null,lease:null,meters:[],circuits:[],devices:[],docs:[],tenancies:[]};change(()=>{S.units.push(u);state.unitnew=false;});toast("Wohnung angelegt.");});
  on("#unitnewbtn","click",()=>{state.unitnew=!state.unitnew;render();});
  on("#f-unitedit","submit",(e,f)=>{e.preventDefault();const d=fd(f);const u=unitById(state.unit);change(()=>{u.hnr=d.hnr.trim();u.name=`Nr. ${u.hnr}, ${d.label.trim()}`;u.floor=d.floor;u.size=Number(d.size)||0;u.rooms=Number(d.rooms)||0;});toast("Gespeichert.");});
  on("#unitdel","click",(e,b)=>{const u=unitById(state.unit);if(u.tenant){toast("Erst den Auszug des Mieters eintragen.");return;}if(!b.dataset.sure){b.dataset.sure="1";b.textContent="Wirklich löschen? Nochmal tippen";return;}
    change(()=>{S.units=S.units.filter(x=>x.id!==u.id);S.unitLog=S.unitLog.filter(x=>x.unit!==u.id);S.tenants=S.tenants.filter(t=>t.unit!==u.id);state.unit=null;});toast("Wohnung gelöscht.");});
  on("#f-meternew","submit",(e,f)=>{e.preventDefault();const d=fd(f);const list=state.unit?unitById(state.unit).meters:S.role==="owner"?S.home.meters:S.houseMeters;change(()=>list.push({id:BE.uuid(),type:d.type,no:d.no.trim(),unit:d.unit,price:Number(String(d.price).replace(",","."))||0,readings:d.v?[{d:d.d||today(),v:Number(String(d.v).replace(",",".")),by:"Erstablesung"}]:[]}));toast("Zähler angelegt.");});
  on("#f-reading","submit",(e,f)=>{e.preventDefault();const d=fd(f);const all=[...S.units.flatMap(u=>u.meters),...S.houseMeters,...(S.home?.meters||[])];const m=all.find(x=>x.id===d.m);if(!m)return;{const v=deNum(d.v),dd=d.d||today();const err=readingErr(m,v,dd);if(err){toast(err);return;}}change(()=>addReading(m,{d:d.d||today(),v:deNum(d.v),by:S.session.name||"Ablesung"}));toast("Zählerstand gespeichert.");});
  on("#f-circnew","submit",(e,f)=>{e.preventDefault();const d=fd(f);const c={no:d.no.trim(),rating:d.rating.trim(),label:d.label.trim(),fi:!!d.fi};if(state.unit&&S.role==="landlord")change(()=>unitById(state.unit).circuits.push(c));else change(()=>S.home.circuits.push({...c,area:d.area.trim()||"Hauptverteiler",parent:d.parent||""}));toast("Eingetragen.");});
  on("[data-circdel]","click",(e,b)=>{const i=Number(b.dataset.circdel);const list=state.unit&&S.role==="landlord"?unitById(state.unit).circuits:S.home.circuits;change(()=>list.splice(i,1));});
  on("#f-devnew","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>unitById(state.unit).devices.push({name:d.name.trim(),info:d.info.trim()}));});
  on("[data-devdel]","click",(e,b)=>change(()=>unitById(state.unit).devices.splice(Number(b.dataset.devdel),1)));
  on("#f-docnew","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const file=f.querySelector("[name=file]").files[0];if(file&&file.size>8e6){toast("Die Datei ist größer als 8 MB.");return;}
    const data=file?(file.type.startsWith("image/")?await toData(file):await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file);})):"";
    change(()=>unitById(state.unit).docs.push({id:BE.uuid(),t:d.t.trim(),d:d.d||today(),scope:d.scope,file:data}));toast("Dokument gespeichert.");});
  on("[data-docdel]","click",(e,b)=>{const u=unitById(state.unit);change(()=>u.docs=u.docs.filter(x=>x.id!==b.dataset.docdel));});
  // Notdienste
  on("#f-utilnew","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>S.emerg.utilities.push({id:BE.uuid(),kind:d.kind,org:d.org.trim(),phone:d.phone.trim(),src:d.src.trim(),tenant:true}));toast("Nummer gespeichert.");});
  on("[data-utildel]","click",(e,b)=>change(()=>S.emerg.utilities=S.emerg.utilities.filter(u=>u.id!==b.dataset.utildel)));
  // Eigenheim-Verträge
  on("#f-contractnew","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>S.home.contracts.push({id:BE.uuid(),kind:d.kind.trim(),provider:d.provider.trim(),no:d.no.trim(),premium:Number(String(d.premium).replace(",","."))||0,pay:d.pay,due:d.due||"",until:d.until||"",notice:Number(d.notice)||0}));toast("Vertrag gespeichert.");});
  on("[data-contractdel]","click",(e,b)=>change(()=>S.home.contracts.splice(Number(b.dataset.contractdel),1)));
  // Müll: ICS-Datei und Standorte
  on("#f-ics","submit",async(e,f)=>{e.preventDefault();const file=f.querySelector("[name=ics]").files[0];if(!file)return;const W=S.role==="owner"?S.home.waste:S.waste;
    const txt=await file.text();const ev=parseIcs(txt);if(!ev.length){toast("In der Datei wurden keine Termine gefunden.");return;}
    const guess=s=>{const l=s.toLowerCase();return /bio/.test(l)?"Biomüll":/papier|ppk|blau/.test(l)?"Papiertonne":/gelb|lvp|verpack|wertstoff/.test(l)?"Gelbe Tonne":/rest|haus|grau|schwarz/.test(l)?"Restmüll":null;};
    const map={};ev.forEach(x=>{if(!(x.s in map)){const g=guess(x.s);map[x.s]=g&&W.bins.some(b=>b.type===g)?g:(W.bins.find(b=>b.type.toLowerCase().includes(x.s.toLowerCase()))?.type||"ignorieren");}});
    change(()=>{W.source={provider:"ics",file:file.name,map,last:Date.now()};W.raw=ev;W.dates=ev.map(x=>({type:map[x.s],date:x.d})).filter(x=>x.type!=="ignorieren").sort((a,b)=>a.date.localeCompare(b.date));});
    toast(`${W.dates.filter(d=>d.date>=today()).length} kommende Termine importiert.`);});
  on("[data-binloc]","change",(e,i)=>{const W=S.role==="owner"?S.home.waste:S.waste;change(()=>W.bins[Number(i.dataset.binloc)].loc=i.value);});
}
function parseIcs(txt){const lines=txt.replace(/\r?\n[ \t]/g,"").split(/\r?\n/);const out=[];let cur=null;
  for(const l of lines){if(l==="BEGIN:VEVENT")cur={};else if(l==="END:VEVENT"){if(cur&&cur.d&&cur.s)out.push(cur);cur=null;}else if(cur){const m=l.match(/^(DTSTART|SUMMARY)[^:]*:(.*)$/);if(m){if(m[1]==="DTSTART"){const v=m[2].replace(/[^0-9]/g,"");if(v.length>=8)cur.d=`${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}`;}else cur.s=m[2].replace(/\\,/g,",").replace(/\\n/g," ").trim();}}}
  return out;}
function remapWaste(W){if(W.raw&&W.source?.map)W.dates=W.raw.map(x=>({type:W.source.map[x.s],date:x.d})).filter(x=>x.type&&x.type!=="ignorieren").sort((a,b)=>a.date.localeCompare(b.date));}

/* ---------- Formulare für die Ansichten ---------- */
const METER_TYPES=[["Strom","kWh",0.34],["Gas","m³",1.15],["Wasser kalt","m³",4.4],["Wasser warm","m³",9],["Wärme","kWh",0.14],["Heizkostenverteiler","Einheiten",0]];
function meterForms(meters){return `<details><summary>Zähler hinzufügen</summary><form class="add" id="f-meternew" style="border:0;padding:8px 0 0">
  <label style="flex:1 1 150px">Art<select name="type" onchange="this.form.unit.value=this.selectedOptions[0].dataset.u">${METER_TYPES.map(([t,u])=>`<option data-u="${u}">${t}</option>`).join("")}</select></label>
  <label style="flex:2 1 180px">Zählernummer<input name="no" required></label><label style="flex:0 1 110px">Einheit<input name="unit" value="kWh" required></label>
  <label style="flex:0 1 120px">Preis je Einheit €<input name="price" inputmode="decimal" placeholder="0,34"></label><label style="flex:0 1 140px">Stand heute<input name="v" inputmode="decimal"></label><button class="primary" type="submit">Anlegen</button></form></details>
  ${meters.length?`<details><summary>Zählerstand eintragen</summary><form class="add" id="f-reading" style="border:0;padding:8px 0 0"><label style="flex:2 1 220px">Zähler<select name="m">${meters.map(m=>`<option value="${m.id}">${esc(m.type)} · ${esc(m.no)}</option>`).join("")}</select></label><label style="flex:0 1 160px">Datum<input name="d" type="date" value="${today()}"></label><label style="flex:0 1 160px">Stand<input name="v" inputmode="decimal" required></label><button class="primary" type="submit">Speichern</button></form></details>`:""}`;}
function circuitForm(own){return `<details><summary>Sicherung eintragen</summary><form class="add" id="f-circnew" style="border:0;padding:8px 0 0">${own?`<label style="flex:1 1 150px">Bereich<input name="area" placeholder="z. B. Keller"></label>`:""}<label style="flex:0 1 90px">Nr.<input name="no" required placeholder="F1"></label><label style="flex:0 1 120px">Typ<input name="rating" placeholder="B16"></label><label style="flex:2 1 200px">Stromkreis<input name="label" required placeholder="z. B. Küche Arbeitsplatte"></label>${own?`<label style="flex:0 1 110px">hängt an FI<input name="parent" placeholder="Q1"></label>`:""}<label class="chk" style="flex:0 1 auto!important"><input type="checkbox" name="fi"> FI-Schalter</label><button class="primary" type="submit">Eintragen</button></form></details>`;}
function wasteEditBox(W){return `<section class="box"><h3>Abfuhrtermine importieren</h3><p class="small muted" style="margin:0">Fast jeder Entsorger bietet den Abfuhrkalender als Kalender-Datei (ICS) zum Herunterladen an. Lade sie hier hoch, Hauswerk ordnet die Termine den Tonnen zu.${W.source?.provider==="ics"?` Zuletzt importiert: ${esc(W.source.file||"")} am ${esc(fmtT(W.source.last))}.`:""}</p>
  <form class="add" id="f-ics" style="border:0;padding:0"><label style="flex:1 1 260px">Kalender-Datei (.ics)<input name="ics" type="file" accept=".ics,text/calendar" required></label><button class="primary" type="submit">Importieren</button></form>
  ${W.source?.map?`<div class="ftbl"><table class="keep"><thead><tr><th>Name beim Entsorger</th><th>Tonne in Hauswerk</th></tr></thead><tbody>${Object.entries(W.source.map).map(([k,v])=>`<tr><td>${esc(k)}</td><td><select data-wmap="${esc(k)}">${W.bins.map(b=>`<option ${b.type===v?"selected":""}>${esc(b.type)}</option>`).join("")}<option ${v==="ignorieren"?"selected":""}>ignorieren</option></select></td></tr>`).join("")}</tbody></table></div>`:""}
  <h3 style="font-size:1rem">Standorte der Tonnen</h3><div class="fields">${W.bins.map((b,i)=>`<label style="flex:1 1 200px">${esc(b.type)}<input data-binloc="${i}" value="${esc(b.loc||"")}" placeholder="z. B. Hof, links"></label>`).join("")}</div></section>`;}


/* ================= Nebenkostenabrechnung (Betriebskosten nach BetrKV, Heizkosten nach HeizkostenV) ================= */
const NK_KINDS=["Grundsteuer","Wasser und Abwasser","Heizung","Warmwasser","Aufzug","Straßenreinigung","Müllabfuhr","Gebäudereinigung","Gartenpflege","Allgemeinstrom (Beleuchtung)","Schornsteinfeger","Gebäudeversicherung","Haftpflichtversicherung","Hauswart","Kabel/Antenne","Wartung Rauchmelder","Sonstige Betriebskosten"];
const NK_KEYS={area:"nach Wohnfläche",units:"nach Wohnungen",persons:"nach Personen",usage:"nach Verbrauch (Zähler)"};
const NK_DEFAULT_KEY={"Heizung":"usage","Warmwasser":"usage","Wasser und Abwasser":"usage","Müllabfuhr":"persons"};
const NK_DEFAULT_METER={"Heizung":"Wärme","Warmwasser":"Wasser warm","Wasser und Abwasser":"Wasser kalt"};
const dayN=s=>Math.round(D(s)/864e5);
function readingAt(m,date){const r=[...(m.readings||[])].sort((a,b)=>a.d.localeCompare(b.d));if(!r.length)return null;
  if(date<=r[0].d)return r[0].v;if(date>=r.at(-1).d)return r.at(-1).v;
  for(let i=1;i<r.length;i++)if(r[i].d>=date){const a=r[i-1],b=r[i];const f=(dayN(date)-dayN(a.d))/Math.max(1,dayN(b.d)-dayN(a.d));return a.v+(b.v-a.v)*f;}return r.at(-1).v;}
function usageOf(u,type,from,to){return u.meters.filter(m=>m.type===type).reduce((s,m)=>{const a=readingAt(m,from),b=readingAt(m,to);return s+(a==null||b==null?0:Math.max(0,b-a));},0);}
function nkState(){S.nk=S.nk||{periods:{}};return S.nk;}
function nkKey(){const y=state.nky||String(new Date().getFullYear()-1);const h=state.nkh&&houses().includes(state.nkh)?state.nkh:houses()[0]||"";return {y,h,key:y+"|"+h};}
function nkPeriod(){const {y,h,key}=nkKey();const N=nkState();if(!N.periods[key])N.periods[key]={from:`${y}-01-01`,to:`${y}-12-31`,costs:[],persons:{},varShare:70,sent:{}};return {y,h,key,P:N.periods[key]};}
// Rechnet die Abrechnung: für jede Mietzeit im Zeitraum den Anteil je Kostenart, Leerstand trägt der Vermieter
function nkCalc(P,h){
  const units=S.units.filter(u=>u.hnr===h&&!u.pseudo);const from=P.from,to=P.to;const days=dayN(to)-dayN(from)+1;
  const slots=[];
  units.forEach(u=>{const tcs=(u.tenancies||[]).filter(t=>(t.from||"0000")<=to&&(!t.to||t.to>=from));let covered=0;
    tcs.forEach(t=>{const a=t.from&&t.from>from?t.from:from,b=t.to&&t.to<to?t.to:to;const d=dayN(b)-dayN(a)+1;if(d<=0)return;covered+=d;
      const ten=t.tenant?tenantById(t.tenant):null;const lease=(ten&&ten.active&&u.tenant===ten.id)?u.lease:t.lease;
      slots.push({u,t,name:t.name,from:a,to:b,days:d,f:d/days,nk:Number(lease?.nk)||0,tenantId:t.tenant||t.id});});
    if(covered<days){const occ=slots.filter(x=>x.u===u).map(x=>[x.from,x.to]).sort((a,b)=>a[0].localeCompare(b[0]));let cur=from;
      const gap=(a,b)=>{const d=dayN(b)-dayN(a)+1;if(d>0)slots.push({u,t:null,name:"Leerstand (Vermieter)",from:a,to:b,days:d,f:d/days,nk:0,vacant:true});};
      occ.forEach(([a,b])=>{if(a>cur)gap(cur,addDays(a,-1));if(b>=cur)cur=addDays(b,1);});if(cur<=to)gap(cur,to);}});
  const sum=(arr,fn)=>arr.reduce((s,x)=>s+fn(x),0);
  const totalArea=sum(units,u=>Number(u.size)||0)||1;const totalUnits=units.length||1;
  const pers=s=>s.vacant?1:(Number(P.persons[s.tenantId])||1);const personDays=sum(slots,s=>pers(s)*s.days)||1;
  const CO2=co2Info(P,h),cl=co2Line(P);const lines=P.costs.map(c=>{const amt=(Number(c.amount)||0)-(CO2&&c===cl?CO2.landlordEur:0);const shares=new Map();
    if(c.key==="usage"){const type=c.meter||"Wärme";const tot=sum(units,u=>usageOf(u,type,from,addDays(to,1)));const varS=(c.key==="usage"&&/Heizung|Warmwasser/.test(c.kind)?(Number(P.varShare)||70):100)/100;
      slots.forEach(s=>{const fixed=amt*(1-varS)*((Number(s.u.size)||0)/totalArea)*s.f;const uu=usageOf(s.u,type,s.from,addDays(s.to,1));const variable=tot>0?amt*varS*(uu/tot):amt*varS*((Number(s.u.size)||0)/totalArea)*s.f;shares.set(s,fixed+variable);});}
    else if(c.key==="persons")slots.forEach(s=>shares.set(s,amt*pers(s)*s.days/personDays));
    else if(c.key==="units")slots.forEach(s=>shares.set(s,amt/totalUnits*s.f));
    else slots.forEach(s=>shares.set(s,amt*((Number(s.u.size)||0)/totalArea)*s.f));
    return {c,shares};});
  const res=slots.map(s=>{const items=lines.map(l=>({kind:l.c.kind,key:l.c.key,amount:Number(l.c.amount)||0,share:l.shares.get(s)||0}));const total=items.reduce((a,b)=>a+b.share,0);
    const months=s.days/ (days/12);const paid=s.vacant?0:Math.round(s.nk*months*100)/100;return {...s,items,total,paid,diff:paid-total};});
  return {slots:res,total:sum(P.costs,c=>Number(c.amount)||0),days};}
function nkLetter(r,P,h){const u=r.u;const due=addDays(P.to,365);return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Betriebskostenabrechnung ${esc(P.from.slice(0,4))}</title><style>body{font:14px/1.5 -apple-system,Segoe UI,sans-serif;max-width:760px;margin:30px auto;padding:0 20px;color:#111}table{width:100%;border-collapse:collapse}td,th{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}td.n,th.n{text-align:right}h1{font-size:22px}.sum td{font-weight:700;border-top:2px solid #111}</style></head><body>
  <p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>An: ${esc(r.name)}<br>${esc(street())} ${esc(u.hnr)}, ${esc(short(u))}</p>
  <h1>Betriebskostenabrechnung ${fmtD(P.from)} bis ${fmtD(P.to)}</h1>
  <p>Ihr Nutzungszeitraum: ${fmtD(r.from)} bis ${fmtD(r.to)} (${r.days} Tage). Wohnfläche ${num(u.size,1)} m².</p>
  <table><thead><tr><th>Kostenart</th><th>Verteilung</th><th class="n">Gesamtkosten Haus</th><th class="n">Ihr Anteil</th></tr></thead><tbody>
  ${r.items.map(i=>`<tr><td>${esc(i.kind)}</td><td>${esc(NK_KEYS[i.key])}</td><td class="n">${eur(i.amount)}</td><td class="n">${eur(i.share)}</td></tr>`).join("")}
  <tr class="sum"><td colspan="3">Ihre Kosten</td><td class="n">${eur(r.total)}</td></tr>
  <tr><td colspan="3">Ihre Vorauszahlungen</td><td class="n">${eur(r.paid)}</td></tr>
  <tr class="sum"><td colspan="3">${r.diff>=0?"Guthaben für Sie":"Nachzahlung"}</td><td class="n">${eur(Math.abs(r.diff))}</td></tr></tbody></table>
  <p>${r.diff>=0?"Das Guthaben überweisen wir Ihnen in den nächsten Wochen oder verrechnen es mit der nächsten Miete.":"Bitte überweisen Sie die Nachzahlung innerhalb von 30 Tagen nach Erhalt dieser Abrechnung."}</p>
  ${nkCompareHtml(r,P,h)}
  ${co2Letter(P,h,r)}
  ${nk35a(r)}
  <p style="font-size:12px;color:#555">Die Belege können Sie nach Absprache einsehen. Einwendungen gegen diese Abrechnung sind spätestens zwölf Monate nach Zugang mitzuteilen (§ 556 Abs. 3 BGB). Bei Heiz- und Warmwasserkosten wurden ${esc(String(P.varShare))} % nach Verbrauch und der Rest nach Wohnfläche verteilt (HeizkostenV).</p>
  <p style="font-size:12px;color:#555">Erstellt mit Hauswerk am ${fmtD(today())}. Abrechnungsfrist: Diese Abrechnung muss Ihnen bis ${fmtD(due)} zugehen.</p></body></html>`;}
V["v-nk"]=()=>{
  const {y,h,P}=nkPeriod();const R=nkCalc(P,h);const years=[0,1,2,3].map(i=>String(new Date().getFullYear()-i));
  const deadline=addDays(P.to,365);const dl=daysUntil(deadline);
  return `<div><div class="eyebrow">Betriebskosten nach BetrKV, Heizkosten nach HeizkostenV</div><h2>Nebenkostenabrechnung</h2></div>
  <section class="box filterbox"><div class="fstep"><span class="fnum">1</span><span class="flabel">Jahr und Haus</span></div>
    <div class="row"><div class="seg tabs">${years.map(x=>`<button type="button" data-nky="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div><div class="seg tabs">${houses().map(x=>`<button type="button" data-nkh="${esc(x)}" aria-pressed="${x===h}">${esc(street())} ${esc(x)}</button>`).join("")}</div></div>
    <div class="fields"><label style="flex:0 1 170px">Zeitraum von<input type="date" data-nkp="from" value="${P.from}"></label><label style="flex:0 1 170px">bis<input type="date" data-nkp="to" value="${P.to}"></label><label style="flex:0 1 220px">Heizung/Warmwasser nach Verbrauch<select data-nkp="varShare">${[50,60,70].map(v=>`<option value="${v}" ${Number(P.varShare)===v?"selected":""}>${v} %</option>`).join("")}</select></label></div>
    <p class="small ${dl<60?"err":"muted"}" style="margin:0">Die Abrechnung muss den Mietern bis <b>${fmtD(deadline)}</b> zugehen${dl>=0?` (noch ${dl} Tage)`:", die Frist ist abgelaufen: Nachforderungen sind dann meist ausgeschlossen"}.</p></section>
  <section class="box"><div class="fstep"><span class="fnum">2</span><span class="flabel">Kosten des Hauses (aus Rechnungen und Bescheiden)</span></div>
    ${P.costs.length?`<div class="ftbl"><table class="keep"><thead><tr><th>Kostenart</th><th>Verteilung</th><th style="width:8em">Betrag</th><th class="c-ck"></th></tr></thead><tbody>${P.costs.map((c,i)=>`<tr><td>${esc(c.kind)}</td><td><select data-nkck="${i}">${Object.entries(NK_KEYS).map(([k,l])=>`<option value="${k}" ${c.key===k?"selected":""}>${l}</option>`).join("")}</select>${c.key==="usage"?`<select data-nkcm="${i}" style="margin-top:4px">${METER_TYPES.map(([t])=>`<option ${c.meter===t?"selected":""}>${t}</option>`).join("")}</select>`:""}</td><td><input data-nkca="${i}" inputmode="decimal" value="${esc(String(c.amount).replace(".",","))}"></td><td class="c-ck"><button type="button" class="ghost mini" data-nkcdel="${i}" aria-label="Entfernen">✕</button></td></tr>`).join("")}</tbody></table></div><p style="margin:0"><b>Summe ${eur(R.total)}</b></p>`:'<p class="muted small" style="margin:0">Noch keine Kosten eingetragen.</p>'}
    <form class="add" id="f-nkcost"><label style="flex:2 1 220px">Kostenart<select name="kind">${NK_KINDS.map(k=>`<option>${k}</option>`).join("")}</select></label><label style="flex:0 1 140px">Betrag €<input name="amount" inputmode="decimal" required placeholder="1.234,56"></label><button class="primary" type="submit">Hinzufügen</button></form>
    ${P.costs.length?"":'<button type="button" class="mini" id="nkprev">Kostenarten vom Vorjahr übernehmen</button>'}</section>
  ${co2Box(P,h)}
  <section class="box"><div class="fstep"><span class="fnum">3</span><span class="flabel">Ergebnis je Mietpartei</span></div>
    ${P.costs.some(c=>c.key==="persons")?`<div class="fields">${R.slots.filter(s=>!s.vacant).map(s=>`<label style="flex:1 1 200px">Personen: ${esc(s.name)}<input type="number" min="1" data-nkpers="${esc(s.tenantId)}" value="${esc(P.persons[s.tenantId]||1)}"></label>`).join("")}</div>`:""}
    <div class="tbl"><table><thead><tr><th>Mietpartei</th><th>Zeitraum</th><th class="num">Kosten</th><th class="num">Vorauszahlung</th><th class="num">Ergebnis</th><th></th></tr></thead><tbody>
    ${R.slots.map((s,i)=>`<tr><td><b>${esc(s.name)}</b><br><span class="small muted">${esc(short(s.u))}</span></td><td>${s.vacant?`${s.days} Tage ohne Mieter`:`${fmtD(s.from)} bis ${fmtD(s.to)}`}</td><td class="num">${eur(s.total)}</td><td class="num">${s.vacant?"–":eur(s.paid)}</td><td class="num">${s.vacant?`<span class="pill p-mute">trägt Vermieter</span>`:`<span class="pill ${s.diff>=0?"p-ok":"p-warn"}">${s.diff>=0?"Guthaben ":"Nachzahlung "}${eur(Math.abs(s.diff))}</span>`}</td><td>${s.vacant?"":`<div class="row"><button type="button" class="mini" data-nkshow="${i}">Ansehen</button>${s.t&&s.t.tenant&&tenantById(s.t.tenant)?.active?(P.sent[s.tenantId]?`<span class="pill p-ok">gesendet ${esc(fmtD(P.sent[s.tenantId]))}</span>`:`<button type="button" class="mini primary" data-nksend="${i}">An Mieter senden</button>`):""}</div>`}</td></tr>`).join("")||'<tr><td colspan="6" class="muted">Keine Wohnungen in diesem Haus.</td></tr>'}</tbody></table></div>
    <p class="small muted" style="margin:0">Verbrauch wird aus den Zählerständen der Wohnungen zum Beginn und Ende des Zeitraums berechnet (zwischen zwei Ablesungen anteilig). Wer nur einen Teil des Jahres gewohnt hat, zahlt anteilig nach Tagen.</p></section>`;
};
function wireNK(){
  if(route()!=="v-nk")return;
  const P=()=>nkPeriod().P;
  on("[data-nky]","click",(e,b)=>{state.nky=b.dataset.nky;render();});
  on("[data-nkh]","click",(e,b)=>{state.nkh=b.dataset.nkh;render();});
  on("[data-nkp]","change",(e,i)=>change(()=>{P()[i.dataset.nkp]=i.dataset.nkp==="varShare"?Number(i.value):i.value;}));
  on("#f-nkcost","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>P().costs.push({id:BE.uuid(),kind:d.kind,amount:Number(String(d.amount).replace(/\./g,"").replace(",","."))||0,key:NK_DEFAULT_KEY[d.kind]||"area",meter:NK_DEFAULT_METER[d.kind]||""}));});
  on("[data-nkca]","change",(e,i)=>change(()=>{P().costs[Number(i.dataset.nkca)].amount=Number(String(i.value).replace(/\./g,"").replace(",","."))||0;}));
  on("[data-nkck]","change",(e,s)=>change(()=>{const c=P().costs[Number(s.dataset.nkck)];c.key=s.value;if(s.value==="usage"&&!c.meter)c.meter="Wärme";}));
  on("[data-nkcm]","change",(e,s)=>change(()=>{P().costs[Number(s.dataset.nkcm)].meter=s.value;}));
  on("[data-nkcdel]","click",(e,b)=>change(()=>P().costs.splice(Number(b.dataset.nkcdel),1)));
  on("[data-nkpers]","change",(e,i)=>change(()=>{P().persons[i.dataset.nkpers]=Math.max(1,Number(i.value)||1);}));
  on("#nkprev","click",()=>{const {y,h}=nkKey();const prev=nkState().periods[(Number(y)-1)+"|"+h];if(!prev||!prev.costs.length){toast("Für das Vorjahr ist nichts eingetragen.");return;}change(()=>{P().costs=prev.costs.map(c=>({...c,id:BE.uuid()}));P().varShare=prev.varShare;});toast("Kostenarten und Beträge vom Vorjahr übernommen. Bitte Beträge anpassen.");});
  const letter=i=>{const {h,P:PP}=nkPeriod();const r=nkCalc(PP,h).slots[i];return {r,html:nkLetter(r,PP,h),PP};};
  on("[data-nkshow]","click",(e,b)=>{const {html}=letter(Number(b.dataset.nkshow));const w=window.open("","_blank");if(w){w.document.write(html);w.document.close();}else toast("Bitte Pop-ups erlauben.");});
  on("[data-nksend]","click",(e,b)=>{const {r,html,PP}=letter(Number(b.dataset.nksend));const data="data:text/html;base64,"+b64html(html);
    change(()=>{r.u.docs.push({id:BE.uuid(),t:`Betriebskostenabrechnung ${PP.from.slice(0,4)}`,d:today(),scope:"tenancy",file:data});S.messages.push({id:BE.uuid(),unit:r.u.id,from:"landlord",text:`Ihre Betriebskostenabrechnung ${PP.from.slice(0,4)} liegt unter „Meine Wohnung“ bereit. Ergebnis: ${r.diff>=0?"Guthaben":"Nachzahlung"} ${eur(Math.abs(r.diff))}.`,at:Date.now(),unreadT:true});PP.sent[r.tenantId]=today();});
    toast(`Abrechnung an ${r.name} gesendet.`);});
}

/* ================= Finanzen: Kontoauszüge, Mietkonto, Steuer (Anlage V), DATEV ================= */
// Steuerposten der Anlage V. Zeilen laut Formular 2025; für andere Jahre weist die App auf den Abgleich hin.
const TAX={
  inc_rent:{l:"Mieteinnahmen für Wohnungen (ohne Umlagen)",z:"15",in:true},
  inc_uml:{l:"Umlagen, verrechnet mit Erstattungen (Nebenkosten)",z:"20",in:true},
  inc_prev:{l:"Vereinnahmte Mieten für frühere Jahre, verrechnete Kaution",z:"25",in:true},
  inc_other:{l:"Einnahmen aus Garagen, Stellplätzen, Werbeflächen",z:"26",in:true},
  wk_afa:{l:"Absetzung für Abnutzung (AfA) für das Gebäude",z:"33"},
  wk_int:{l:"Schuldzinsen",z:"46"},
  wk_loan:{l:"Geldbeschaffungskosten",z:"49"},
  wk_rep:{l:"Erhaltungsaufwendungen, sofort abziehbar",z:"55"},
  wk_uml:{l:"Grundsteuer, Betriebskosten, Versicherungen: umgelegt",z:"73"},
  wk_own:{l:"Grundsteuer, Betriebskosten, Verwaltung, Kontoführung: nicht umgelegt",z:"76"},
  wk_other:{l:"Sonstige Werbungskosten (Steuerberatung, Fahrten, Porto)",z:"80"},
  none:{l:"Nicht steuerlich (Kaution, Tilgung, privat)",z:""}};
const TAX_FORM_YEAR="2025";
const FIN_COST_KINDS=[...NK_KINDS,"Reparatur, Instandhaltung","Schuldzinsen","Tilgung","Verwaltung","Kontoführung","Steuerberatung","Fahrtkosten","Kaution","Sonstiges"];
const FIN_RULES=[[/grundsteuer|stadtkasse|gemeindekasse|steueramt/,"Grundsteuer"],[/abwasser|wasserversorg|wasserzweck|wasserwerk/,"Wasser und Abwasser"],[/fernw(ä|ae)rme|heiz(ö|oe)l|erdgas|gasversorg|heizung/,"Heizung"],[/aufzug|fahrstuhl|lift/,"Aufzug"],[/stra(ß|ss)enreinigung/,"Straßenreinigung"],[/abfall|m(ü|ue)ll|entsorgung/,"Müllabfuhr"],[/geb(ä|ae)udereinigung|treppenhausreinigung|reinigungsdienst/,"Gebäudereinigung"],[/garten/,"Gartenpflege"],[/allgemeinstrom|hausstrom|strom/,"Allgemeinstrom (Beleuchtung)"],[/schornstein|kaminkehrer|bezirksschornstein/,"Schornsteinfeger"],[/geb(ä|ae)udeversicherung|wohngeb(ä|ae)ude/,"Gebäudeversicherung"],[/haftpflicht/,"Haftpflichtversicherung"],[/hausmeister|hauswart/,"Hauswart"],[/kabel|vodafone kabel|antenne|tv/,"Kabel/Antenne"],[/rauchmelder|rauchwarn/,"Wartung Rauchmelder"],[/zins/,"Schuldzinsen"],[/tilgung/,"Tilgung"],[/hausverwaltung|weg-verwalt|verwalterverg/,"Verwaltung"],[/kontof(ü|ue)hrung|entgelt|geb(ü|ue)hren konto/,"Kontoführung"],[/steuerberat/,"Steuerberatung"],[/handwerk|reparatur|sanit(ä|ae)r|elektro|maler|dachdecker|installat|instandhalt/,"Reparatur, Instandhaltung"]];
function taxOfKind(k){if(NK_KINDS.includes(k))return "wk_uml";return {"Reparatur, Instandhaltung":"wk_rep","Schuldzinsen":"wk_int","Tilgung":"none","Verwaltung":"wk_own","Kontoführung":"wk_own","Steuerberatung":"wk_other","Fahrtkosten":"wk_other","Kaution":"none"}[k]||"wk_other";}
function finState(){S.fin=S.fin||{tx:[],rules:{},cfg:{skr:"03",berater:"",mandant:"",afa:{}}};S.fin.cfg=S.fin.cfg||{skr:"03",afa:{}};S.fin.cfg.afa=S.fin.cfg.afa||{};S.fin.rules=S.fin.rules||{};return S.fin;}
const finYear=()=>state.fy||String(new Date().getFullYear());
const parseAmt=s=>{s=String(s??"").trim().replace(/\s|€|EUR/g,"");if(!s)return NaN;let neg=/^-|-$/.test(s)||/^\(.*\)$/.test(s);s=s.replace(/[-()+]/g,"");
  if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,"").replace(",",".");else s=s.replace(/,/g,"");const v=Number(s);return neg?-v:v;};
const parseDate=s=>{s=String(s||"").trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);if(m){const y=m[3].length===2?"20"+m[3]:m[3];return `${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;}return "";};
function csvRows(text){const first=text.split(/\r?\n/).find(l=>l.trim())||"";const del=first.includes("\t")?"\t":(first.split(";").length>=first.split(",").length?";":",");
  const rows=[];let row=[],cur="",q=false;for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"')q=true;else if(c===del){row.push(cur);cur="";}else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";if(row.some(x=>x.trim()))rows.push(row.map(x=>x.trim()));row=[];}else cur+=c;}
  row.push(cur);if(row.some(x=>x.trim()))rows.push(row.map(x=>x.trim()));return rows;}
const colOf=(head,res)=>head.findIndex(h=>res.some(r=>r.test(h.toLowerCase())));
// Kontoauszug lesen: CAMT.053 (XML) oder CSV der Bank
function parseStatement(text){
  if(/<Document[\s>]/.test(text)&&/BkToCstmrStmt|BkToCstmrAcctRpt/.test(text)){const x=new DOMParser().parseFromString(text,"application/xml");const out=[];
    const t=(el,sel)=>{for(const s of sel.split(",")){const n=el.querySelector(s.trim());if(n&&n.textContent.trim())return n.textContent.trim();}return "";};
    x.querySelectorAll("Ntry").forEach(n=>{const amt=Number(t(n,"Amt"))*(t(n,"CdtDbtInd")==="DBIT"?-1:1);const cred=amt>0;
      const name=cred?t(n,"RltdPties Dbtr Nm, RltdPties Dbtr Pty Nm, RltdPties UltmtDbtr Nm"):t(n,"RltdPties Cdtr Nm, RltdPties Cdtr Pty Nm, RltdPties UltmtCdtr Nm");
      const iban=cred?t(n,"RltdPties DbtrAcct IBAN"):t(n,"RltdPties CdtrAcct IBAN");
      out.push({d:parseDate(t(n,"BookgDt Dt, BookgDt DtTm, ValDt Dt")),amt,name,iban,text:[...n.querySelectorAll("RmtInf Ustrd")].map(u=>u.textContent.trim()).join(" ")||t(n,"AddtlNtryInf")});});
    return out.filter(r=>r.d&&!isNaN(r.amt));}
  const rows=csvRows(text);let hi=rows.findIndex(r=>colOf(r,[/buchung|datum|date/])>=0&&colOf(r,[/betrag|umsatz|amount/])>=0);if(hi<0)throw new Error("Spalten für Datum und Betrag nicht gefunden.");
  const h=rows[hi];const cD=colOf(h,[/^buchungstag|^buchungsdatum|^datum|^date|buchung/]);let cA=colOf(h,[/^betrag|^umsatz|amount/]);const cN=colOf(h,[/beg(ü|u|ue)nstigter|zahlungspflichtiger|auftraggeber|empf(ä|a)nger|^name|gegenpartei|zahlungsbeteiligter/]);
  const cT=colOf(h,[/verwendungszweck|buchungstext|vorgang|purpose|beschreibung/]);const cI=colOf(h,[/iban|kontonummer/]);const cS=colOf(h,[/soll\/haben|^s\/h$/]);
  return rows.slice(hi+1).map(r=>{let amt=parseAmt(r[cA]);if(cS>=0&&/^s/i.test(r[cS]||""))amt=-Math.abs(amt);return {d:parseDate(r[cD]),amt,name:cN>=0?r[cN]:"",iban:cI>=0?(r[cI]||"").replace(/\s/g,""):"",text:cT>=0?r[cT]:""};}).filter(r=>r.d&&!isNaN(r.amt)&&r.amt!==0);}
const nameTokens=s=>String(s||"").toLowerCase().replace(/familie|herr|frau|und|eheleute/g," ").split(/[^a-zäöüß]+/).filter(w=>w.length>=3);
function guessTx(r){const F=finState();const hay=(r.name+" "+r.text).toLowerCase();
  if(r.amt>0){let best=null,bs=0;if(r.iban&&F.rules[r.iban]&&tenantById(F.rules[r.iban]))return {type:"rent",tenant:F.rules[r.iban],tax:"inc_rent"};
    S.tenants.forEach(t=>{const u=unitById(t.unit);let s=0;if(nameTokens(t.name).some(w=>hay.includes(w)))s+=2;if(u&&hay.includes(short(u).toLowerCase()))s+=1;const L=u&&u.tenant===t.id?u.lease:null;if(L&&Math.abs((Number(L.cold)||0)+(Number(L.nk)||0)-r.amt)<0.01)s+=1;if(t.active)s+=0.5;if(s>bs){bs=s;best=t;}});
    if(best&&bs>=2.5)return {type:"rent",tenant:best.id,tax:/nachzahl|abrechnung/.test(hay)?"inc_uml":"inc_rent"};
    if(/kaution/.test(hay))return {type:"other",kind:"Kaution",tax:"none"};return {type:"open",tax:""};}
  for(const [re,k] of FIN_RULES)if(re.test(hay))return {type:"cost",kind:k,tax:taxOfKind(k)};
  if(S.tenants.some(t=>nameTokens(t.name).some(w=>hay.includes(w)))&&/abrechnung|guthaben|erstatt/.test(hay))return {type:"refund",tax:"inc_uml"};
  return {type:"open",tax:""};}
function importStatement(text){const F=finState();const rows=parseStatement(text);const seen=new Set(F.tx.map(x=>x.key));let n=0,auto=0;
  rows.forEach(r=>{const key=[r.d,r.amt.toFixed(2),r.iban,r.text.slice(0,60)].join("|");if(seen.has(key))return;seen.add(key);const g=guessTx(r);if(g.type!=="open")auto++;
    F.tx.push({id:BE.uuid(),key,d:r.d,amt:Math.round(r.amt*100)/100,name:r.name,iban:r.iban,text:r.text,hnr:houses()[0]||"",...g,src:"bank"});n++;});
  F.tx.sort((a,b)=>b.d.localeCompare(a.d));return {n,auto,total:rows.length};}
async function readTextFile(file){const buf=await file.arrayBuffer();try{return new TextDecoder("utf-8",{fatal:true}).decode(buf);}catch{return new TextDecoder("windows-1252").decode(buf);}}
// Mietkonto: Soll (Kaltmiete und Vorauszahlung je Monat der Mietzeit) gegen gebuchte Zahlungen
function rentAccount(y){const F=finState();const acc=F.tx.length?F.tx.reduce((a,x)=>x.d<a?x.d:a,"9999").slice(0,7):null; // Mietkonto beginnt mit dem ersten eingelesenen Umsatz
const nowM=y<String(new Date().getFullYear())?12:new Date().getMonth()+1;const out=[];
  S.units.filter(u=>!u.pseudo).forEach(u=>(u.tenancies||[]).forEach(tc=>{const t=tc.tenant?tenantById(tc.tenant):null;if(!t)return;const from=tc.from||"0000",to=tc.to||"9999";
    const L=(t.active&&u.tenant===t.id)?u.lease:tc.lease;const per=(Number(L?.cold)||0)+(Number(L?.nk)||0);let soll=0;const months=[];
    for(let m=1;m<=12;m++){const ms=`${y}-${String(m).padStart(2,"0")}-01`,me=`${y}-${String(m).padStart(2,"0")}-28`;const due=!!acc&&ms.slice(0,7)>=acc&&m<=nowM&&from<=me&&to>=ms;const s=due?rentAt(L,ms)+(Number(L?.nk)||0):0;soll+=s;
      const ist=F.tx.filter(x=>x.type==="rent"&&x.tenant===t.id&&x.d.slice(0,7)===ms.slice(0,7)).reduce((a,b)=>a+b.amt,0);months.push({s,ist,due});}
    if(!months.some(x=>x.due||x.ist))return;const ist=months.reduce((a,b)=>a+b.ist,0);out.push({t,u,per,months,soll,ist,saldo:ist-soll});}));return out;}
// Steuerwerte eines Jahres: nur Zeilen mit Betrag
function taxSummary(y){const F=finState();const sums={};const add=(k,v)=>{if(!k||k==="none"||!v)return;sums[k]=(sums[k]||0)+v;};
  F.tx.filter(x=>x.d.startsWith(y)).forEach(x=>{if(x.tax==="inc_rent"&&x.tenant){const t=tenantById(x.tenant);const u=t&&unitById(t.unit);const tc=u&&(u.tenancies||[]).find(c=>c.tenant===t.id);const L=(u&&u.tenant===t.id?u.lease:tc?.lease)||{};
      const cold=Number(L.cold)||0,nk=Number(L.nk)||0;const share=cold+nk>0?cold/(cold+nk):1;add("inc_rent",x.amt*share);add("inc_uml",x.amt*(1-share));}
    else add(x.tax,TAX[x.tax]?.in?x.amt:-x.amt);});
  add("wk_afa",Number(F.cfg.afa[y])||0);
  const rows=Object.keys(TAX).filter(k=>Math.abs(sums[k]||0)>=0.005).map(k=>({k,...TAX[k],v:Math.round(sums[k]*100)/100}));
  const inc=rows.filter(r=>r.in).reduce((a,b)=>a+b.v,0),wk=rows.filter(r=>!r.in).reduce((a,b)=>a+b.v,0);return {rows,inc,wk,res:inc-wk};}
function taxSheet(y){const T=taxSummary(y);const other=y!==TAX_FORM_YEAR;const r2=n=>(Math.round(n*100)/100).toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2});
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Anlage V ${esc(y)}</title><style>body{font:15px/1.5 -apple-system,Segoe UI,sans-serif;max-width:760px;margin:30px auto;padding:0 20px;color:#111}table{width:100%;border-collapse:collapse;margin:8px 0 18px}td,th{padding:8px;border-bottom:1px solid #ccc;text-align:left;vertical-align:top}td.z{width:4em;font-weight:700;font-size:18px}td.n{text-align:right;white-space:nowrap;font-weight:700;font-size:18px}h1{font-size:22px;margin-bottom:0}.note{font-size:12px;color:#555}.sum td{border-top:2px solid #111;font-weight:700}</style></head><body>
  <h1>Anlage V ${esc(y)}: ${esc(S.house.name||"")}</h1><p>${esc(street())}, ${esc(S.house.city||"")}</p>
  <p>Trage diese Beträge in die Anlage V ein. Nur Zeilen mit Betrag sind aufgeführt, alle anderen bleiben leer.</p>
  <h2>Einnahmen</h2><table><thead><tr><th>Zeile</th><th>Was</th><th class="n">Euro</th></tr></thead><tbody>${T.rows.filter(r=>r.in).map(r=>`<tr><td class="z">${r.z}</td><td>${esc(r.l)}</td><td class="n">${r2(r.v)}</td></tr>`).join("")||'<tr><td colspan="3">Keine Einnahmen gebucht.</td></tr>'}</tbody></table>
  <h2>Werbungskosten</h2><table><thead><tr><th>Zeile</th><th>Was</th><th class="n">Euro</th></tr></thead><tbody>${T.rows.filter(r=>!r.in).map(r=>`<tr><td class="z">${r.z}</td><td>${esc(r.l)}</td><td class="n">${r2(r.v)}</td></tr>`).join("")||'<tr><td colspan="3">Keine Ausgaben gekennzeichnet.</td></tr>'}</tbody></table>
  <table><tbody><tr class="sum"><td>Überschuss (${T.res>=0?"Gewinn":"Verlust"}) zur Kontrolle</td><td class="n">${r2(T.res)}</td></tr></tbody></table>
  <p class="note">${other?`Die Zeilennummern entsprechen der Anlage V ${TAX_FORM_YEAR}. Das Finanzamt ändert sie manchmal; vergleiche die Bezeichnung mit dem Formular ${esc(y)}. `:""}Erstellt mit Hauswerk am ${fmtD(today())} aus den gekennzeichneten Buchungen. Diese Übersicht ersetzt keine Steuerberatung. Die Belegliste zum Nachweis kannst du in Hauswerk getrennt ausgeben.</p></body></html>`;}
function belegList(y){const F=finState();const rows=F.tx.filter(x=>x.d.startsWith(y)&&x.tax&&x.tax!=="none").sort((a,b)=>(TAX[a.tax].z||"").localeCompare(TAX[b.tax].z||"")||a.d.localeCompare(b.d));
  return [["Zeile","Posten","Datum","Betrag","Empfänger/Zahler","Verwendungszweck"],...rows.map(x=>[TAX[x.tax].z,TAX[x.tax].l,fmtD(x.d),x.amt.toFixed(2).replace(".",","),x.name,x.text])];}
const toCsv=rows=>rows.map(r=>r.map(v=>{v=String(v??"");return /[;"\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v;}).join(";")).join("\r\n");
function cp1252(str){const ext={"€":0x80,"‚":0x82,"„":0x84,"…":0x85,"‘":0x91,"’":0x92,"“":0x93,"”":0x94,"–":0x96,"—":0x97};const b=new Uint8Array(str.length);for(let i=0;i<str.length;i++){const c=str[i],n=c.charCodeAt(0);b[i]=n<256?n:(ext[c]||0x3F);}return b;}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
// DATEV-Buchungsstapel (EXTF 700, Format 21 Version 13), Konten nach SKR 03 oder 04
const DATEV_ACC={"03":{bank:"1200",rent:"2750",uml:"2750",int:"2100",rep:"2350",cost:"2350",other:"4900"},"04":{bank:"1800",rent:"4860",uml:"4860",int:"7300",rep:"6350",cost:"6350",other:"6300"}};
function datevFile(y){const F=finState();const c=F.cfg;const A=DATEV_ACC[c.skr==="04"?"04":"03"];const now=new Date();const ts=now.toISOString().replace(/\D/g,"").slice(0,17);
  const q=s=>`"${String(s??"").replace(/"/g,"").slice(0,60)}"`;
  const head=["EXTF",700,21,q("Buchungsstapel"),13,ts,"",q("RE"),q("Hauswerk"),q(""),Number(c.berater)||"",Number(c.mandant)||"",`${y}0101`,4,`${y}0101`,`${y}1231`,q(`Hauswerk ${y}`),q(""),1,0,0,q("EUR"),"",q(""),"","",q(c.skr==="04"?"04":"03"),"","",q(""),q("")].map((v,i)=>i===0?'"EXTF"':v).join(";");
  const cols="Umsatz (ohne Soll/Haben-Kz);Soll/Haben-Kennzeichen;WKZ Umsatz;Kurs;Basis-Umsatz;WKZ Basis-Umsatz;Konto;Gegenkonto (ohne BU-Schlüssel);BU-Schlüssel;Belegdatum;Belegfeld 1;Belegfeld 2;Skonto;Buchungstext";
  const gk=x=>({inc_rent:A.rent,inc_uml:A.uml,inc_prev:A.rent,inc_other:A.rent,wk_int:A.int,wk_loan:A.int,wk_rep:A.rep,wk_uml:A.cost,wk_own:A.cost,wk_other:A.other}[x.tax]||A.other);
  const lines=F.tx.filter(x=>x.d.startsWith(y)&&x.tax&&x.tax!=="none").map(x=>[Math.abs(x.amt).toFixed(2).replace(".",","),x.amt>=0?'"S"':'"H"','"EUR"',"","","",A.bank,gk(x),"",x.d.slice(8,10)+x.d.slice(5,7),q(x.id.slice(0,8)),'""',"",q((x.kind||x.name||"").slice(0,60))].join(";"));
  return cp1252([head,cols,...lines].join("\r\n")+"\r\n");}
V["v-fin"]=()=>{const F=finState();const y=finYear();const years=[0,1,2,3].map(i=>String(new Date().getFullYear()-i));const f=state.ff||"open";
  const tx=F.tx.filter(x=>x.d.startsWith(y));const open=tx.filter(x=>x.type==="open"||!x.tax);const RA=rentAccount(y);const late=RA.filter(r=>r.saldo<=-Math.max(1,r.per*0.99));const T=taxSummary(y);
  const list=f==="open"?open:f==="in"?tx.filter(x=>x.amt>0):f==="out"?tx.filter(x=>x.amt<0):tx;
  const tenantOpts=sel=>S.tenants.map(t=>`<option value="${esc(t.id)}" ${sel===t.id?"selected":""}>${esc(t.name)} (${esc(short(unitById(t.unit)))})</option>`).join("");
  const typeSel=x=>x.amt>0?`<select data-fxt="${x.id}"><option value="">Bitte zuordnen</option><optgroup label="Miete von">${tenantOpts(x.type==="rent"?x.tenant:"")}</optgroup><option value="refund" ${x.type==="refund"?"selected":""}>Nachzahlung Nebenkosten</option><option value="k:Kaution" ${x.kind==="Kaution"&&x.type==="other"?"selected":""}>Kaution</option><option value="k:Sonstiges" ${x.type==="other"&&x.kind!=="Kaution"?"selected":""}>Sonstige Einnahme</option></select>`
    :`<select data-fxk="${x.id}"><option value="">Bitte zuordnen</option>${FIN_COST_KINDS.map(k=>`<option ${x.kind===k?"selected":""}>${esc(k)}</option>`).join("")}<option value="refund" ${x.type==="refund"?"selected":""}>Erstattung an Mieter</option></select>`;
  const taxSel=x=>`<select data-fxtax="${x.id}" aria-label="Steuer"><option value="">Steuer?</option>${Object.entries(TAX).filter(([k,v])=>k!=="wk_afa"&&(x.amt>0?v.in||k==="none":!v.in)).map(([k,v])=>`<option value="${k}" ${x.tax===k?"selected":""}>${v.z?"Z. "+v.z+": ":""}${esc(v.l)}</option>`).join("")}</select>`;
  return `<div><div class="eyebrow">Mieteingänge, Ausgaben, Steuer</div><h2>Finanzen</h2></div>
  <div class="row"><div class="seg tabs">${years.map(x=>`<button type="button" data-fy="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div></div>
  ${late.length?`<div class="callout warnc" role="alert"><b>Mietrückstand:</b> ${late.map(r=>`${esc(r.t.name)} ${eur(-r.saldo)}`).join(", ")}.</div>`:""}
  <section class="box"><div class="fstep"><span class="fnum">1</span><span class="flabel">Kontoauszug einlesen</span></div>
    <p class="small muted" style="margin:0">Im Online-Banking den Umsatz als <b>CSV</b> oder <b>CAMT (XML)</b> herunterladen und hier auswählen. Hauswerk erkennt Mieten und typische Kosten selbst und merkt sich deine Zuordnungen.</p>
    <div class="row"><label class="btn primary" style="cursor:pointer">Datei auswählen<input type="file" id="finfile" accept=".csv,.txt,.xml,.camt,text/csv,application/xml" hidden></label><button type="button" id="finmanbtn">Beleg von Hand eintragen</button></div>
    ${state.finman?`<form class="add" id="f-finman"><label style="flex:0 1 150px">Datum<input type="date" name="d" required value="${today()}"></label><label style="flex:0 1 140px">Betrag €<input name="amt" inputmode="decimal" required placeholder="-120,00 für Ausgabe"></label><label style="flex:2 1 200px">Wofür<input name="name" required placeholder="z. B. Handwerker Müller, Rechnung 123"></label><label style="flex:1 1 200px">Art<select name="kind">${FIN_COST_KINDS.map(k=>`<option>${esc(k)}</option>`).join("")}</select></label><label style="flex:1 1 200px">Beleg (Foto oder PDF)<input type="file" name="file" accept="image/*,application/pdf"></label><button class="primary" type="submit">Speichern</button></form>`:""}</section>
  <section class="box"><div class="fstep"><span class="fnum">2</span><span class="flabel">Buchungen ${esc(y)}${open.length?` · <span class="pill p-warn">${open.length} offen</span>`:""}</span></div>
    <div class="seg tabs">${[["open","Offen"],["in","Eingänge"],["out","Ausgaben"],["all","Alle"]].map(([k,l])=>`<button type="button" data-ff="${k}" aria-pressed="${f===k}">${l}</button>`).join("")}</div>
    <div class="ftbl"><table class="keep"><thead><tr><th>Datum</th><th>Von / an</th><th class="num">Betrag</th><th>Zuordnung</th><th>Steuer (Anlage V)</th><th class="c-ck"></th></tr></thead><tbody>
    ${list.slice(0,300).map(x=>`<tr><td>${fmtD(x.d)}</td><td><b>${esc(x.name||"–")}</b><br><span class="small muted">${esc((x.text||"").slice(0,90))}</span>${x.file?` <button type="button" class="mini" data-file="${esc(x.file)}">Beleg</button>`:""}</td><td class="num"><span class="${x.amt<0?"err":""}">${eur(x.amt)}</span></td><td>${typeSel(x)}</td><td>${taxSel(x)}</td><td class="c-ck"><button type="button" class="ghost mini" data-fxdel="${x.id}" aria-label="Buchung löschen">✕</button></td></tr>`).join("")||`<tr><td colspan="6" class="muted">${f==="open"?"Alles zugeordnet.":"Keine Buchungen."}</td></tr>`}</tbody></table></div></section>
  <section class="box"><div class="fstep"><span class="fnum">3</span><span class="flabel">Mietkonto ${esc(y)}</span></div>
    <div class="tbl"><table><thead><tr><th>Mieter</th><th class="num">Soll bis heute</th><th class="num">Bezahlt</th><th class="num">Stand</th><th></th></tr></thead><tbody>
    ${RA.map(r=>`<tr><td><b>${esc(r.t.name)}</b><br><span class="small muted">${esc(short(r.u))} · ${eur(r.per)} im Monat</span></td><td class="num">${eur(r.soll)}</td><td class="num">${eur(r.ist)}</td><td class="num"><span class="pill ${r.saldo<-0.5?"p-warn":"p-ok"}">${r.saldo<-0.5?"fehlt "+eur(-r.saldo):r.saldo>0.5?"Guthaben "+eur(r.saldo):"ausgeglichen"}</span></td><td>${r.saldo<-0.5&&r.t.active?`<button type="button" class="mini" data-dun="${esc(r.t.id)}">${(()=>{const A=arrears(r.t);return A.open.length?DUN_STAGE[dunNext(r.t,A)]:"Prüfen";})()}</button>`:""}</td></tr>`).join("")||'<tr><td colspan="5" class="muted">${finState().tx.length?"Keine Mietverhältnisse in diesem Jahr.":"Lies zuerst einen Kontoauszug ein. Ab dem ersten Umsatz führt Hauswerk das Mietkonto."}</td></tr>'}</tbody></table></div>
    ${state.dun&&tenantById(state.dun)?dunBox(tenantById(state.dun)):""}
    <p class="small muted" style="margin:0">Soll ist Kaltmiete plus Vorauszahlung für jeden Monat ab dem ersten eingelesenen Umsatz.</p></section>
  <section class="box"><div class="fstep"><span class="fnum">4</span><span class="flabel">Steuer ${esc(y)} (Anlage V)</span></div>
    <div class="fields"><label style="flex:0 1 260px">Gebäude-AfA ${esc(y)} in € (Zeile 33)<input data-fafa inputmode="decimal" value="${esc(String(F.cfg.afa[y]||"").replace(".",","))}" placeholder="z. B. 2% vom Gebäudewert"></label></div>
    <div class="tbl"><table><thead><tr><th>Zeile</th><th>Was</th><th class="num">Euro</th></tr></thead><tbody>${T.rows.map(r=>`<tr><td><b>${r.z}</b></td><td>${esc(r.l)}</td><td class="num">${eur(r.v)}</td></tr>`).join("")||'<tr><td colspan="3" class="muted">Noch nichts gekennzeichnet.</td></tr>'}
    ${T.rows.length?`<tr><td></td><td><b>Überschuss</b></td><td class="num"><b>${eur(T.res)}</b></td></tr>`:""}</tbody></table></div>
    ${open.length?`<p class="small err" style="margin:0">${open.length} Buchung${open.length===1?" ist":"en sind"} noch nicht gekennzeichnet und fehlen in der Übersicht.</p>`:""}
    <div class="row"><button type="button" class="primary" id="ftaxsheet">Ausfüllhilfe Anlage V öffnen</button><button type="button" id="fbeleg">Belegliste (CSV)</button><button type="button" id="fnk">Kosten in Nebenkostenabrechnung ${esc(y)} übernehmen</button></div></section>
  <section class="box"><div class="fstep"><span class="fnum">5</span><span class="flabel">Für den Steuerberater (DATEV)</span></div>
    <div class="fields"><label style="flex:0 1 160px">Kontenrahmen<select data-fcfg="skr"><option value="03" ${F.cfg.skr!=="04"?"selected":""}>SKR 03</option><option value="04" ${F.cfg.skr==="04"?"selected":""}>SKR 04</option></select></label><label style="flex:0 1 170px">Beraternummer<input data-fcfg="berater" inputmode="numeric" value="${esc(F.cfg.berater||"")}"></label><label style="flex:0 1 170px">Mandantennummer<input data-fcfg="mandant" inputmode="numeric" value="${esc(F.cfg.mandant||"")}"></label></div>
    <div class="row"><button type="button" id="fdatev">DATEV-Datei ${esc(y)} herunterladen</button><span class="small muted">Buchungsstapel, liest jede DATEV-Kanzlei ein. Beim ersten Mal bitte vom Steuerberater testen lassen.</span></div></section>`;};
function wireFin(){
  if(route()!=="v-fin")return;const F=finState();const tx=id=>F.tx.find(x=>x.id===id);
  on("[data-fy]","click",(e,b)=>{state.fy=b.dataset.fy;render();});
  on("[data-ff]","click",(e,b)=>{state.ff=b.dataset.ff;render();});
  on("#finfile","change",async(e,i)=>{const file=i.files[0];if(!file)return;try{const r=importStatement(await readTextFile(file));change(()=>{});state.ff="open";
    toast(r.n?`${r.n} neue Buchungen eingelesen, ${r.auto} davon automatisch zugeordnet.`:"Keine neuen Buchungen in der Datei.");}catch(err){toast("Datei nicht lesbar: "+(err.message||err));}});
  on("#finmanbtn","click",()=>{state.finman=!state.finman;render();});
  on("#f-finman","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const file=f.querySelector('[name="file"]').files[0];let data="";
    if(file){if(file.size>8e6){toast("Der Beleg ist größer als 8 MB.");return;}data=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file);});}
    let amt=parseAmt(d.amt);if(isNaN(amt)){toast("Bitte einen Betrag eingeben.");return;}if(amt>0&&d.kind!=="Kaution"&&d.kind!=="Sonstiges")amt=-amt;
    change(()=>{F.tx.unshift({id:BE.uuid(),key:"hand|"+BE.uuid(),d:d.d,amt,name:d.name,iban:"",text:"von Hand",hnr:houses()[0]||"",type:amt>0?"other":"cost",kind:d.kind,tax:amt>0?(d.kind==="Kaution"?"none":"inc_other"):taxOfKind(d.kind),file:data||"",src:"hand"});F.tx.sort((a,b)=>b.d.localeCompare(a.d));state.finman=false;});toast("Beleg gespeichert.");});
  on("[data-fxt]","change",(e,s)=>{const x=tx(s.dataset.fxt);const v=s.value;change(()=>{if(!v){x.type="open";x.tax="";}
    else if(v==="refund"){x.type="refund";x.tax="inc_uml";}else if(v.startsWith("k:")){x.type="other";x.kind=v.slice(2);x.tax=x.kind==="Kaution"?"none":"inc_other";}
    else{x.type="rent";x.tenant=v;x.tax=x.tax&&x.tax!=="none"&&TAX[x.tax].in?x.tax:"inc_rent";if(x.iban)F.rules[x.iban]=v;
      F.tx.forEach(o=>{if(o.type==="open"&&o.amt>0&&o.iban&&o.iban===x.iban){o.type="rent";o.tenant=v;o.tax="inc_rent";}});}});});
  on("[data-fxk]","change",(e,s)=>{const x=tx(s.dataset.fxk);change(()=>{if(!s.value){x.type="open";x.tax="";}else if(s.value==="refund"){x.type="refund";x.tax="inc_uml";}else{x.type="cost";x.kind=s.value;x.tax=taxOfKind(s.value);}});});
  on("[data-fxtax]","change",(e,s)=>{const x=tx(s.dataset.fxtax);change(()=>{x.tax=s.value;if(x.type==="open"&&s.value)x.type=x.amt>0?"other":"cost";});});
  on("[data-fxdel]","click",(e,b)=>change(()=>{F.tx=F.tx.filter(x=>x.id!==b.dataset.fxdel);}));
  on("[data-fafa]","change",(e,i)=>change(()=>{F.cfg.afa[finYear()]=parseAmt(i.value)||0;}));
  on("[data-fcfg]","change",(e,i)=>change(()=>{F.cfg[i.dataset.fcfg]=i.value.trim();}));
  on("[data-fremind]","click",(e,b)=>{const t=tenantById(b.dataset.fremind);const r=rentAccount(finYear()).find(x=>x.t.id===t.id);
    change(()=>S.messages.push({id:BE.uuid(),unit:t.unit,from:"landlord",text:`Hallo ${t.name}, auf deinem Mietkonto ist ein offener Betrag von ${eur(-r.saldo)}. Vielleicht ist eine Zahlung untergegangen. Magst du kurz nachsehen? Danke!`,at:Date.now(),unreadT:true}));toast(`Erinnerung an ${t.name} gesendet.`);});
  on("#ftaxsheet","click",()=>{const w=window.open("","_blank");if(w){w.document.write(taxSheet(finYear()));w.document.close();}else toast("Bitte Pop-ups erlauben.");});
  on("#fbeleg","click",()=>download(`Belegliste-AnlageV-${finYear()}.csv`,"﻿"+toCsv(belegList(finYear())),"text/csv;charset=utf-8"));
  on("#fdatev","click",()=>{const y=finYear();if(!F.tx.some(x=>x.d.startsWith(y)&&x.tax&&x.tax!=="none")){toast("Für dieses Jahr ist nichts gekennzeichnet.");return;}download(`EXTF_Buchungsstapel_Hauswerk_${y}.csv`,datevFile(y),"text/csv;charset=windows-1252");});
  on("#fnk","click",()=>{const y=finYear();const h=houses()[0]||"";state.nky=y;state.nkh=h;const {P}=nkPeriod();const sums={};F.tx.filter(x=>x.d.startsWith(y)&&x.type==="cost"&&NK_KINDS.includes(x.kind)).forEach(x=>{sums[x.kind]=(sums[x.kind]||0)-x.amt;});
    const ks=Object.keys(sums);if(!ks.length){toast("Keine umlagefähigen Kosten in diesem Jahr gebucht.");return;}
    change(()=>ks.forEach(k=>{const c=P.costs.find(c=>c.kind===k);const v=Math.round(sums[k]*100)/100;if(c)c.amount=v;else P.costs.push({id:BE.uuid(),kind:k,amount:v,key:NK_DEFAULT_KEY[k]||"area",meter:NK_DEFAULT_METER[k]||""});}));
    toast(`${ks.length} Kostenarten übernommen.`);location.hash="v-nk";});
}

/* ================= Umzug: Wohnungen und Mieter aus Excel oder anderem Programm übernehmen ================= */
const IMP_COLS={hnr:[/^hausn|^haus$|^nr\.?$|hausnr|^geb(ä|ae)ude/],obj:[/^objekt/],label:[/^lage/,/^wohnung|bezeichnung|einheit|^whg|^me-?nr|nutzeinheit/],floor:[/etage|geschoss|stockwerk/],size:[/fl(ä|ae)che|m²|qm|m2|^wfl/],rooms:[/zimmer|r(ä|ae)ume/],
  first:[/^vorname/],name:[/^mieter|^name|nachname|vertragspartner|^bewohner|^nutzer/],email:[/e-?mail/],phone:[/telefon|handy|mobil|tel\.?$/],from:[/einzug|mietbeginn|vertragsbeginn|beginn|seit|^ab$/],
  cold:[/kalt|grundmiete|nettomiete|sollmiete|^miete$/],hk:[/heiz|^hk/],nk:[/nebenkosten|betriebskosten|^bk|^nk|vorauszahlung/],deposit:[/kaution|sicherheit/],street:[/stra(ß|ss)e|adresse|anschrift/]};
const IMP_TEMPLATE="Hausnummer;Wohnung;Etage;Fläche m²;Zimmer;Mieter;E-Mail;Telefon;Einzug;Kaltmiete;Nebenkosten;Kaution\r\n12;EG links;Erdgeschoss;68;3;Familie Muster;muster@example.de;0170 1234567;01.04.2021;620;190;1860\r\n";
function impParse(text){const rows=csvRows(text);if(rows.length<2)throw new Error("Mindestens eine Kopfzeile und eine Zeile mit Daten nötig.");
  const h=rows[0];const idx={};const used=new Set();
  for(const k of ["first","hk","email","phone","street","deposit","cold","hnr","obj","label","floor","size","rooms","name","from","nk"]){let c=-1;for(const r of IMP_COLS[k]){c=h.findIndex((x,n)=>!used.has(n)&&r.test(String(x).toLowerCase().trim()));if(c>=0)break;}idx[k]=c;if(c>=0)used.add(c);}
  if(idx.label<0&&idx.name<0)throw new Error("Keine Spalte „Wohnung“ oder „Mieter“ gefunden. Bitte die Vorlage nutzen.");
  const g=(r,k)=>idx[k]>=0?(r[idx[k]]||"").trim():"";
  const hnrOf=r=>g(r,"hnr")||((g(r,"street").match(/(\d+\s*[a-zA-Z]?)\s*$/)||[])[1]||"").replace(/\s+/g,"")||g(r,"obj")||houses()[0]||"1";
  return {idx,rows:rows.slice(1).map((r,i)=>({hnr:hnrOf(r),label:g(r,"label")||`Wohnung ${i+1}`,floor:g(r,"floor"),size:parseAmt(g(r,"size"))||0,rooms:parseAmt(g(r,"rooms"))||0,
    name:[g(r,"first"),g(r,"name")].filter(Boolean).join(" "),email:g(r,"email"),phone:g(r,"phone"),from:parseDate(g(r,"from")),cold:parseAmt(g(r,"cold"))||0,nk:(parseAmt(g(r,"nk"))||0)+(parseAmt(g(r,"hk"))||0),deposit:parseAmt(g(r,"deposit"))||0})).filter(r=>r.label||r.name)};}
function impApply(rows){let nu=0,nt=0;rows.forEach(r=>{const name=`Nr. ${r.hnr}, ${r.label}`;let u=S.units.find(x=>!x.pseudo&&x.hnr===r.hnr&&short(x).toLowerCase()===r.label.toLowerCase());
  if(!u){u={id:BE.uuid(),hnr:r.hnr,name,size:r.size,rooms:r.rooms,floor:r.floor,tenant:null,lease:null,meters:[],circuits:[],devices:[],docs:[],tenancies:[]};S.units.push(u);nu++;}
  else{if(r.size)u.size=r.size;if(r.rooms)u.rooms=r.rooms;if(r.floor)u.floor=r.floor;}
  if(r.name&&!u.tenant){const t={id:BE.uuid(),name:r.name,email:r.email,phone:r.phone,unit:u.id,code:"",active:true};S.tenants.push(t);u.tenant=t.id;
    u.lease={cold:r.cold,nk:r.nk,deposit:r.deposit,start:r.from||today(),notice:"3 Monate",type:"Standard",next:"",nextText:""};u.tenancies=u.tenancies||[];u.tenancies.push({tenant:t.id,name:t.name,from:r.from||today(),to:""});nt++;}});
  return {nu,nt};}
function impBox(){const P=state.imp;return `<section class="box"><h3>Aus Excel oder einem anderen Programm übernehmen</h3>
  <p class="small muted" style="margin:0">In Excel die Tabelle markieren, kopieren und unten einfügen. Oder die Excel- oder CSV-Liste wählen, die dein bisheriges Programm ausgibt (Mieterliste, Sollstellung, Objektliste). Hauswerk erkennt die Spalten selbst, auch Vorname und Nachname getrennt, Straße mit Hausnummer und Heizkosten extra.</p>
  <textarea id="imptext" rows="5" placeholder="Hier einfügen: Hausnummer, Wohnung, Fläche, Mieter, E-Mail, Einzug, Kaltmiete, Nebenkosten …" style="width:100%">${esc(state.imptext||"")}</textarea>
  <div class="row"><button type="button" class="primary" id="impcheck">Prüfen</button><label class="btn" style="cursor:pointer">Excel- oder CSV-Datei wählen<input type="file" id="impfile" accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label><button type="button" class="mini" id="imptpl">Vorlage herunterladen</button></div>
  ${P?.err?`<div class="callout warnc" role="alert">${esc(P.err)}</div>`:""}
  ${P?.rows?`<div class="ftbl"><table class="keep"><thead><tr><th>Haus</th><th>Wohnung</th><th class="num">m²</th><th>Mieter</th><th>Einzug</th><th class="num">Kalt</th><th class="num">NK</th></tr></thead><tbody>${P.rows.slice(0,200).map(r=>`<tr><td>${esc(r.hnr)}</td><td>${esc(r.label)}</td><td class="num">${num(r.size,1)}</td><td>${esc(r.name||"leer")}</td><td>${r.from?fmtD(r.from):"–"}</td><td class="num">${r.cold?eur(r.cold):"–"}</td><td class="num">${r.nk?eur(r.nk):"–"}</td></tr>`).join("")}</tbody></table></div>
    <div class="row"><button type="button" class="primary" id="impgo">${P.rows.length} Zeilen übernehmen</button><button type="button" id="impcancel">Abbrechen</button></div>`:""}</section>`;}
function wireImp(){
  if(route()!=="v-units")return;
  on("#impbtn","click",()=>{state.impopen=!state.impopen;state.imp=null;render();});
  const check=t=>{state.imptext=t;try{state.imp=impParse(t);}catch(err){state.imp={err:err.message};}render();};
  on("#impcheck","click",()=>check($("#imptext").value));
  on("#impfile","change",async(e,i)=>{const f=i.files[0];if(!f)return;try{check(/\.xlsx$/i.test(f.name)?await xlsxToText(f):await readTextFile(f));}catch(err){state.imp={err:"Die Datei ließ sich nicht lesen: "+err.message};render();}});
  on("#imptpl","click",()=>download("Hauswerk-Vorlage-Wohnungen.csv","﻿"+IMP_TEMPLATE,"text/csv;charset=utf-8"));
  on("#impcancel","click",()=>{state.imp=null;state.impopen=false;render();});
  on("#impgo","click",async()=>{const newU=state.imp.rows.filter(r=>!S.units.some(x=>!x.pseudo&&x.hnr===r.hnr&&short(x).toLowerCase()===r.label.toLowerCase())).length;if(!(await canAddUnits(newU)))return;let r;change(()=>{r=impApply(state.imp.rows);state.imp=null;state.imptext="";state.impopen=false;});toast(`${r.nu} Wohnungen und ${r.nt} Mieter übernommen. Einladungscodes erzeugst du bei der jeweiligen Wohnung.`);});
}

/* ================= Solar: Ertrag und Verbrauch der PV-Anlage ================= */
// Quellen: SolarEdge-Schnittstelle (über eigene Edge Function), CSV-Export jedes Portals (SMA, Fronius, Huawei, Enphase, Kostal …) oder Zählerstände
const SOLAR_KEYS={prod:"Erzeugung",feed:"Einspeisung",buy:"Netzbezug",cons:"Verbrauch"};
function solarState(){S.solar=S.solar||{plants:[],cfg:{feedCt:7.9,priceCt:35}};S.solar.cfg=S.solar.cfg||{feedCt:7.9,priceCt:35};return S.solar;}
const solarYear=()=>state.sy||String(new Date().getFullYear());
// Monatswerte einer Anlage vervollständigen: fehlende Größen aus den anderen ableiten
function solarMonth(m){m=m||{};const prod=m.prod??null,feed=m.feed??null,buy=m.buy??null;let cons=m.cons??null;
  if(cons==null&&prod!=null&&feed!=null&&buy!=null)cons=prod-feed+buy;const self=prod!=null&&feed!=null?Math.max(0,prod-feed):(m.self??null);return {prod,feed,buy,cons,self};}
function solarYearSum(P,y){const tot={prod:0,feed:0,buy:0,cons:0,self:0};const has={};for(let i=1;i<=12;i++){const k=`${y}-${String(i).padStart(2,"0")}`;const v=solarMonth(P.months?.[k]);
  for(const x in tot)if(v[x]!=null){tot[x]+=v[x];has[x]=true;}}for(const x in tot)if(!has[x])tot[x]=null;return tot;}
function parseSolarCsv(text){const rows=csvRows(text);const hi=rows.findIndex(r=>colOf(r,[/datum|date|zeit|time|monat|month|tag/])>=0&&r.length>=2);if(hi<0)throw new Error("Keine Spalte mit Datum gefunden.");
  const h=rows[hi];const cD=colOf(h,[/datum|date|zeit|time|monat|month|tag/]);
  const pick=res=>colOf(h,res);const cols={prod:pick([/erzeug|ertrag|produktion|production|pv[- ]?(energie|ertrag|leistung)?|yield|solar/]),feed:pick([/einspeis|netzeinspeis|feed|export|grid feed/]),buy:pick([/netzbezug|bezug|purchas|import|from grid/]),cons:pick([/^verbrauch|gesamtverbrauch|consumption|hausverbrauch|load/])};
  if(Object.values(cols).every(c=>c<0))throw new Error("Keine Spalten für Erzeugung, Einspeisung, Bezug oder Verbrauch gefunden.");
  const wh=Object.fromEntries(Object.entries(cols).map(([k,c])=>[k,c>=0&&/\(wh\)|\[wh\]|\bwh\b/i.test(h[c])&&!/kwh|mwh/i.test(h[c])?1000:/mwh/i.test(h[c]||"")?0.001:1]));
  const out={};rows.slice(hi+1).forEach(r=>{let d=parseDate(r[cD]);if(!d){const m=String(r[cD]||"").match(/^(\d{1,2})[./](\d{4})$|^(\d{4})[-/](\d{1,2})$/);if(m)d=m[2]?`${m[2]}-${m[1].padStart(2,"0")}-01`:`${m[3]}-${m[4].padStart(2,"0")}-01`;}
    if(!d)return;const k=d.slice(0,7);out[k]=out[k]||{};for(const [x,c] of Object.entries(cols)){if(c<0)continue;const v=parseAmt(r[c]);if(isNaN(v))continue;out[k][x]=(out[k][x]||0)+v/wh[x];}});
  if(!Object.keys(out).length)throw new Error("Keine Werte gefunden.");return out;}
// Zählerstände (Erzeugungszähler, Zweirichtungszähler) in Monatswerte umrechnen
function solarFromReadings(P){const rs=[...(P.readings||[])].sort((a,b)=>a.d.localeCompare(b.d));const out={};
  for(let i=1;i<rs.length;i++){const a=rs[i-1],b=rs[i];const days=Math.max(1,dayN(b.d)-dayN(a.d));
    for(let j=0;j<days;j++){const k=addDays(a.d,j).slice(0,7);out[k]=out[k]||{};for(const x of ["prod","feed","buy"])if(a[x]!=null&&b[x]!=null&&b[x]>=a[x])out[k][x]=(out[k][x]||0)+(b[x]-a[x])/days;}}
  return out;}
function solarChart(P,y){const mon=["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];const vals=mon.map((_,i)=>solarMonth(P.months?.[`${y}-${String(i+1).padStart(2,"0")}`]));
  const max=Math.max(1,...vals.flatMap(v=>[v.prod||0,v.cons||0]));const W=640,H=220,L=44,B=24,T=8;const bw=(W-L)/12;const Y=v=>T+(H-B-T)*(1-v/max);const w=bw*0.36;
  const step=max>2000?1000:max>400?100:max>80?20:5;let g="";for(let t=0;t<=max;t+=Math.max(step,Math.ceil(max/4/step)*step))g+=`<line x1="${L}" x2="${W}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="var(--line)"/><text x="${L-6}" y="${(Y(t)+4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--muted)">${num(t)}</text>`;
  vals.forEach((v,i)=>{const x=L+i*bw+bw*0.12;const tip=`${mon[i]} ${y}: Erzeugung ${v.prod!=null?num(v.prod)+" kWh":"–"}, Verbrauch ${v.cons!=null?num(v.cons)+" kWh":"–"}${v.self!=null?`, davon selbst genutzt ${num(v.self)} kWh`:""}`;
    g+=`<g><title>${tip}</title><rect x="${x}" y="${T}" width="${bw*0.8}" height="${H-B-T}" fill="transparent"/>`;
    if(v.prod!=null)g+=`<rect x="${x.toFixed(1)}" y="${Y(v.prod).toFixed(1)}" width="${w.toFixed(1)}" height="${(H-B-Y(v.prod)).toFixed(1)}" rx="3" fill="var(--sun)"/>`;
    if(v.cons!=null)g+=`<rect x="${(x+w+2).toFixed(1)}" y="${Y(v.cons).toFixed(1)}" width="${w.toFixed(1)}" height="${(H-B-Y(v.cons)).toFixed(1)}" rx="3" fill="var(--accent)"/>`;
    g+=`</g><text x="${(x+w).toFixed(1)}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--muted)">${mon[i]}</text>`;});
  return `<div class="legend"><span><i style="background:var(--sun)"></i>Erzeugung</span><span><i style="background:var(--accent)"></i>Verbrauch</span><span class="muted small">kWh pro Monat</span></div>
  <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Erzeugung und Verbrauch ${y} pro Monat">${g}</svg>
  <details><summary class="small">Als Tabelle</summary><div class="tbl"><table><thead><tr><th>Monat</th>${Object.values(SOLAR_KEYS).map(l=>`<th class="num">${l}</th>`).join("")}<th class="num">Selbst genutzt</th></tr></thead><tbody>${vals.map((v,i)=>`<tr><td>${mon[i]}</td>${["prod","feed","buy","cons","self"].map(k=>`<td class="num">${v[k]!=null?num(v[k]):"–"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;}
const SOLAR_VIEW=()=>{const SO=solarState();const y=solarYear();const years=[0,1,2,3].map(i=>String(new Date().getFullYear()-i));const pid=state.splant&&SO.plants.some(p=>p.id===state.splant)?state.splant:SO.plants[0]?.id;const P=SO.plants.find(p=>p.id===pid);
  const head=`<div><div class="eyebrow">Photovoltaik</div><h2>Solaranlage</h2></div>`;
  const addForm=`<form class="add" id="f-solarnew"><label style="flex:2 1 200px">Name<input name="name" required placeholder="z. B. Dach Süd"></label><label style="flex:0 1 120px">Leistung kWp<input name="kwp" inputmode="decimal" placeholder="9,8"></label><label style="flex:0 1 150px">In Betrieb seit<input type="date" name="since"></label><button class="primary" type="submit">Anlage anlegen</button></form>`;
  if(!P)return head+`<section class="box"><p style="margin:0">Trage deine Solaranlage ein. Danach siehst du Ertrag, Verbrauch, Eigenverbrauch und was die Anlage im Jahr bringt.</p>${addForm}</section>`;
  const T=solarYearSum(P,y);const auto=T.cons?Math.min(100,T.self/T.cons*100):null;const quote=T.prod?T.self/T.prod*100:null;const C=SO.cfg;
  const feedEur=(T.feed||0)*(Number(C.feedCt)||0)/100,saveEur=(T.self||0)*(Number(C.priceCt)||0)/100;
  const tile=(l,v,s)=>`<div class="box" style="flex:1 1 150px;margin:0"><div class="small muted">${l}</div><div style="font-size:1.6rem;font-weight:700">${v}</div>${s?`<div class="small muted">${s}</div>`:""}</div>`;
  return head+`<div class="row"><div class="seg tabs">${years.map(x=>`<button type="button" data-sy="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div>${SO.plants.length>1?`<div class="seg tabs">${SO.plants.map(p=>`<button type="button" data-splant="${p.id}" aria-pressed="${p.id===pid}">${esc(p.name)}</button>`).join("")}</div>`:""}</div>
  <div class="row" style="align-items:stretch">${tile("Erzeugt",T.prod!=null?num(T.prod)+" kWh":"–",P.kwp?`${num(T.prod/(Number(P.kwp)||1))} kWh je kWp`:"")}${tile("Selbst genutzt",T.self!=null?num(T.self)+" kWh":"–",quote!=null?`${num(quote)} % der Erzeugung`:"")}${tile("Verbrauch",T.cons!=null?num(T.cons)+" kWh":"–",auto!=null?`${num(auto)} % aus eigener Sonne`:"")}${tile("Wert im Jahr",eur(feedEur+saveEur),`${eur(feedEur)} Einspeisung, ${eur(saveEur)} gesparter Netzstrom`)}</div>
  <section class="box"><h3>${esc(P.name)} · ${esc(y)}</h3>${solarChart(P,y)}</section>
  <section class="box"><h3>Daten holen</h3>
    <div class="fstep"><span class="fnum">1</span><span class="flabel">Automatisch (SolarEdge)</span></div>
    <div class="fields"><label style="flex:0 1 160px">Anlagen-ID<input data-scfg="site" value="${esc(P.site||"")}" inputmode="numeric"></label><label style="flex:1 1 260px">API-Schlüssel<input data-scfg="key" type="password" autocomplete="off" value="${esc(P.key||"")}" placeholder="im SolarEdge-Portal unter Admin erzeugen"></label></div>
    <div class="row"><button type="button" class="primary" id="ssync" ${P.site&&P.key?"":"disabled"}>Jetzt abrufen</button>${P.synced?`<span class="small muted">zuletzt ${esc(fmtD(P.synced))}</span>`:""}</div>
    <div class="fstep"><span class="fnum">2</span><span class="flabel">Export aus jedem Portal (SMA, Fronius, Huawei, Enphase, Kostal …)</span></div>
    <p class="small muted" style="margin:0">Im Portal die Monats- oder Tageswerte als CSV herunterladen und hier auswählen. Hauswerk erkennt Erzeugung, Einspeisung, Bezug und Verbrauch selbst.</p>
    <div class="row"><label class="btn" style="cursor:pointer">CSV auswählen<input type="file" id="sfile" accept=".csv,.txt,text/csv" hidden></label></div>
    <div class="fstep"><span class="fnum">3</span><span class="flabel">Zählerstände ablesen</span></div>
    <form class="add" id="f-sread"><label style="flex:0 1 150px">Datum<input type="date" name="d" required value="${today()}"></label><label style="flex:1 1 140px">Erzeugungszähler kWh<input name="prod" inputmode="decimal"></label><label style="flex:1 1 140px">Einspeisung kWh (Zähler 2.8.0)<input name="feed" inputmode="decimal"></label><label style="flex:1 1 140px">Bezug kWh (Zähler 1.8.0)<input name="buy" inputmode="decimal"></label><button type="submit">Speichern</button></form>
    ${(P.readings||[]).length?`<p class="small muted" style="margin:0">${P.readings.length} Ablesungen, zuletzt ${esc(fmtD(P.readings.at(-1).d))}. Zwischen zwei Ablesungen rechnet Hauswerk tageweise auf die Monate um.</p>`:""}</section>
  <section class="box"><h3>Vergütung und Strompreis</h3><div class="fields"><label style="flex:0 1 220px">Einspeisevergütung ct/kWh<input data-sgl="feedCt" inputmode="decimal" value="${esc(String(C.feedCt).replace(".",","))}"></label><label style="flex:0 1 220px">Dein Strompreis ct/kWh<input data-sgl="priceCt" inputmode="decimal" value="${esc(String(C.priceCt).replace(".",","))}"></label></div>
    <p class="small muted" style="margin:0">Den Satz findest du in der Abrechnung deines Netzbetreibers. Hinweis: Einnahmen aus Anlagen bis 30 kWp auf Wohngebäuden sind in der Regel einkommensteuerfrei (§ 3 Nr. 72 EStG).</p>
    <details><summary class="small">Weitere Anlage anlegen</summary>${addForm}</details></section>`;};
V["v-solar"]=SOLAR_VIEW;V["o-solar"]=SOLAR_VIEW;
function wireSolar(){
  if(!["v-solar","o-solar"].includes(route()))return;const SO=solarState();const cur=()=>SO.plants.find(p=>p.id===(state.splant&&SO.plants.some(q=>q.id===state.splant)?state.splant:SO.plants[0]?.id));
  const merge=(P,months,src)=>{P.months=P.months||{};for(const [k,v] of Object.entries(months)){P.months[k]={...(P.months[k]||{}),...Object.fromEntries(Object.entries(v).map(([a,b])=>[a,Math.round(b*10)/10])),src};}};
  on("[data-sy]","click",(e,b)=>{state.sy=b.dataset.sy;render();});
  on("[data-splant]","click",(e,b)=>{state.splant=b.dataset.splant;render();});
  on("#f-solarnew","submit",(e,f)=>{e.preventDefault();const d=fd(f);const p={id:BE.uuid(),name:d.name.trim(),kwp:parseAmt(d.kwp)||0,since:d.since||"",months:{},readings:[]};change(()=>{SO.plants.push(p);state.splant=p.id;});toast("Solaranlage angelegt.");});
  on("[data-scfg]","change",(e,i)=>change(()=>{cur()[i.dataset.scfg]=i.value.trim();}));
  on("[data-sgl]","change",(e,i)=>change(()=>{SO.cfg[i.dataset.sgl]=parseAmt(i.value)||0;}));
  on("#sfile","change",async(e,i)=>{const f=i.files[0];if(!f)return;try{const m=parseSolarCsv(await readTextFile(f));change(()=>merge(cur(),m,"csv"));toast(`${Object.keys(m).length} Monate eingelesen.`);}catch(err){toast("Datei nicht lesbar: "+(err.message||err));}});
  on("#f-sread","submit",(e,f)=>{e.preventDefault();const d=fd(f);const r={d:d.d};for(const k of ["prod","feed","buy"]){const v=parseAmt(d[k]);if(!isNaN(v))r[k]=v;}if(Object.keys(r).length<2){toast("Bitte mindestens einen Zählerstand eintragen.");return;}
    change(()=>{const P=cur();P.readings=(P.readings||[]).filter(x=>x.d!==r.d);P.readings.push(r);P.readings.sort((a,b)=>a.d.localeCompare(b.d));merge(P,solarFromReadings(P),"zaehler");});toast("Zählerstand gespeichert.");});
  on("#ssync","click",async(e,b)=>{const P=cur();b.disabled=true;b.textContent="Wird abgerufen …";
    try{const m=await BE.solarFetch({vendor:"solaredge",site:P.site,key:P.key,year:solarYear()});change(()=>{merge(P,m,"solaredge");P.synced=today();});toast(`${Object.keys(m).length} Monate von SolarEdge abgerufen.`);}
    catch(err){toast("Abruf fehlgeschlagen: "+(err.message||err));b.disabled=false;b.textContent="Jetzt abrufen";}});
}

/* ================= Gesetzliche Pflichten: CO2-Kostenaufteilung, monatliche Verbrauchsinformation, Wohnungsgeberbestätigung ================= */
// Stufenmodell CO2KostAufG (Anlage zu §§ 5-7): kg CO2 je m² Wohnfläche und Jahr -> Anteil Vermieter in %
const CO2_STEPS=[[12,0],[17,10],[22,20],[27,30],[32,40],[37,50],[42,60],[47,70],[52,80],[Infinity,95]];
function co2Info(P,h){const c=P.co2||{};const kg=Number(c.kg)||0,eurC=Number(c.eur)||0;if(!kg||!eurC)return null;
  const area=S.units.filter(u=>u.hnr===h&&!u.pseudo).reduce((s,u)=>s+(Number(u.size)||0),0);if(!area)return null;
  const perM2=kg/area;const idx=CO2_STEPS.findIndex(([lim])=>perM2<lim);const landlordPct=CO2_STEPS[idx][1];
  const from=idx===0?0:CO2_STEPS[idx-1][0];const to=CO2_STEPS[idx][0];
  return {kg,eur:eurC,area,perM2,landlordPct,tenantPct:100-landlordPct,landlordEur:Math.round(eurC*landlordPct)/100,step:idx+1,band:to===Infinity?`ab ${from}`:`${from} bis unter ${to}`};}
const co2Line=P=>P.costs.find(c=>c.kind==="Heizung")||P.costs.find(c=>c.kind==="Warmwasser")||null;
function co2Box(P,h){const c=P.co2||{};const I=co2Info(P,h);const heat=co2Line(P);
  return `<section class="box"><div class="fstep"><span class="fnum">2b</span><span class="flabel">CO₂-Kosten bei Öl- oder Gasheizung (Pflicht seit 2023)</span></div>
    <p class="small muted" style="margin:0">Die Angaben stehen auf der Rechnung des Brennstofflieferanten. Ohne sie darf jeder Mieter seinen Heizkostenanteil um 3 % kürzen. Bei Fernwärme, Wärmepumpe oder Pellets leer lassen.</p>
    <div class="fields"><label style="flex:0 1 220px">CO₂-Ausstoß laut Rechnung (kg)<input data-nkco2="kg" inputmode="decimal" value="${esc(c.kg?String(c.kg).replace(".",","):"")}"></label><label style="flex:0 1 220px">CO₂-Kosten laut Rechnung (€)<input data-nkco2="eur" inputmode="decimal" value="${esc(c.eur?String(c.eur).replace(".",","):"")}"></label></div>
    ${I?`<p style="margin:0">${num(I.perM2,1)} kg CO₂ je m² Wohnfläche (${num(I.area,1)} m²), Stufe ${I.step} (${I.band} kg). <b>Vermieter trägt ${I.landlordPct} %</b> = ${eur(I.landlordEur)}, Mieter ${I.tenantPct} %.${heat?` Der Vermieteranteil wird von „${esc(heat.kind)}“ abgezogen.`:' <span class="err">Bitte zuerst Heizkosten eintragen.</span>'}</p>`:""}</section>`;}
function co2Letter(P,h,r){const I=co2Info(P,h);if(!I)return "";const share=r.total>0?null:null;void share;
  return `<h2 style="font-size:16px">Aufteilung der CO₂-Kosten (CO2KostAufG)</h2><table><tbody><tr><td>CO₂-Ausstoß des Gebäudes</td><td class="n">${num(I.kg)} kg</td></tr><tr><td>Wohnfläche des Gebäudes</td><td class="n">${num(I.area,1)} m²</td></tr><tr><td>CO₂-Ausstoß je m² und Jahr</td><td class="n">${num(I.perM2,1)} kg</td></tr><tr><td>Einstufung</td><td class="n">Stufe ${I.step} (${I.band} kg/m²)</td></tr><tr><td>CO₂-Kosten des Gebäudes</td><td class="n">${eur(I.eur)}</td></tr><tr><td>Anteil Vermieter ${I.landlordPct} %, nicht umgelegt</td><td class="n">${eur(I.landlordEur)}</td></tr><tr><td>Anteil Mieter ${I.tenantPct} %, in den Heizkosten enthalten</td><td class="n">${eur(I.eur-I.landlordEur)}</td></tr></tbody></table>`;}
// Monatliche Verbrauchsinformation (§ 6a HeizkostenV): letzter Monat, Vormonat, Vorjahresmonat, Durchschnitt im Haus
const HEAT_TYPES=["Wärme","Heizkostenverteiler","Wasser warm"];
function monthUse(m,ym){const s=addDays(`${ym}-01`,-1);const e=iso(new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7)),0));const rs=m.readings||[];if(rs.length<2)return null;
  const first=[...rs].sort((a,b)=>a.d.localeCompare(b.d))[0].d,last=[...rs].sort((a,b)=>b.d.localeCompare(a.d))[0].d;if(first>s||last<e)return null;return Math.max(0,readingAt(m,e)-readingAt(m,s));}
const prevYm=(ym,n=1)=>{const d=new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7))-1-n,1);return iso(d).slice(0,7);};
function heatInfo(u,ym){ym=ym||prevYm(today().slice(0,7));const out=[];
  u.meters.filter(m=>HEAT_TYPES.includes(m.type)).forEach(m=>{const v=monthUse(m,ym);if(v==null)return;const unit=(METER_TYPES.find(x=>x[0]===m.type)||[])[1]||"";
    const peers=S.units.filter(x=>x.hnr===u.hnr&&!x.pseudo&&Number(x.size)>0).map(x=>{const mm=x.meters.find(y=>y.type===m.type);const vv=mm?monthUse(mm,ym):null;return vv==null?null:vv/Number(x.size);}).filter(x=>x!=null);
    const avg=peers.length>1&&Number(u.size)>0?peers.reduce((a,b)=>a+b,0)/peers.length*Number(u.size):null;out.push({m,unit,v,prev:monthUse(m,prevYm(ym)),ly:monthUse(m,prevYm(ym,12)),avg});});
  return {ym,rows:out};}
const ymLabel=ym=>new Date(Number(ym.slice(0,4)),Number(ym.slice(5,7))-1,15).toLocaleDateString("de-DE",{month:"long",year:"numeric"});
function heatInfoBox(u){const H=heatInfo(u);if(!H.rows.length)return "";const cmp=(a,b)=>b==null?"–":`${num(b)} (${a>b?"+":""}${num((a-b)/(b||1)*100)} %)`;
  return `<section class="box"><h3>Dein Verbrauch im ${esc(ymLabel(H.ym))}</h3><div class="tbl"><table><thead><tr><th>Zähler</th><th class="num">${esc(ymLabel(H.ym).split(" ")[0])}</th><th class="num">Vormonat</th><th class="num">Vorjahresmonat</th><th class="num">Durchschnitt im Haus</th></tr></thead><tbody>
  ${H.rows.map(r=>`<tr><td>${esc(r.m.type)}</td><td class="num"><b>${num(r.v)} ${esc(r.unit)}</b></td><td class="num">${cmp(r.v,r.prev)}</td><td class="num">${cmp(r.v,r.ly)}</td><td class="num">${r.avg!=null?num(r.avg)+" "+esc(r.unit):"–"}</td></tr>`).join("")}</tbody></table></div>
  <p class="small muted" style="margin:0">Monatliche Verbrauchsinformation nach § 6a Heizkostenverordnung. Der Durchschnitt ist auf deine Wohnfläche umgerechnet.</p></section>`;}
function sendHeatInfos(){const ym=prevYm(today().slice(0,7));let n=0;
  S.units.filter(u=>!u.pseudo&&u.tenant).forEach(u=>{const H=heatInfo(u,ym);if(!H.rows.length)return;const t=tenantOf(u);if(!t||!t.active)return;
    S.messages.push({id:BE.uuid(),unit:u.id,from:"landlord",text:`Deine Verbrauchsinformation für ${ymLabel(ym)}: ${H.rows.map(r=>`${r.m.type} ${num(r.v)} ${r.unit}${r.prev!=null?` (Vormonat ${num(r.prev)})`:""}${r.ly!=null?`, Vorjahr ${num(r.ly)}`:""}${r.avg!=null?`, Hausdurchschnitt ${num(r.avg)}`:""}`).join("; ")}. Details unter „Zähler“.`,at:Date.now(),unreadT:true});n++;});
  S.heatInfoSent=S.heatInfoSent||{};S.heatInfoSent[ym]=today();return {n,ym};}
// Wohnungsgeberbestätigung (§ 19 Bundesmeldegesetz)
function wgbLetter(u,t,tc){const h=S.house||{};const town=[h.postcode,h.town].filter(Boolean).join(" ")||h.city||"";
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Wohnungsgeberbestätigung ${esc(t.name)}</title><style>body{font:15px/1.6 -apple-system,Segoe UI,sans-serif;max-width:720px;margin:30px auto;padding:0 20px;color:#111}h1{font-size:22px}table{width:100%;border-collapse:collapse}td{padding:8px;border-bottom:1px solid #ccc;vertical-align:top}td:first-child{width:40%;color:#444}[contenteditable]{background:#fffbe6;outline:1px dashed #c9a400;padding:0 3px}.sig{margin-top:60px;border-top:1px solid #111;width:60%;padding-top:4px;font-size:13px}@media print{[contenteditable]{background:none;outline:none}.hint{display:none}}</style></head><body>
  <p class="hint" style="font-size:13px;color:#7a5c00">Gelb markierte Felder kannst du vor dem Drucken anklicken und ändern.</p>
  <h1>Wohnungsgeberbestätigung nach § 19 Bundesmeldegesetz</h1>
  <table><tbody><tr><td>Wohnungsgeber (Name, Anschrift)</td><td contenteditable>${esc(h.name||"")}<br>${esc(h.street||"")}, ${esc(town)}</td></tr>
  <tr><td>Eigentümer, falls nicht Wohnungsgeber</td><td contenteditable>&nbsp;</td></tr>
  <tr><td>Art des Vorgangs</td><td>Einzug</td></tr><tr><td>Datum des Einzugs</td><td contenteditable>${fmtD(tc?.from||u.lease?.start||today())}</td></tr>
  <tr><td>Anschrift der Wohnung</td><td contenteditable>${esc(street())} ${esc(u.hnr)}, ${esc(short(u))}<br>${esc(town)}</td></tr>
  <tr><td>Meldepflichtige Personen</td><td contenteditable>${esc(t.name)}</td></tr></tbody></table>
  <p>Ich bestätige mit meiner Unterschrift den Einzug der oben genannten Person(en) in die bezeichnete Wohnung.</p>
  <p style="font-size:13px;color:#444">Hinweis: Es ist verboten, eine Wohnanschrift für eine Anmeldung anzubieten oder zur Verfügung zu stellen, wenn ein tatsächlicher Bezug der Wohnung weder stattfindet noch beabsichtigt ist. Ein Verstoß kann als Ordnungswidrigkeit mit einer Geldbuße bis 50.000 € geahndet werden (§ 19 Abs. 6, § 54 BMG).</p>
  <div class="sig">Ort, Datum, Unterschrift des Wohnungsgebers</div></body></html>`;}
function openHtml(html){const w=window.open("","_blank");if(w){w.document.write(brand(html));w.document.close();}else toast("Bitte Pop-ups erlauben.");}
function wirePflicht(){
  on("[data-nkco2]","change",(e,i)=>change(()=>{const {P}=nkPeriod();P.co2=P.co2||{};P.co2[i.dataset.nkco2]=parseAmt(i.value)||0;}));
  on("#heatsend","click",()=>{let r;change(()=>{r=sendHeatInfos();});toast(r.n?`Verbrauchsinformation ${ymLabel(r.ym)} an ${r.n} Mietparteien gesendet.`:"Für den letzten Monat fehlen Zählerstände.");});
  on("[data-wgb]","click",(e,b)=>{const u=unitById(b.dataset.wgb);const t=tenantOf(u);if(!t)return;const tc=(u.tenancies||[]).find(x=>x.tenant===t.id&&!x.to);openHtml(wgbLetter(u,t,tc));});
}

// Abo-Grenze vor dem Anlegen prüfen (der Server prüft zusätzlich)
async function canAddUnits(n){if(!isLive()||S.role!=="landlord")return true;let p=null;try{p=await BE.planInfo();}catch{return true;}if(!p)return true;
  const have=S.units.filter(u=>!u.pseudo).length;if(have+n<=p.allows)return true;
  toast(p.allows<=1?"Die erste Wohnung ist kostenlos. Für weitere Wohnungen schließe bitte unter Einstellungen ein Abo ab.":`Dein Abo umfasst ${p.allows} Wohnungen. Erweitere es unter Einstellungen.`);location.hash="v-set";return false;}
// Betreiber-Bereich: Kunden, Tarif und Module freischalten
function opBox(){const L=state.opList;if(!L)return '<section class="box"><h3>Betreiber</h3><p class="muted small" style="margin:0">Lade Kunden …</p></section>';
  return `<section class="box"><h3>Betreiber: Kunden und Module</h3><p class="small muted" style="margin:0">Nur für dich sichtbar. Ohne Haken bei „Module festlegen“ hat ein Kunde alle Module (private Vermieter).</p>
  ${L.map(p=>{const fixed=Array.isArray(p.modules);return `<form class="box" data-opform="${esc(p.id)}" style="margin:0"><div class="row spread"><b>${esc(p.name)}</b><span class="small muted">${esc(p.city||"")} · ${p.kind==="eigenheim"?"Eigenheim":"Vermietung"} · ${p.units} Wohnungen · seit ${fmtD(String(p.created_at).slice(0,10))}</span></div>
    <div class="fields"><label style="flex:0 1 140px">Tarif<select name="plan"><option value="free" ${p.plan!=="paid"?"selected":""}>kostenlos</option><option value="paid" ${p.plan==="paid"?"selected":""}>bezahlt</option></select></label><label style="flex:0 1 170px">bezahlt bis<input type="date" name="until" value="${esc(p.plan_until||"")}"></label><label style="flex:0 1 170px">bezahlte Wohnungen (ohne die freie)<input type="number" min="0" name="units" value="${esc(p.plan_units||0)}"></label></div>
    <label class="small"><input type="checkbox" name="fixed" ${fixed?"checked":""}> Module festlegen</label>
    <div class="row" style="flex-wrap:wrap">${Object.entries(MODULES).map(([k,l])=>`<label class="small" style="margin-right:12px"><input type="checkbox" name="m_${k}" ${!fixed||p.modules.includes(k)?"checked":""}> ${esc(l)}</label>`).join("")}</div>
    <button type="submit" class="primary">Speichern</button></form>`;}).join("")||'<p class="muted">Noch keine Kunden.</p>'}</section>`;}
function wireOp(){
  on("[data-opform]","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const mods=d.fixed?Object.keys(MODULES).filter(k=>d["m_"+k]):null;
    try{await BE.opSet(f.dataset.opform,mods,d.plan,d.until,Number(d.units)||0);state.opList=await BE.opList();render();toast("Freischaltung gespeichert.");}catch(err){toast("Nicht gespeichert: "+(err.message||err));}});
}
/* ================= Für Mieter: Fristen, Balkonkraftwerk, Vorjahresvergleich, Kaution, Umzug ================= */
// Rückmeldefrist je Meldung: dringend 1 Tag, sonst 7 Tage bis zur ersten Reaktion des Vermieters
const dmgDue=d=>d.at+(d.urgency==="dringend"?1:7)*864e5; // Richtwert, keine gesetzliche Frist
const remindText=d=>`Erinnerung zu meiner Meldung „${d.title}“`;
const dmgReminded=d=>Math.max(0,...S.messages.filter(m=>m.unit===d.unit&&m.from==="tenant"&&String(m.text||"").startsWith(remindText(d))).map(m=>m.at));
const dmgLate=d=>d.status==="gemeldet"&&Date.now()>dmgDue(d)&&d.kind!=="bkw";
function dmgDueHtml(d,forTenant){if(d.status!=="gemeldet"||d.kind==="bkw")return "";const late=dmgLate(d);const due=fmtD(iso(new Date(dmgDue(d))));
  if(!forTenant)return late?`<span class="pill p-bad">Rückmeldung überfällig seit ${due}</span>`:`<span class="pill p-mute">Rückmeldung bis ${due}</span>`;
  return `<div class="callout ${late?"warnc":""}">${late?`Dein Vermieter hätte bis ${due} reagieren sollen.${dmgReminded(d)?` Erinnert am ${fmtD(iso(new Date(dmgReminded(d))))}.`:""}`:`Rückmeldung erwartet bis ${due}.`}
    ${late&&Date.now()-dmgReminded(d)>3*864e5?`<div class="row" style="margin-top:8px"><button type="button" class="mini primary" data-dremind="${esc(d.id)}">Freundlich erinnern</button></div>`:""}</div>`;}
// Balkonkraftwerk (§ 554 BGB): Antrag des Mieters, Entscheidung des Vermieters
const BKW_MOUNT=["Am Geländer innen","Am Geländer außen","Auf dem Balkonboden","An der Wand","Im Garten oder auf der Terrasse"];
function bkwForm(){return `<section class="box"><h3>Balkonkraftwerk anmelden</h3><p class="small muted" style="margin:0">Du hast als Mieter einen Anspruch auf Erlaubnis (§ 554 BGB), solange es dem Vermieter zumutbar ist. Steckersolargeräte haben höchstens 800 W Wechselrichter- und 2.000 Wp Modulleistung.</p>
  <form class="add" id="f-bkw" style="border:0;padding:0"><label style="flex:1 1 160px">Wechselrichter in W<input name="w" type="number" min="1" max="800" required value="800"></label><label style="flex:1 1 160px">Module in Wp<input name="wp" type="number" min="1" max="2000" required value="900"></label>
  <label style="flex:2 1 220px">Montage<select name="mount">${BKW_MOUNT.map(m=>`<option>${m}</option>`).join("")}</select></label><label style="flex:2 1 220px">Gerät, Hersteller<input name="dev" placeholder="z. B. Anker Solix, 2 × 450 Wp"></label>
  <label style="flex:1 1 200px">Anschluss<select name="plug"><option>Schuko-Steckdose</option><option>Einspeisesteckdose (Wieland)</option></select></label><label class="small" style="flex:1 1 100%"><input type="checkbox" name="ins" required> Meine Haftpflichtversicherung deckt das Gerät ab.</label>
  <label style="flex:1 1 100%">Hinweise<input name="note" placeholder="z. B. Befestigung mit Halterung ohne Bohren"></label><button class="primary" type="submit">Antrag senden</button></form></section>`;}
function bkwInfo(d){const b=d.bkw||{};return `<div class="pairs"><span>Wechselrichter</span><b>${num(b.w)} W</b><span>Module</span><b>${num(b.wp)} Wp</b><span>Montage</span><b>${esc(b.mount||"")}</b><span>Gerät</span><b>${esc(b.dev||"–")}</b><span>Anschluss</span><b>${esc(b.plug||"")}</b><span>Haftpflicht</span><b>${b.ins?"ja":"nein"}</b></div>${b.note?`<p class="small" style="margin:0">${esc(b.note)}</p>`:""}`;}
const BKW_COND=["Fachgerechte, sturmsichere Befestigung ohne Beschädigung der Bausubstanz","Keine Blendung oder Beeinträchtigung von Nachbarn","Anmeldung im Marktstammdatenregister durch den Mieter","Haftpflichtversicherung für das Gerät während der ganzen Mietzeit","Rückbau und Wiederherstellung des alten Zustands beim Auszug"];
function bkwAdmin(d){const b=d.bkw||{};if(b.decision)return `<div class="callout ${b.decision.ok?"":"warnc"}">${b.decision.ok?"Genehmigt":"Abgelehnt"} am ${fmtD(b.decision.d)}${b.decision.why?`: ${esc(b.decision.why)}`:""}.</div>`;
  return `<div class="callout"><b>Antrag Balkonkraftwerk.</b> Der Mieter hat einen Anspruch auf Erlaubnis; ablehnen darfst du nur, wenn es dir im Einzelfall unzumutbar ist. Eine rein optische Veränderung reicht laut BGH (25.11.2026, VIII ZR 248/25) nicht.</div>
  <form class="add" data-bkwform="${esc(d.id)}" style="border:0;padding:0"><fieldset style="border:0;padding:0;margin:0;flex:1 1 100%"><legend class="small muted">Auflagen in der Erlaubnis</legend>${BKW_COND.map((c,i)=>`<label class="small" style="display:block"><input type="checkbox" name="c${i}" checked> ${esc(c)}</label>`).join("")}</fieldset>
  <label style="flex:1 1 100%">Begründung, falls Ablehnung<input name="why"></label><button type="submit" class="primary" name="ok" value="1">Genehmigen</button><button type="submit" name="ok" value="0">Ablehnen</button></form>`;}
function bkwLetter(d,u,cond){const b=d.bkw||{};return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Erlaubnis Balkonkraftwerk</title><style>body{font:15px/1.6 -apple-system,Segoe UI,sans-serif;max-width:720px;margin:30px auto;padding:0 20px}</style></head><body>
  <p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>An: ${esc(tenantOf(u)?.name||"")}<br>${esc(street())} ${esc(u.hnr)}, ${esc(short(u))}</p>
  <h1 style="font-size:20px">Erlaubnis für ein Steckersolargerät</h1><p>Wir erlauben Ihnen den Betrieb des beantragten Steckersolargeräts (${num(b.w)} W Wechselrichter, ${num(b.wp)} Wp Module, Montage: ${esc(b.mount||"")}) an Ihrer Wohnung.</p>
  ${cond.length?`<p>Die Erlaubnis gilt mit diesen Auflagen:</p><ul>${cond.map(c=>`<li>${esc(c)}</li>`).join("")}</ul>`:""}<p>${fmtD(today())}</p></body></html>`;}
// Nebenkosten: Vergleich mit dem Vorjahr je Kostenart
function nkPrevItems(r,P,h){const y=Number(P.from.slice(0,4));const prev=nkState().periods[(y-1)+"|"+h];if(!prev||!prev.costs?.length)return null;
  const R=nkCalc(prev,h);const s=R.slots.find(x=>!x.vacant&&x.tenantId===r.tenantId&&x.u.id===r.u.id);if(!s)return null;const scale=r.days&&s.days?r.days/s.days:1;
  return Object.fromEntries(s.items.map(i=>[i.kind,{share:i.share*scale,amount:i.amount}]));}
function nkCompareHtml(r,P,h){const prev=nkPrevItems(r,P,h);if(!prev)return "";const rows=r.items.map(i=>{const p=prev[i.kind];const d=p?i.share-p.share:null;const pct=p&&p.share>0?d/p.share*100:null;return {i,p,d,pct};});
  const big=rows.filter(x=>x.pct!=null&&Math.abs(x.pct)>=10).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  return `<h2 style="font-size:16px">Vergleich mit dem Vorjahr</h2>${big.length?`<p><b>Größte Änderungen:</b> ${big.slice(0,3).map(x=>`${esc(x.i.kind)} ${x.d>0?"+":""}${eur(x.d)} (${x.pct>0?"+":""}${num(x.pct)} %${x.p?`; Kosten des Hauses ${eur(x.p.amount)} → ${eur(x.i.amount)}`:""})`).join("; ")}.</p>`:"<p>Keine Kostenart hat sich um 10 % oder mehr verändert.</p>"}
  <table><thead><tr><th>Kostenart</th><th class="n">Vorjahr</th><th class="n">Dieses Jahr</th><th class="n">Änderung</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.i.kind)}</td><td class="n">${x.p?eur(x.p.share):"neu"}</td><td class="n">${eur(x.i.share)}</td><td class="n">${x.pct!=null?`${x.pct>0?"+":""}${num(x.pct)} %`:"–"}</td></tr>`).join("")}</tbody></table>
  <p style="font-size:12px;color:#555">Bei unterschiedlich langer Mietzeit ist das Vorjahr auf die gleiche Zahl von Tagen umgerechnet.</p>`;}
// Kautionsabrechnung nach dem Auszug
function kautionForm(u,i){const tc=u.tenancies[i];const K=tc.kaution||{};const dep=Number(tc.lease?.deposit??(tc.lease?.cold?tc.lease.cold*3:0))||0;
  const defects=S.damages.filter(d=>d.unit===u.id&&/Auszug/.test(d.desc||"")&&tc.to&&d.at>=D(tc.to).getTime()-30*864e5);
  return `<section class="box"><h3>Kautionsabrechnung: ${esc(tc.name||"")}</h3><form class="add" data-kform="${esc(u.id)}|${i}" style="border:0;padding:0">
    <label style="flex:1 1 160px">Kaution €<input name="dep" inputmode="decimal" value="${esc(String(K.dep??dep).replace(".",","))}"></label><label style="flex:1 1 160px">Zinsen €<input name="int" inputmode="decimal" value="${esc(String(K.int??"0").replace(".",","))}"></label>
    <label style="flex:1 1 200px">Einbehalt für ausstehende Nebenkosten €<input name="nk" inputmode="decimal" value="${esc(String(K.nk??"0").replace(".",","))}"></label>
    <label style="flex:1 1 100%">Abzüge, je Zeile „Grund; Betrag“<textarea name="ded" rows="3" style="width:100%">${esc(K.ded??defects.map(d=>`${d.title}; 0`).join("\n"))}</textarea></label>
    <button class="primary" type="submit">Abrechnung erstellen</button></form><p class="small muted" style="margin:0">Nur nachgewiesene Schäden über normale Abnutzung hinaus dürfen abgezogen werden. Den Rest zahlst du zügig aus; für ausstehende Nebenkosten darfst du einen angemessenen Teil bis zur Abrechnung einbehalten.</p></section>`;}
function kautionLetter(u,tc,K){const ded=String(K.ded||"").split("\n").map(l=>l.split(";")).filter(x=>x[0]&&x[0].trim()).map(([t,a])=>({t:t.trim(),a:parseAmt(a)||0}));
  const sumD=ded.reduce((s,x)=>s+x.a,0);const pay=(K.dep||0)+(K.int||0)-sumD-(K.nk||0);
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Kautionsabrechnung</title><style>body{font:15px/1.6 -apple-system,Segoe UI,sans-serif;max-width:720px;margin:30px auto;padding:0 20px}table{width:100%;border-collapse:collapse}td{padding:6px 8px;border-bottom:1px solid #ddd}td.n{text-align:right}.s td{font-weight:700;border-top:2px solid #111}</style></head><body>
  <p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>An: ${esc(tc.name||"")}</p><h1 style="font-size:20px">Abrechnung der Mietkaution</h1><p>Mietverhältnis ${esc(street())} ${esc(u.hnr)}, ${esc(short(u))}, ${fmtD(tc.from)} bis ${fmtD(tc.to)}</p>
  <table><tbody><tr><td>Kaution</td><td class="n">${eur(K.dep)}</td></tr><tr><td>Zinsen</td><td class="n">${eur(K.int)}</td></tr>${ded.map(x=>`<tr><td>abzüglich ${esc(x.t)}</td><td class="n">−${eur(x.a)}</td></tr>`).join("")}
  ${K.nk?`<tr><td>vorläufiger Einbehalt für die ausstehende Nebenkostenabrechnung</td><td class="n">−${eur(K.nk)}</td></tr>`:""}<tr class="s"><td>Auszahlung an Sie</td><td class="n">${eur(Math.max(0,pay))}</td></tr></tbody></table>
  ${pay<0?`<p>Es bleibt ein offener Betrag von ${eur(-pay)}.</p>`:""}${K.nk?"<p>Über den Einbehalt rechnen wir mit der nächsten Nebenkostenabrechnung ab.</p>":""}<p>Bitte nennen Sie uns Ihre Bankverbindung für die Auszahlung, falls sie sich geändert hat.</p><p>${fmtD(today())}</p></body></html>`;}
// Umzugs-Checkliste mit Zählerdaten
function moveChecklist(u,kind){const ms=u.meters.map(m=>{const r=[...(m.readings||[])].sort((a,b)=>b.d.localeCompare(a.d))[0];return `${m.type} Zähler ${m.no}${r?`, letzter Stand ${num(r.v,1)} am ${fmtD(r.d)}`:""}`;});
  const ein=kind!=="Auszug";return [
    ein?"Wohnung beim Bürgeramt innerhalb von 2 Wochen anmelden; die Wohnungsgeberbestätigung bekommst du von uns":"Neue Wohnung beim Bürgeramt anmelden (innerhalb von 2 Wochen)",
    ein?"Stromvertrag ab Einzugstag abschließen, mit Zählernummer und Zählerstand vom Übergabetag":"Strom und Gas beim Anbieter zum Auszugstag abmelden, mit Zählerstand vom Übergabetag",
    ...ms.map(x=>x),
    ein?"Internet rechtzeitig bestellen (Anschluss oft 2 bis 4 Wochen Vorlauf)":"Internet kündigen oder umziehen lassen",
    "Rundfunkbeitrag ummelden (rundfunkbeitrag.de)","Nachsendeauftrag bei der Post einrichten",ein?"Hausratversicherung auf die neue Adresse umstellen":"Schlüssel vollständig zur Übergabe mitbringen"];}
function moveMsg(u,kind){return `Umzugs-Checkliste (${kind}) für ${short(u)}: `+moveChecklist(u,kind).map((x,i)=>`${i+1}. ${x}`).join(" ");}
function wireMieter(){
  on("[data-dremind]","click",(e,b)=>{const d=S.damages.find(x=>x.id===b.dataset.dremind);if(!d)return;
    change(()=>{S.messages.push({id:BE.uuid(),unit:d.unit,from:"tenant",text:`${remindText(d)} vom ${fmtD(iso(new Date(d.at)))}: Bisher habe ich keine Rückmeldung. Danke fürs Kümmern!`,at:Date.now(),unread:true});});toast("Erinnerung an deinen Vermieter gesendet.");});
  on("#bkwbtn","click",()=>{state.bkwNew=!state.bkwNew;render();});
  on("#f-bkw","submit",(e,f)=>{e.preventDefault();const d=fd(f);const u=myUnit();
    change(()=>{S.damages.unshift({id:uid(),kind:"bkw",unit:u.id,title:"Antrag Balkonkraftwerk",desc:`${d.w} W, ${d.wp} Wp, ${d.mount}`,area:"Balkon",urgency:"normal",status:"gemeldet",at:Date.now(),craft:"",photo:"",log:[{s:"gemeldet",at:Date.now()}],bkw:{w:Number(d.w),wp:Number(d.wp),mount:d.mount,dev:d.dev||"",plug:d.plug,ins:!!d.ins,note:d.note||""}});state.bkwNew=false;});
    toast("Antrag gesendet. Du findest ihn unter Meldungen.");});
  on("[data-bkwform]","submit",(e,f)=>{e.preventDefault();const ok=e.submitter?.value==="1";const d=S.damages.find(x=>x.id===f.dataset.bkwform);const v=fd(f);const u=unitById(d.unit);
    if(!ok&&!String(v.why||"").trim()){toast("Bitte eine Begründung angeben. Ablehnen geht nur, wenn es dir unzumutbar ist.");return;}
    const cond=BKW_COND.filter((c,i)=>v["c"+i]);
    change(()=>{d.bkw.decision={ok,d:today(),why:ok?"":v.why,cond};d.status="erledigt";d.log.push({s:"erledigt",at:Date.now()});
      if(ok&&u){const html=bkwLetter(d,u,cond);u.docs.push({id:BE.uuid(),t:"Erlaubnis Balkonkraftwerk",d:today(),scope:"tenancy",file:"data:text/html;base64,"+b64html(html)});}
      S.messages.push({id:BE.uuid(),unit:d.unit,from:"landlord",text:ok?`Dein Balkonkraftwerk ist genehmigt${cond.length?" mit Auflagen":""}. Die Erlaubnis liegt unter „Meine Wohnung“. Bitte melde das Gerät im Marktstammdatenregister an.`:`Dein Antrag für das Balkonkraftwerk ist leider abgelehnt: ${v.why}`,at:Date.now(),unreadT:true});});
    toast(ok?"Genehmigt, Erlaubnis an den Mieter gesendet.":"Ablehnung gesendet.");});
  on("[data-kaution]","click",(e,b)=>{state.kaution=state.kaution===b.dataset.kaution?null:b.dataset.kaution;render();});
  on("[data-kform]","submit",(e,f)=>{e.preventDefault();const [uidU,i]=f.dataset.kform.split("|");const u=unitById(uidU);const tc=u.tenancies[Number(i)];const v=fd(f);
    const K={dep:parseAmt(v.dep)||0,int:parseAmt(v.int)||0,nk:parseAmt(v.nk)||0,ded:v.ded||"",d:today()};change(()=>{tc.kaution=K;});openHtml(kautionLetter(u,tc,K));});
  on("[data-movesend]","click",(e,b)=>{const [uidU,kind]=b.dataset.movesend.split("|");const u=unitById(uidU);change(()=>S.messages.push({id:BE.uuid(),unit:u.id,from:"landlord",text:moveMsg(u,kind),at:Date.now(),unreadT:true}));toast("Umzugs-Checkliste an den Mieter gesendet.");});
}

/* ================= Personen und Rollen: wer ist Mieter, Hausmeister, Verwaltung ================= */
const ROLE_TXT={owner:"Eigentümer",manager:"Verwaltung",janitor:"Hausmeister"};
function teamMembers(){
  if(!isLive())return [{user_id:"me",role:"manager",name:S.session?.name||"Du",self:true},...(S.janitor?.name?[{user_id:"demo-j",role:"janitor",name:S.janitor.name}]:[])];
  if(!state.team&&!state.teamLoading){state.teamLoading=true;BE.listMembers().then(m=>{state.team=m||[];state.teamLoading=false;render();}).catch(()=>{state.team=[];state.teamLoading=false;});}
  const me=BE.info().uid;return (state.team||[]).map(m=>({...m,self:m.user_id===me}));}
function teamSummary(){const ms=teamMembers();const adm=ms.filter(m=>m.role!=="janitor");const jan=S.janitor?.name;
  const jOpen=(S.assign||[]).filter(a=>a.to==="janitor"&&a.status==="offen").length;const act=S.tenants.filter(t=>t.active);const notIn=act.filter(t=>!t.linked).length;
  return `<section class="box"><h3>Wer macht was</h3><div class="slist">
    <button type="button" class="srow" data-open="v-tenants|__team"><span class="dot p-ok"></span><span class="sm"><b>Verwaltung</b><span>${adm.length?esc(adm.map(m=>m.self?"Du":m.name||"ohne Namen").join(", ")):"Du"} · darf alles</span></span><span></span><span class="go">›</span></button>
    ${hasMod("hausmeister")?`<button type="button" class="srow" data-open="v-tenants|__team"><span class="dot ${jan?"p-ok":"p-warn"}"></span><span class="sm"><b>Hausmeister</b><span>${jan?`${esc(jan)} · ${jOpen} offene Aufgabe${jOpen===1?"":"n"}`:"Noch keiner. Jetzt einladen"}</span></span><span></span><span class="go">›</span></button>`:""}
    <div class="srow" style="cursor:default"><span class="dot ${notIn?"p-warn":"p-ok"}"></span><span class="sm"><b>Mieter</b><span>${act.length} aktiv${notIn?` · ${notIn} noch nicht in der App`:" · alle in der App"}</span></span><span></span><span></span></div></div>
    <div class="row"><button type="button" class="primary" data-open="v-tenants|__new">+ Mieter</button><button type="button" data-open="v-tenants|__team">+ Team einladen</button><button type="button" data-tasknew="">Aufgabe vergeben</button>${notIn?`<button type="button" id="letters-all">${notIn} Einladungsbriefe</button>`:""}</div></section>`;}
function teamView(){const ms=teamMembers();const jan=S.janitor||{};const jOpen=(S.assign||[]).filter(a=>a.to==="janitor"&&a.status==="offen");const code=state.teamCode;
  return `${backBar("Alle Personen")}<h2>Team</h2>
  <section class="box"><h3>Jemanden einladen</h3><form class="add" id="f-teaminv" style="border:0;padding:0">
    <label style="flex:2 1 200px">Name<input name="name" required placeholder="z. B. Herr Becker"></label>
    <label style="flex:2 1 220px">Rolle<select name="role">${hasMod("hausmeister")?`<option value="janitor">Hausmeister</option>`:""}<option value="manager">Verwaltung</option></select></label>
    <button class="primary" type="submit">Code erzeugen</button></form>
    ${code?`<div class="callout">Code für <b>${esc(code.name)}</b> (${esc(ROLE_TXT[code.role])}): <b class="mono">${esc(code.code)}</b>, 60 Tage gültig. In der App auf „Mit Code anmelden“ tippen.
      <div class="row" style="margin-top:8px"><button type="button" data-copy="${esc(code.code)}">Code kopieren</button><a class="btn" href="mailto:?subject=${encodeURIComponent("Dein Zugang zu Hauswerk")}&body=${encodeURIComponent(`Hallo ${code.name},\n\ndein Code für Hauswerk: ${code.code}\nIn der App auf „Mit Code anmelden“ tippen und den Code eingeben. Er gilt 60 Tage.`)}">Per E-Mail schicken</a></div></div>`:""}
    <p class="small muted" style="margin:0">Hausmeister sieht Aufgaben, Schäden und das Haus, aber nicht Finanzen und Nebenkosten. Verwaltung darf alles. Mieter lädst du über „+ Mieter“ ein, weil sie zu einer Wohnung gehören.</p></section>
  <section class="box"><h3>Zugänge</h3><div class="list">${ms.map(m=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(m.self?"Du":m.name||"ohne Namen")}</div><div class="d">${esc(ROLE_TXT[m.role]||m.role)}${m.created_at?` · seit ${esc(fmtD(String(m.created_at).slice(0,10)))}`:""}</div>${m.role==="janitor"&&!m.self?`<button type="button" class="mini" data-schatgo="${esc(m.user_id)}" style="margin-top:6px">Nachricht${staffUnread(m.user_id)?` (${staffUnread(m.user_id)})`:""}</button>`:""}</div>${!m.self&&m.role!=="owner"?(state.rmAsk===m.user_id?`<div class="row"><button type="button" class="danger" data-rmmember="${esc(m.user_id)}">Ja, entfernen</button><button type="button" data-rmask="">Nein</button></div>`:`<button type="button" class="ghost" data-rmask="${esc(m.user_id)}">Entfernen</button>`):""}</div>`).join("")||'<p class="muted small" style="margin:0">Lädt …</p>'}</div>
    <p class="small muted" style="margin:0">Rolle ändern: Zugang entfernen und mit der neuen Rolle neu einladen.</p></section>
  ${hasMod("hausmeister")?`<section class="box"><div class="row spread"><h3>Hausmeister</h3><button type="button" class="primary" data-tasknew="__janitor">Aufgabe geben</button></div>
    <form class="add" id="f-janitor" style="border:0;padding:0"><label style="flex:2 1 200px">Name<input name="name" value="${esc(jan.name||"")}" placeholder="z. B. Herr Becker"></label><label style="flex:2 1 200px">Firma<input name="company" value="${esc(jan.company||"")}"></label><label style="flex:1 1 160px">Telefon<input name="phone" type="tel" value="${esc(jan.phone||"")}"></label><button type="submit">Speichern</button></form>
    <div class="slist">${jOpen.map(a=>`<button type="button" class="srow" data-open="v-tasks|${a.id}"><span class="dot ${daysUntil(a.due)<0?"p-bad":"p-warn"}"></span><span class="sm"><b>${esc(a.title)}</b><span>fällig ${fmtD(a.due)}</span></span><span></span><span class="go">›</span></button>`).join("")||'<p class="muted small" style="margin:0">Keine offenen Aufgaben.</p>'}</div></section>`:""}`;}
function wireTeam(){
  on("#f-teaminv","submit",async(e,f)=>{e.preventDefault();const d=fd(f);const name=d.name.trim();
    try{const code=isLive()?await BE.createInvite(d.role,name):"HM-DEMO"+Math.floor(Math.random()*90+10);
      if(d.role==="janitor"&&!S.janitor?.name)change(()=>{S.janitor=Object.assign(S.janitor||{},{name});});
      state.teamCode={code,name,role:d.role};state.team=null;render();if(!isLive())toast("In der Demo ist der Code nur zum Ansehen.");}
    catch(err){toast("Das hat nicht geklappt: "+err.message);}});
  on("[data-rmask]","click",(e,b)=>{state.rmAsk=b.dataset.rmask||null;render();});
  on("[data-tasknew]","click",(e,b)=>{state.vt="neu";state.taskFor=b.dataset.tasknew||"";state.only=null;state.rep=null;if(location.hash==="#v-tasks")render();else location.hash="v-tasks";});
}

/* ================= Sofort startklar: Einstieg für Verwaltungen, Einladungsbriefe, Export ================= */
const startHidden=()=>localStorage.getItem("hw.starthide."+(BE.info().pid||"demo"))==="1";
function startSteps(){const units=S.units.filter(u=>!u.pseudo);const act=S.tenants.filter(t=>t.active);const open=act.filter(t=>!t.linked);
  return [
    {done:units.length>1||act.length>0,t:"Wohnungen und Mieter übernehmen",d:"Liste aus Excel oder deinem bisherigen Programm einfügen. Hauswerk erkennt die Spalten selbst.",btn:`<button type="button" class="primary" id="st-imp">Liste einfügen</button>`},
    {done:act.length>0&&!open.length,t:"Mieter einladen",d:act.length?`${open.length} von ${act.length} Mietern sind noch nicht in der App. Ein Brief pro Mieter mit Code, zum Ausdrucken oder als PDF.`:"Sobald Mieter da sind, druckst du hier alle Einladungen auf einmal.",btn:open.length?`<button type="button" class="primary" id="st-letters">${open.length} Einladungsbriefe erstellen</button>`:""},
    ...(hasMod("hausmeister")?[{done:!!S.janitor?.name,t:"Hausmeister einladen",d:"Er bekommt einen Code und sieht nur Aufgaben, Schäden und das Haus.",btn:`<button type="button" data-open="v-tenants|__team">Hausmeister einladen</button>`}]:[])];}
function startBox(){if(startHidden())return "";const st=startSteps();const n=st.filter(x=>x.done).length;if(n===st.length)return "";
  return `<section class="box"><div class="row spread"><h3>Startklar in 10 Minuten</h3><span class="pill ${n?"p-ok":"p-mute"}">${n} von ${st.length}</span></div>
    <p class="small muted" style="margin:0">Nichts muss umgebaut werden: Hauswerk läuft im Browser und am Handy, ohne Installation. Dein bisheriges Programm kannst du parallel weiter nutzen.</p>
    <ol class="startsteps">${st.map(x=>`<li class="${x.done?"done":""}"><span class="sn">${x.done?"✓":""}</span><div><b>${esc(x.t)}</b><p class="small muted" style="margin:2px 0 6px">${x.d}</p>${x.done?"":x.btn}</div></li>`).join("")}</ol>
    <div class="row"><button type="button" class="ghost mini" id="st-hide">Ausblenden</button></div></section>`;}
function inviteLetters(list){const url=appUrl();
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Einladungen Hauswerk</title><style>body{font:15px/1.6 -apple-system,Segoe UI,sans-serif;margin:0;color:#111}.pg{max-width:680px;margin:0 auto;padding:40px 28px;page-break-after:always}.code{font:700 28px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.06em;border:2px solid #111;border-radius:10px;padding:14px 18px;display:inline-block;margin:8px 0}ol{padding-left:1.3em}.np{text-align:center;padding:16px}@media print{.np{display:none}}</style></head><body>
  <div class="np"><button onclick="print()" style="font:600 16px sans-serif;padding:10px 18px">Drucken oder als PDF speichern</button></div>
  ${list.map(t=>{const u=unitById(t.unit);return `<div class="pg"><p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>${esc(t.name)}<br>${esc(street())} ${esc(u?.hnr||"")}, ${esc(short(u))}</p>
    <h1 style="font-size:22px">Ihre Hausverwaltung jetzt in der App</h1>
    <p>Schäden melden, Zählerstände eintragen, Nachrichten schreiben und Unterlagen zu Ihrer Wohnung ansehen: Das geht ab sofort mit Hauswerk, am Handy oder am Computer. Für Sie ist es kostenlos.</p>
    <p>Ihr persönlicher Code:</p><div class="code">${esc(t.code)}</div>
    <ol><li>Öffnen Sie <b>${esc(url)}</b></li><li>Tippen Sie auf „Mieter“ und geben Sie den Code ein.</li><li>Fertig. Sie sehen nur Ihre eigene Wohnung.</li></ol>
    <p class="small" style="font-size:13px;color:#555">Bitte geben Sie den Code nicht weiter. Ihre Daten liegen auf Servern in Deutschland (Frankfurt).</p><p>${fmtD(today())}</p></div>`;}).join("")}</body></html>`;}
function exportCsv(){const q=v=>{const s=String(v??"");return /[;"\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};const de=n=>n?String(n).replace(".",","):"";
  const rows=sortUnits(S.units.filter(u=>!u.pseudo)).map(u=>{const t=tenantOf(u);const tc=t&&(u.tenancies||[]).find(x=>x.tenant===t.id);const l=t?u.lease:null;
    return [u.hnr,short(u),u.floor,de(u.size),de(u.rooms),t?.name||"",t?.email||"",t?.phone||"",tc?.from?fmtD(tc.from):"",de(l?.cold),de(l?.nk),de(l?.deposit)].map(q).join(";");});
  return "﻿"+IMP_TEMPLATE.split("\r\n")[0]+"\r\n"+rows.join("\r\n")+"\r\n";}
function wireStart(){
  on("#st-imp","click",()=>{state.impopen=true;state.unit=null;location.hash="v-units";});
  on("#st-letters","click",()=>openHtml(inviteLetters(S.tenants.filter(t=>t.active&&!t.linked))));
  on("#st-hide","click",()=>{localStorage.setItem("hw.starthide."+(BE.info().pid||"demo"),"1");render();});
  on("#exportcsv","click",()=>download(`Hauswerk-Wohnungen-und-Mieter-${today()}.csv`,exportCsv(),"text/csv;charset=utf-8"));
  on("#letters-all","click",()=>{const l=S.tenants.filter(t=>t.active&&!t.linked);if(!l.length){toast("Alle Mieter sind schon in der App.");return;}openHtml(inviteLetters(l));});
}

/* Excel (.xlsx) ohne Zusatzbibliothek lesen: ZIP entpacken, erstes Blatt als Tabulator-Text */
async function unzipEntries(buf){const v=new DataView(buf);let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("keine Excel-Datei");
  const n=v.getUint16(e+10,true);let o=v.getUint32(e+16,true);const out={};
  for(let k=0;k<n;k++){const meth=v.getUint16(o+10,true),csz=v.getUint32(o+20,true),nl=v.getUint16(o+28,true),xl=v.getUint16(o+30,true),cl=v.getUint16(o+32,true),lo=v.getUint32(o+42,true);
    const name=new TextDecoder().decode(new Uint8Array(buf,o+46,nl));out[name]={meth,csz,lo};o+=46+nl+xl+cl;}
  const read=async name=>{const f=out[name];if(!f)return null;const ln=v.getUint16(f.lo+26,true),lx=v.getUint16(f.lo+28,true);const data=new Uint8Array(buf,f.lo+30+ln+lx,f.csz);
    if(f.meth===0)return new TextDecoder().decode(data);const ds=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));return await new Response(ds).text();};
  return {names:Object.keys(out),read};}
async function xlsxToText(file){const z=await unzipEntries(await file.arrayBuffer());const P=new DOMParser();
  const ssx=await z.read("xl/sharedStrings.xml");const ss=ssx?[...P.parseFromString(ssx,"application/xml").getElementsByTagName("si")].map(si=>[...si.getElementsByTagName("t")].map(t=>t.textContent).join("")):[];
  const sheet=z.names.filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)))[0];if(!sheet)throw new Error("kein Tabellenblatt gefunden");
  const doc=P.parseFromString(await z.read(sheet),"application/xml");const colN=ref=>{let c=0;for(const ch of ref.replace(/\d+/g,""))c=c*26+ch.charCodeAt(0)-64;return c-1;};
  const xlDate=n=>{const d=new Date(Date.UTC(1899,11,30)+n*864e5);return d.toISOString().slice(0,10);};
  const rows=[...doc.getElementsByTagName("row")].map(r=>{const out=[];for(const c of r.getElementsByTagName("c")){const t=c.getAttribute("t"),s=c.getAttribute("s");const vEl=c.getElementsByTagName("v")[0];let val=vEl?vEl.textContent:"";
    if(t==="s")val=ss[Number(val)]??"";else if(t==="inlineStr")val=[...c.getElementsByTagName("t")].map(x=>x.textContent).join("");else if(t!=="str"&&t!=="b"&&val!==""){const num=Number(val);val=String(num).replace(".",",");c._n=num;}
    out[colN(c.getAttribute("r")||"A")]=val;}return out;});
  const head=(rows[0]||[]).map(x=>String(x||"").toLowerCase());const dateCols=new Set(head.map((h,i)=>/einzug|beginn|seit|datum|^ab$/.test(h)?i:-1).filter(i=>i>=0));
  return rows.filter(r=>r.some(x=>String(x??"").trim())).map((r,ri)=>Array.from({length:Math.max(r.length,head.length)},(_,i)=>{let v=r[i]??"";if(ri>0&&dateCols.has(i)&&/^\d{4,5}(,\d+)?$/.test(v))v=xlDate(Number(v.replace(",",".")));return String(v).replace(/[\t\r\n]+/g," ");}).join("\t")).join("\n");}

/* ================= WEG-Verwaltung: Eigentümer, Wirtschaftsplan, Jahresabrechnung, Versammlung, Beschluss-Sammlung ================= */
const WEG_KINDS=["Verwaltervergütung","Instandhaltung (laufend)","Hausmeister","Gebäudereinigung","Gartenpflege","Allgemeinstrom (Beleuchtung)","Wasser und Abwasser","Heizung","Müllabfuhr","Gebäudeversicherung","Haftpflichtversicherung","Wartung Rauchmelder","Aufzug","Schornsteinfeger","Bankgebühren","Sonstiges"];
const WEG_KEYS={mea:"nach Miteigentumsanteilen",units:"je Wohnung gleich"};
function wegState(){S.weg=S.weg||{};const W=S.weg;W.owners=W.owners||{};W.plans=W.plans||{};W.accts=W.accts||{};W.meetings=W.meetings||[];W.res=W.res||[];return W;}
const wegUnits=()=>sortUnits(S.units.filter(u=>!u.pseudo));
const wegMea=id=>Number(wegState().owners[id]?.mea)||0;
const wegMeaSum=()=>wegUnits().reduce((s,u)=>s+wegMea(u.id),0);
function wegShare(u,line){const n=wegUnits().length||1;const sum=wegMeaSum();const a=Number(line.amount)||0;return line.key==="units"||!sum?a/n:a*wegMea(u.id)/sum;}
function wegPlanCalc(P){const sum=wegMeaSum()||1;return wegUnits().map(u=>{const costs=(P.costs||[]).reduce((s,l)=>s+wegShare(u,l),0);const res=(Number(P.reserve)||0)*(wegMeaSum()?wegMea(u.id)/sum:1/(wegUnits().length||1));const year=costs+res;return {u,costs,res,year,month:Math.ceil(year/12*100)/100};});}
function wegOwnerName(u){return wegState().owners[u.id]?.name||"Eigentümer offen";}
function wegLetterHead(u){return `<p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>${esc(wegOwnerName(u))}<br>Wohnung ${esc(street())} ${esc(u.hnr)}, ${esc(short(u))} · MEA ${num(wegMea(u.id),1)}/${num(wegMeaSum(),1)}</p>`;}
const WEG_CSS=`body{font:14px/1.5 -apple-system,Segoe UI,sans-serif;color:#111;margin:0}.pg{max-width:760px;margin:0 auto;padding:30px 24px;page-break-after:always}table{width:100%;border-collapse:collapse}td,th{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}td.n,th.n{text-align:right}.s td{font-weight:700;border-top:2px solid #111}h1{font-size:20px}.np{text-align:center;padding:14px}@media print{.np{display:none}}`;
const wegDoc=(title,pages)=>`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${WEG_CSS}</style></head><body><div class="np"><button onclick="print()" style="font:600 15px sans-serif;padding:9px 16px">Drucken oder als PDF speichern</button></div>${pages.join("")}</body></html>`;
function wegPlanLetters(y,P,only){const R=wegPlanCalc(P).filter(r=>!only||only.includes(r.u.id));return wegDoc(`Wirtschaftsplan ${y}`,R.map(r=>`<div class="pg">${wegLetterHead(r.u)}<h1>Einzelwirtschaftsplan ${esc(y)}</h1>
  <table><thead><tr><th>Position</th><th>Verteilung</th><th class="n">Gesamt</th><th class="n">Ihr Anteil</th></tr></thead><tbody>${(P.costs||[]).map(l=>`<tr><td>${esc(l.kind)}</td><td>${esc(WEG_KEYS[l.key]||"")}</td><td class="n">${eur(l.amount)}</td><td class="n">${eur(wegShare(r.u,l))}</td></tr>`).join("")}
  <tr><td>Zuführung Erhaltungsrücklage</td><td>${esc(WEG_KEYS.mea)}</td><td class="n">${eur(P.reserve)}</td><td class="n">${eur(r.res)}</td></tr><tr class="s"><td colspan="3">Summe im Jahr</td><td class="n">${eur(r.year)}</td></tr><tr class="s"><td colspan="3">Hausgeld pro Monat</td><td class="n">${eur(r.month)}</td></tr></tbody></table>
  <p>Grundlage ist § 28 Abs. 1 WEG. Das Hausgeld wird fällig, sobald die Eigentümerversammlung den Wirtschaftsplan beschlossen hat${P.decided?` (beschlossen am ${fmtD(P.decided)})`:""}.</p><p>${fmtD(today())}</p></div>`));}
function wegAcctCalc(y){const W=wegState();const A=W.accts[y]||{costs:[]};const P=W.plans[y]||{costs:[],reserve:0};const pr=Object.fromEntries(wegPlanCalc(P).map(r=>[r.u.id,r]));const sum=wegMeaSum()||1;
  const resSoll=Number(A.reserveIn??P.reserve)||0;
  const rows=wegUnits().map(u=>{const costs=(A.costs||[]).reduce((s,l)=>s+wegShare(u,l),0);const res=resSoll*(wegMeaSum()?wegMea(u.id)/sum:1/(wegUnits().length||1));const soll=costs+res;const paid=A.paid?.[u.id]!=null?Number(A.paid[u.id]):(pr[u.id]?.month||0)*12;return {u,costs,res,soll,paid,diff:paid-soll};});
  const rStart=Number(A.reserveStart)||0,rOut=Number(A.reserveOut)||0;return {A,P,rows,resSoll,rStart,rOut,rEnd:rStart+resSoll-rOut};}
function wegAcctLetters(y,only){const C=wegAcctCalc(y);return wegDoc(`Jahresabrechnung ${y}`,[...C.rows.filter(r=>!only||only.includes(r.u.id)).map(r=>`<div class="pg">${wegLetterHead(r.u)}<h1>Jahresabrechnung ${esc(y)}: Ihre Einzelabrechnung</h1>
  <table><thead><tr><th>Position</th><th>Verteilung</th><th class="n">Gesamt</th><th class="n">Ihr Anteil</th></tr></thead><tbody>${(C.A.costs||[]).map(l=>`<tr><td>${esc(l.kind)}</td><td>${esc(WEG_KEYS[l.key]||"")}</td><td class="n">${eur(l.amount)}</td><td class="n">${eur(wegShare(r.u,l))}</td></tr>`).join("")}
  <tr><td>Zuführung Erhaltungsrücklage</td><td>${esc(WEG_KEYS.mea)}</td><td class="n">${eur(C.resSoll)}</td><td class="n">${eur(r.res)}</td></tr><tr class="s"><td colspan="3">Ihr Anteil gesamt</td><td class="n">${eur(r.soll)}</td></tr><tr><td colspan="3">Von Ihnen gezahltes Hausgeld</td><td class="n">${eur(r.paid)}</td></tr>
  <tr class="s"><td colspan="3">${r.diff>=0?"Guthaben":"Nachzahlung"}</td><td class="n">${eur(Math.abs(r.diff))}</td></tr></tbody></table>
  <p>Beschlossen wird nach § 28 Abs. 2 WEG nur über die Nachschüsse oder die Anpassung der Vorschüsse, also über die Zeile „${r.diff>=0?"Guthaben":"Nachzahlung"}“.</p><p>${fmtD(today())}</p></div>`),
  `<div class="pg"><h1>Vermögensbericht ${esc(y)} (§ 28 Abs. 4 WEG)</h1><table><tbody><tr><td>Erhaltungsrücklage am 1.1.</td><td class="n">${eur(C.rStart)}</td></tr><tr><td>Zuführung</td><td class="n">${eur(C.resSoll)}</td></tr><tr><td>Entnahmen</td><td class="n">${C.rOut?"−":""}${eur(C.rOut)}</td></tr><tr class="s"><td>Erhaltungsrücklage am 31.12.</td><td class="n">${eur(C.rEnd)}</td></tr>
  <tr><td>Kontostand Gemeinschaftskonto am 31.12.</td><td class="n">${eur(C.A.bank)}</td></tr><tr><td>Offene Hausgeld-Forderungen</td><td class="n">${eur(C.rows.filter(r=>r.diff<0).reduce((s,r)=>s-r.diff,0))}</td></tr></tbody></table><p>${fmtD(today())}</p></div>`]);}
const wegNeedsVote=t=>!/^verschiedenes|ohne beschluss/i.test(t.trim());
function wegTopsDefault(){const y=new Date().getFullYear();return [`Genehmigung der Jahresabrechnung ${y-1}: Nachschüsse und Anpassung der Vorschüsse`,`Beschluss über den Wirtschaftsplan ${y}`,"Erhaltungsmaßnahmen am Gemeinschaftseigentum","Verschiedenes (ohne Beschluss)"].join("\n");}
function wegInvite(M,only){return wegDoc("Einladung Eigentümerversammlung",wegUnitsOf(only).map(u=>`<div class="pg">${wegLetterHead(u)}<h1>Einladung zur ordentlichen Eigentümerversammlung</h1>
  <p>Wir laden Sie herzlich ein am <b>${fmtD(M.date)} um ${esc(M.time||"")} Uhr</b>${M.place?`, Ort: <b>${esc(M.place)}</b>`:""}.${M.online?` Sie können auch online teilnehmen (§ 23 Abs. 1a WEG): ${esc(M.online)}`:""}</p>
  <h2 style="font-size:16px">Tagesordnung</h2><ol>${M.tops.map(t=>`<li>${esc(t.t)}${t.vote?"":" "}</li>`).join("")}</ol>
  <p>Wenn Sie nicht teilnehmen können, dürfen Sie sich mit schriftlicher Vollmacht (Textform) vertreten lassen.</p><p>${fmtD(today())}</p></div>`));}
function wegProtocol(M){return wegDoc("Niederschrift Eigentümerversammlung",[`<div class="pg"><h1>Niederschrift der Eigentümerversammlung vom ${fmtD(M.date)}</h1><p>${esc(S.house.name||"")}, ${esc(street())}, ${esc(S.house.city||"")}<br>Ort: ${esc(M.place||"")}${M.online?" (auch online)":""} · Leitung: ${esc(M.chair||"Verwaltung")}</p>
  ${M.tops.map((t,i)=>`<h2 style="font-size:15px">TOP ${i+1}: ${esc(t.t)}</h2>${t.vote?`<p>Abstimmung nach ${t.mode==="mea"?"Miteigentumsanteilen":"Köpfen"}: Ja ${num(t.yes||0,t.mode==="mea"?1:0)}, Nein ${num(t.no||0,t.mode==="mea"?1:0)}, Enthaltung ${num(t.abst||0,t.mode==="mea"?1:0)}.</p><p><b>${(t.yes||0)>(t.no||0)?"Der Beschlussantrag ist angenommen.":"Der Beschlussantrag ist abgelehnt."}</b>${t.text?` Wortlaut: ${esc(t.text)}`:""}</p>`:`<p>${esc(t.text||"Aussprache ohne Beschluss.")}</p>`}`).join("")}
  <p style="margin-top:40px">______________________ Versammlungsleitung &nbsp;&nbsp; ______________________ Wohnungseigentümer (§ 24 Abs. 6 WEG)</p></div>`]);}
function wegResList(){const W=wegState();return wegDoc("Beschluss-Sammlung",[`<div class="pg"><h1>Beschluss-Sammlung (§ 24 Abs. 7 WEG)</h1><p>${esc(S.house.name||"")}, ${esc(street())}</p><table><thead><tr><th>Nr.</th><th>Datum</th><th>Art</th><th>Wortlaut</th><th>Ergebnis</th><th>Vermerke</th></tr></thead><tbody>${W.res.map(r=>`<tr><td>${r.no}</td><td>${fmtD(r.date)}</td><td>${esc(r.kind)}</td><td>${esc(r.text)}</td><td>${esc(r.result)}</td><td>${esc((r.notes||[]).map(n=>fmtD(n.d)+": "+n.t).join("; "))}</td></tr>`).join("")}</tbody></table><p>Stand ${fmtD(today())}</p></div>`]);}
V["v-weg"]=()=>{const W=wegState();const tab=state.wtab||"eig";const y=String(state.wy||new Date().getFullYear());const ys=[0,1,-1,-2].map(i=>String(new Date().getFullYear()+i));const us=wegUnits();const sum=wegMeaSum();
  const tabs=`<div class="seg tabs" role="tablist">${[["eig","Eigentümer"],["plan","Wirtschaftsplan"],["hg","Hausgeld"],["abr","Abrechnung"],["vers","Versammlung"],["bes","Beschlüsse"]].map(([k,l])=>`<button type="button" role="tab" data-wtab="${k}" aria-pressed="${tab===k}">${l}</button>`).join("")}</div>`;
  const ysel=`<div class="seg tabs">${ys.map(x=>`<button type="button" data-wy="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div>`;let body="";
  if(tab==="eig") body=`<section class="box"><h3>Eigentümer und Miteigentumsanteile</h3><p class="small muted" style="margin:0">Die Anteile stehen in der Teilungserklärung, meist in Tausendsteln. Kosten werden danach verteilt (§ 16 Abs. 2 WEG), wenn nichts anderes beschlossen ist.</p>
    <form id="f-wegown"><div class="ftbl"><table class="keep"><thead><tr><th>Wohnung</th><th>Eigentümer</th><th>E-Mail</th><th style="width:7em">MEA</th><th>Zugang</th></tr></thead><tbody>${us.map(u=>{const o=W.owners[u.id]||{};return `<tr><td><b>${esc(u.hnr)} · ${esc(short(u))}</b></td><td><input name="n_${u.id}" value="${esc(o.name||"")}" placeholder="Name"></td><td><input name="e_${u.id}" type="email" value="${esc(o.email||"")}"></td><td><input name="m_${u.id}" inputmode="decimal" value="${o.mea!=null?esc(String(o.mea).replace(".",",")):""}"></td><td>${o.code?`<span class="mono small">${esc(o.code)}</span>`:'<span class="small muted">noch keiner</span>'} <button type="button" class="mini ghost" data-aseig="${u.id}">Ansicht</button></td></tr>`;}).join("")}</tbody></table></div>
    <div class="row spread"><span class="small ${sum&&![1000,10000,100000,100].includes(Math.round(sum))?"err":"muted"}">Summe der Anteile: <b>${num(sum,1)}</b>${sum&&![1000,10000,100000,100].includes(Math.round(sum))?" (meist 1.000 oder 10.000, bitte prüfen)":""}</span><button class="primary" type="submit">Speichern</button></div></form>
    <div class="row"><button type="button" id="wowninv">Zugänge für Eigentümer erstellen und Briefe drucken</button><span class="small muted">Ein Code je Eigentümer, auch bei mehreren Wohnungen.</span></div></section>`;
  if(tab==="plan"){const P=W.plans[y]||{costs:[],reserve:0};const R=wegPlanCalc(P);
    body=`${ysel}<section class="box"><h3>Wirtschaftsplan ${esc(y)}</h3>${P.costs.length?`<div class="ftbl"><table class="keep"><thead><tr><th>Position</th><th>Verteilung</th><th class="num">Betrag</th><th class="c-ck"></th></tr></thead><tbody>${P.costs.map((l,i)=>`<tr><td>${esc(l.kind)}</td><td>${esc(WEG_KEYS[l.key])}</td><td class="num">${eur(l.amount)}</td><td class="c-ck"><button type="button" class="ghost mini" data-wpdel="${i}" aria-label="Löschen">✕</button></td></tr>`).join("")}</tbody></table></div>`:""}
      <form class="add" id="f-wegplan"><label style="flex:2 1 200px">Position<select name="kind">${WEG_KINDS.map(k=>`<option>${k}</option>`).join("")}</select></label><label style="flex:1 1 170px">Verteilung<select name="key">${Object.entries(WEG_KEYS).map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></label><label style="flex:0 1 140px">Betrag €<input name="amount" inputmode="decimal" required></label><button class="primary" type="submit">Hinzufügen</button></form>
      ${!P.costs.length&&W.plans[String(Number(y)-1)]?.costs?.length?`<button type="button" class="mini" id="wpprev">Positionen vom Vorjahr übernehmen</button>`:""}
      <div class="fields"><label style="flex:0 1 240px">Zuführung Erhaltungsrücklage €/Jahr<input data-wpres inputmode="decimal" value="${esc(String(P.reserve||"").replace(".",","))}"></label><label style="flex:0 1 200px">Beschlossen am<input data-wpdec type="date" value="${esc(P.decided||"")}"></label></div></section>
    <section class="box"><h3>Hausgeld je Eigentümer</h3>${sum?"":'<div class="callout warnc">Bitte zuerst unter „Eigentümer“ die Miteigentumsanteile eintragen. Bis dahin wird je Wohnung gleich verteilt.</div>'}
      <div class="tbl"><table><thead><tr><th>Wohnung</th><th>Eigentümer</th><th class="num">Kosten</th><th class="num">Rücklage</th><th class="num">Hausgeld/Monat</th></tr></thead><tbody>${R.map(r=>`<tr><td><b>${esc(r.u.hnr)} · ${esc(short(r.u))}</b></td><td>${esc(wegOwnerName(r.u))}</td><td class="num">${eur(r.costs)}</td><td class="num">${eur(r.res)}</td><td class="num"><b>${eur(r.month)}</b></td></tr>`).join("")}</tbody></table></div>
      <div class="row"><button type="button" class="primary" id="wpsend" ${P.costs.length?"":"disabled"}>An alle Eigentümer senden</button><button type="button" id="wpletters" ${P.costs.length?"":"disabled"}>Als PDF</button></div></section>`;}
  if(tab==="hg") body=wegHgTab(y);
  if(tab==="abr"){const C=wegAcctCalc(y);const A=C.A;
    body=`${ysel}<section class="box"><h3>Tatsächliche Kosten ${esc(y)}</h3>${(A.costs||[]).length?`<div class="ftbl"><table class="keep"><thead><tr><th>Position</th><th>Verteilung</th><th class="num">Betrag</th><th class="c-ck"></th></tr></thead><tbody>${A.costs.map((l,i)=>`<tr><td>${esc(l.kind)}</td><td>${esc(WEG_KEYS[l.key])}</td><td class="num">${eur(l.amount)}</td><td class="c-ck"><button type="button" class="ghost mini" data-wadel="${i}" aria-label="Löschen">✕</button></td></tr>`).join("")}</tbody></table></div>`:""}
      <form class="add" id="f-wegacct"><label style="flex:2 1 200px">Position<select name="kind">${WEG_KINDS.map(k=>`<option>${k}</option>`).join("")}</select></label><label style="flex:1 1 170px">Verteilung<select name="key">${Object.entries(WEG_KEYS).map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></label><label style="flex:0 1 140px">Betrag €<input name="amount" inputmode="decimal" required></label><button class="primary" type="submit">Hinzufügen</button></form>
      ${!(A.costs||[]).length&&C.P.costs.length?`<button type="button" class="mini" id="waplan">Positionen aus dem Wirtschaftsplan übernehmen</button>`:""}
      <div class="fields">${[["reserveStart","Rücklage am 1.1. €",C.rStart],["reserveIn","Zuführung Rücklage €",C.resSoll],["reserveOut","Entnahmen aus der Rücklage €",C.rOut],["bank","Kontostand am 31.12. €",A.bank||0]].map(([k,l,v])=>`<label style="flex:1 1 180px">${l}<input data-wa="${k}" inputmode="decimal" value="${esc(String(v||0).replace(".",","))}"></label>`).join("")}</div></section>
    <section class="box"><h3>Ergebnis je Eigentümer</h3><div class="tbl"><table><thead><tr><th>Wohnung</th><th class="num">Anteil</th><th class="num">Gezahlt</th><th class="num">Ergebnis</th></tr></thead><tbody>${C.rows.map(r=>`<tr><td><b>${esc(r.u.hnr)} · ${esc(short(r.u))}</b><br><span class="small muted">${esc(wegOwnerName(r.u))}</span></td><td class="num">${eur(r.soll)}</td><td class="num"><input data-wpaid="${r.u.id}" inputmode="decimal" value="${esc(String(Math.round(r.paid*100)/100).replace(".",","))}" style="max-width:8em;text-align:right"></td><td class="num"><span class="pill ${r.diff>=0?"p-ok":"p-warn"}">${r.diff>=0?"Guthaben ":"Nachzahlung "}${eur(Math.abs(r.diff))}</span></td></tr>`).join("")}</tbody></table></div>
      <p class="small muted" style="margin:0">Rücklage am 31.12.: <b>${eur(C.rEnd)}</b>. Gezahltes Hausgeld ist mit dem Wirtschaftsplan vorbelegt; Abweichungen trägst du direkt ein.</p>
      <div class="row"><button type="button" class="primary" id="wasend" ${(A.costs||[]).length?"":"disabled"}>An alle Eigentümer senden</button><button type="button" id="waletters" ${(A.costs||[]).length?"":"disabled"}>Als PDF</button></div></section>`;}
  if(tab==="vers"){const M=W.meetings.find(m=>m.id===state.wmeet);
    if(M){const days=Math.round((D(M.date)-D(today()))/864e5);
      body=`<button type="button" class="back" data-wmeet="">‹ Alle Versammlungen</button><section class="box"><h3>Versammlung am ${fmtD(M.date)}, ${esc(M.time||"")} Uhr</h3><p class="small muted" style="margin:0">${esc(M.place||"")}${M.online?" · auch online":""}</p>
        ${M.closed?`<div class="callout">Abgeschlossen am ${fmtD(M.closed)}. Die Beschlüsse stehen in der Beschluss-Sammlung.</div>`:days<21&&!M.invited?`<div class="callout warnc">Bis zur Versammlung sind es nur ${days} Tage. Die Einladung muss mindestens drei Wochen vorher zugehen (§ 24 Abs. 4 WEG).</div>`:""}
        <div class="row">${M.closed?"":`<button type="button" class="primary" data-winvsend="${M.id}">${M.invited?`Erneut an Eigentümer senden (zuletzt ${fmtD(M.invited)})`:"Einladung an alle Eigentümer senden"}</button>`}<button type="button" data-winv="${M.id}">Als PDF</button>${M.closed?`<button type="button" data-wprot="${M.id}">Niederschrift ansehen</button>`:""}</div></section>
        ${M.closed?"":`<form id="f-wegvote" data-id="${M.id}">${M.tops.map((t,i)=>`<section class="box"><h3>TOP ${i+1}: ${esc(t.t)}</h3>${t.vote?`<label style="display:block">Beschlussantrag (Wortlaut)<textarea name="text_${i}" rows="2" style="width:100%">${esc(t.text||"")}</textarea></label>
          <div class="fields"><label style="flex:1 1 150px">Zählen nach<select name="mode_${i}"><option value="kopf" ${t.mode!=="mea"?"selected":""}>Köpfen (Gesetz)</option><option value="mea" ${t.mode==="mea"?"selected":""}>Miteigentumsanteilen</option></select></label><label style="flex:0 1 100px">Ja<input name="yes_${i}" inputmode="decimal" value="${t.yes??""}"></label><label style="flex:0 1 100px">Nein<input name="no_${i}" inputmode="decimal" value="${t.no??""}"></label><label style="flex:0 1 110px">Enthaltung<input name="abst_${i}" inputmode="decimal" value="${t.abst??""}"></label></div>`
          :`<label style="display:block">Notiz für die Niederschrift<textarea name="text_${i}" rows="2" style="width:100%">${esc(t.text||"")}</textarea></label>`}</section>`).join("")}
          <section class="box"><div class="fields"><label style="flex:1 1 220px">Versammlungsleitung<input name="chair" value="${esc(M.chair||"")}"></label></div><div class="row"><button type="submit" name="save" value="1">Zwischenspeichern</button><button type="submit" class="primary" name="close" value="1">Versammlung abschließen und Niederschrift erstellen</button></div><p class="small muted" style="margin:0">Angenommen ist ein Antrag, wenn es mehr Ja- als Nein-Stimmen gibt (§ 25 Abs. 1 WEG). Enthaltungen zählen nicht mit.</p></section></form>`}`;}
    else body=`<section class="box"><h3>Neue Versammlung</h3><form class="add" id="f-wegmeet" style="border:0;padding:0"><label style="flex:0 1 170px">Datum<input name="date" type="date" required value="${addDays(today(),28)}"></label><label style="flex:0 1 120px">Uhrzeit<input name="time" type="time" value="18:00"></label><label style="flex:2 1 220px">Ort<input name="place" placeholder="z. B. Gemeindesaal, Hauptstraße 1"></label><label style="flex:2 1 220px">Online-Link (optional)<input name="online" placeholder="https://…"></label>
      <label style="flex:1 1 100%">Tagesordnung, ein Punkt pro Zeile<textarea name="tops" rows="5" style="width:100%">${esc(wegTopsDefault())}</textarea></label><button class="primary" type="submit">Anlegen</button></form><p class="small muted" style="margin:0">Die Einladung muss mindestens drei Wochen vorher zugehen (§ 24 Abs. 4 WEG). Hauswerk schlägt deshalb ein Datum in vier Wochen vor.</p></section>
      <section class="box"><h3>Versammlungen</h3><div class="slist">${W.meetings.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(m=>`<button type="button" class="srow" data-wmeet="${m.id}"><span class="dot ${m.closed?"p-ok":"p-warn"}"></span><span class="sm"><b>${fmtD(m.date)} · ${m.tops.length} Punkte</b><span>${m.closed?"abgeschlossen":m.invited?"eingeladen am "+fmtD(m.invited):"noch nicht eingeladen"}</span></span><span></span><span class="go">›</span></button>`).join("")||'<p class="muted small" style="margin:0">Noch keine Versammlung.</p>'}</div></section>`;}
  if(tab==="bes") body=`<section class="box"><div class="row spread"><h3>Beschluss-Sammlung</h3><button type="button" id="wreslist" ${W.res.length?"":"disabled"}>Drucken</button></div><p class="small muted" style="margin:0">Pflicht nach § 24 Abs. 7 WEG: fortlaufend nummeriert, unverzüglich eingetragen. Beschlüsse aus Versammlungen kommen automatisch hinein.</p>
    <div class="list">${W.res.slice().reverse().map(r=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">Nr. ${r.no} · ${esc(r.text)}</div><div class="d">${fmtD(r.date)} · ${esc(r.kind)} · <b>${esc(r.result)}</b>${(r.notes||[]).map(n=>` · ${fmtD(n.d)}: ${esc(n.t)}`).join("")}</div></div><button type="button" class="mini" data-wnote="${r.no}">Vermerk</button></div>${state.wnote===r.no?`<form class="add" id="f-wegnote" data-no="${r.no}"><label style="flex:2 1 220px">Vermerk<input name="t" required placeholder="z. B. angefochten, Urteil vom …, aufgehoben"></label><button class="primary" type="submit">Eintragen</button></form>`:""}`).join("")||'<p class="muted small" style="margin:0">Noch keine Beschlüsse.</p>'}</div>
    <form class="add" id="f-wegumlauf"><label style="flex:2 1 260px">Umlaufbeschluss (Wortlaut)<input name="text" required></label><label style="flex:0 1 170px">Datum<input name="date" type="date" value="${today()}"></label><label style="flex:0 1 160px">Ergebnis<select name="result"><option>angenommen</option><option>abgelehnt</option></select></label><button type="submit">Eintragen</button></form></section>`;
  return `<div><div class="eyebrow">Wohnungseigentümergemeinschaft · ${us.length} Einheiten</div><h2>WEG-Verwaltung</h2></div>${tabs}${body}`;};
function wireWeg(){
  on("[data-wtab]","click",(e,b)=>{state.wtab=b.dataset.wtab;state.wmeet=null;render();});
  on("[data-wy]","click",(e,b)=>{state.wy=b.dataset.wy;render();});
  on("#wegon","click",()=>{change(()=>{wegState().on=!S.weg.on;});toast(S.weg.on?"WEG-Verwaltung ist eingeschaltet. Du findest sie im Menü.":"WEG-Verwaltung ist ausgeschaltet.");});
  on("#f-wegown","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>{const W=wegState();wegUnits().forEach(u=>{W.owners[u.id]={...(W.owners[u.id]||{}),name:(d["n_"+u.id]||"").trim(),email:(d["e_"+u.id]||"").trim(),mea:d["m_"+u.id]?parseAmt(d["m_"+u.id]):null};});});toast("Eigentümer gespeichert.");});
  const plan=()=>{const W=wegState();const y=String(state.wy||new Date().getFullYear());W.plans[y]=W.plans[y]||{costs:[],reserve:0,decided:""};return W.plans[y];};
  const acct=()=>{const W=wegState();const y=String(state.wy||new Date().getFullYear());W.accts[y]=W.accts[y]||{costs:[],paid:{}};return W.accts[y];};
  on("#f-wegplan","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>plan().costs.push({id:uid(),kind:d.kind,key:d.key,amount:parseAmt(d.amount)||0}));});
  on("[data-wpdel]","click",(e,b)=>change(()=>plan().costs.splice(Number(b.dataset.wpdel),1)));
  on("#wpprev","click",()=>{const y=String(state.wy||new Date().getFullYear());const prev=wegState().plans[String(Number(y)-1)];change(()=>{plan().costs=prev.costs.map(c=>({...c,id:uid()}));plan().reserve=prev.reserve;});toast("Vom Vorjahr übernommen. Bitte Beträge prüfen.");});
  on("[data-wpres]","change",(e,i)=>change(()=>{plan().reserve=parseAmt(i.value)||0;}));
  on("[data-wpdec]","change",(e,i)=>change(()=>{plan().decided=i.value;}));
  on("#wpletters","click",()=>{const y=String(state.wy||new Date().getFullYear());openHtml(wegPlanLetters(y,plan()));});
  on("#f-wegacct","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>acct().costs.push({id:uid(),kind:d.kind,key:d.key,amount:parseAmt(d.amount)||0}));});
  on("[data-wadel]","click",(e,b)=>change(()=>acct().costs.splice(Number(b.dataset.wadel),1)));
  on("#waplan","click",()=>change(()=>{acct().costs=plan().costs.map(c=>({...c,id:uid()}));}));
  on("[data-wa]","change",(e,i)=>change(()=>{acct()[i.dataset.wa]=parseAmt(i.value)||0;}));
  on("[data-wpaid]","change",(e,i)=>change(()=>{const A=acct();A.paid=A.paid||{};A.paid[i.dataset.wpaid]=parseAmt(i.value)||0;}));
  on("#waletters","click",()=>openHtml(wegAcctLetters(String(state.wy||new Date().getFullYear()))));
  on("#f-wegmeet","submit",(e,f)=>{e.preventDefault();const d=fd(f);const id=uid();
    change(()=>wegState().meetings.push({id,date:d.date,time:d.time,place:d.place.trim(),online:d.online.trim(),invited:"",closed:"",chair:"",tops:d.tops.split("\n").map(t=>t.trim()).filter(Boolean).map(t=>({t,vote:wegNeedsVote(t),mode:"kopf",text:""}))}));state.wmeet=id;render();});
  on("[data-wmeet]","click",(e,b)=>{state.wmeet=b.dataset.wmeet||null;render();});
  on("[data-winv]","click",(e,b)=>{const M=wegState().meetings.find(m=>m.id===b.dataset.winv);openHtml(wegInvite(M));if(!M.invited)change(()=>{M.invited=today();});});
  on("[data-wprot]","click",(e,b)=>openHtml(wegProtocol(wegState().meetings.find(m=>m.id===b.dataset.wprot))));
  on("#f-wegvote","submit",(e,f)=>{e.preventDefault();const close=e.submitter?.name==="close";const W=wegState();const M=W.meetings.find(m=>m.id===f.dataset.id);const d=fd(f);
    change(()=>{M.chair=d.chair||"";M.tops.forEach((t,i)=>{t.text=(d["text_"+i]||"").trim();if(t.vote){t.mode=d["mode_"+i];t.yes=parseAmt(d["yes_"+i])||0;t.no=parseAmt(d["no_"+i])||0;t.abst=parseAmt(d["abst_"+i])||0;}});
      if(close){M.closed=today();M.tops.filter(t=>t.vote).forEach(t=>{W.res.push({no:W.res.length+1,date:M.date,kind:"Versammlung, "+(M.place||"ohne Ort")+(M.online?" (auch online)":""),meeting:M.id,text:t.text||t.t,result:t.yes>t.no?"angenommen":"abgelehnt",notes:[]});});wegPublish("prot",M.id,null,`Niederschrift Versammlung ${fmtD(M.date)}`,wegProtocol(M),{date:M.date});wegPublishRes();}});
    if(close){openHtml(wegProtocol(M));toast("Abgeschlossen. Beschlüsse sind in der Beschluss-Sammlung.");}else toast("Gespeichert.");});
  on("#wreslist","click",()=>openHtml(wegResList()));
  on("[data-wnote]","click",(e,b)=>{const n=Number(b.dataset.wnote);state.wnote=state.wnote===n?null:n;render();});
  on("#f-wegnote","submit",(e,f)=>{e.preventDefault();const r=wegState().res.find(x=>x.no===Number(f.dataset.no));const d=fd(f);change(()=>{r.notes=r.notes||[];r.notes.push({d:today(),t:d.t.trim()});wegPublishRes();});state.wnote=null;render();});
  on("#f-wegumlauf","submit",(e,f)=>{e.preventDefault();const d=fd(f);change(()=>{const W=wegState();W.res.push({no:W.res.length+1,date:d.date,kind:"Umlaufbeschluss",text:d.text.trim(),result:d.result,notes:[]});wegPublishRes();});toast("In die Beschluss-Sammlung eingetragen.");});
}

/* ================= WEG: Eigentümer-Zugang, Unterlagen an Eigentümer, Hausgeld-Abgleich ================= */
const wegDocId=(kind,y,unit)=>`weg:${BE.info().pid||"demo"}:${kind}:${y}:${unit||"alle"}`;
function wegPublish(kind,y,unit,t,html,info){S.wegDocs=S.wegDocs||[];const id=wegDocId(kind,y,unit);const doc={id,kind,y:String(y),unit:unit||null,t,d:today(),html,info:info||{}};const i=S.wegDocs.findIndex(x=>x.id===id);if(i>=0)S.wegDocs[i]=doc;else S.wegDocs.push(doc);}
function wegPublishRes(){const W=wegState();wegPublish("res","alle",null,"Beschluss-Sammlung",wegResList(),{rows:W.res.map(r=>({no:r.no,date:r.date,kind:r.kind,text:r.text,result:r.result,notes:r.notes||[]}))});}
const wegUnitsOf=only=>only?wegUnits().filter(u=>only.includes(u.id)):wegUnits();
/* Hausgeld-Abgleich mit dem Konto der Gemeinschaft */
function wegBank(){const W=wegState();W.bank=W.bank||{tx:[],rules:{}};return W.bank;}
function wegGuess(r){const B=wegBank();const W=wegState();if(r.iban&&B.rules[r.iban])return B.rules[r.iban];const hay=(r.name+" "+r.text).toLowerCase();
  const byName=wegUnits().filter(u=>nameTokens(W.owners[u.id]?.name).some(w=>hay.includes(w)));if(byName.length===1)return byName[0].id;
  const y=r.d.slice(0,4);const P=W.plans[y];if(P){const hits=wegPlanCalc(P).filter(x=>Math.abs(x.month-r.amt)<0.01);if(hits.length===1)return hits[0].u.id;}return null;}
function wegImportBank(text){const B=wegBank();const rows=parseStatement(text);const seen=new Set(B.tx.map(x=>x.key));let n=0,auto=0;
  rows.filter(r=>r.amt>0).forEach(r=>{const key=[r.d,r.amt.toFixed(2),r.iban,r.text.slice(0,60)].join("|");if(seen.has(key))return;seen.add(key);const unit=wegGuess(r);if(unit)auto++;B.tx.push({id:uid(),key,d:r.d,amt:Math.round(r.amt*100)/100,name:r.name,iban:r.iban,text:r.text,unit});n++;});
  B.tx.sort((a,b)=>b.d.localeCompare(a.d));return {n,auto};}
function wegHgAccount(y){const W=wegState();const P=W.plans[y];const R=P?Object.fromEntries(wegPlanCalc(P).map(r=>[r.u.id,r.month])):{};const nowM=y<String(new Date().getFullYear())?12:y>String(new Date().getFullYear())?0:new Date().getMonth()+1;
  return wegUnits().map(u=>{const per=R[u.id]||0;const months=Array.from({length:12},(_,i)=>{const ym=`${y}-${String(i+1).padStart(2,"0")}`;const ist=wegBank().tx.filter(x=>x.unit===u.id&&x.d.slice(0,7)===ym).reduce((a,b)=>a+b.amt,0);return {s:i<nowM?per:0,ist};});
    const soll=months.reduce((a,b)=>a+b.s,0),ist=months.reduce((a,b)=>a+b.ist,0);return {u,per,months,soll,ist,saldo:Math.round((ist-soll)*100)/100};});}
function wegReminder(y,r){return wegDoc("Zahlungserinnerung Hausgeld",[`<div class="pg">${wegLetterHead(r.u)}<h1>Zahlungserinnerung Hausgeld ${esc(y)}</h1><p>nach unseren Unterlagen ist beim Hausgeld für Ihre Wohnung ein Betrag offen:</p>
  <table><tbody><tr><td>Hausgeld bis heute (Soll)</td><td class="n">${eur(r.soll)}</td></tr><tr><td>Bei uns eingegangen</td><td class="n">${eur(r.ist)}</td></tr><tr class="s"><td>Offen</td><td class="n">${eur(-r.saldo)}</td></tr></tbody></table>
  <p>Bitte überweisen Sie den offenen Betrag innerhalb von 14 Tagen auf das Konto der Gemeinschaft. Falls sich Ihre Zahlung mit diesem Schreiben überschnitten hat, betrachten Sie es bitte als gegenstandslos.</p><p>${fmtD(today())}</p></div>`]);}
function wegHgTab(y){const B=wegBank();const A=wegHgAccount(y);const open=B.tx.filter(x=>!x.unit);const ys=[0,-1,1].map(i=>String(new Date().getFullYear()+i));
  return `<div class="seg tabs">${ys.map(x=>`<button type="button" data-wy="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div>
  <section class="box"><h3>Kontoauszug der Gemeinschaft</h3><p class="small muted" style="margin:0">CSV oder CAMT-Datei aus dem Online-Banking. Hauswerk ordnet Zahlungen über IBAN, Namen oder den Hausgeld-Betrag zu.</p>
    <div class="row"><label class="btn primary" style="cursor:pointer">Kontoauszug wählen<input type="file" id="wbfile" accept=".csv,.txt,.xml,text/csv,application/xml" hidden></label><span class="small muted">${B.tx.length} Zahlungen, ${open.length} offen</span></div></section>
  ${open.length?`<section class="box"><h3>Nicht zugeordnet</h3><div class="list">${open.slice(0,30).map(x=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${eur(x.amt)} · ${esc(x.name||"ohne Namen")}</div><div class="d">${fmtD(x.d)} · ${esc(x.text||"")}</div></div><select data-wbset="${x.id}"><option value="">Wohnung wählen</option>${wegUnits().map(u=>`<option value="${u.id}">${esc(u.hnr)} · ${esc(short(u))} · ${esc(wegOwnerName(u))}</option>`).join("")}</select></div>`).join("")}</div></section>`:""}
  <section class="box"><h3>Hausgeld ${esc(y)}: Soll und Ist</h3>${wegState().plans[y]?.costs?.length?"":'<div class="callout warnc">Für dieses Jahr gibt es noch keinen Wirtschaftsplan, daher ist kein Soll bekannt.</div>'}
    <div class="tbl"><table><thead><tr><th>Wohnung</th><th class="num">Monatlich</th><th class="num">Soll bis heute</th><th class="num">Eingegangen</th><th class="num">Stand</th><th></th></tr></thead><tbody>${A.map(r=>`<tr><td><b>${esc(r.u.hnr)} · ${esc(short(r.u))}</b><br><span class="small muted">${esc(wegOwnerName(r.u))}</span></td><td class="num">${eur(r.per)}</td><td class="num">${eur(r.soll)}</td><td class="num">${eur(r.ist)}</td><td class="num"><span class="pill ${r.saldo<0?"p-bad":"p-ok"}">${r.saldo<0?"offen "+eur(-r.saldo):r.saldo>0?"Plus "+eur(r.saldo):"bezahlt"}</span></td><td>${r.saldo<0?`<button type="button" class="mini" data-wrem="${r.u.id}">Erinnerung</button>`:""}</td></tr>`).join("")}</tbody></table></div>
    <div class="row"><button type="button" id="wbtoacct">Eingänge in die Jahresabrechnung ${esc(y)} übernehmen</button><span class="small muted">Rückstände gesamt: <b>${eur(A.filter(r=>r.saldo<0).reduce((s,r)=>s-r.saldo,0))}</b></span></div></section>`;}
/* Eigentümer-Einladungen: ein Code je Eigentümer, auch wenn ihm mehrere Wohnungen gehören */
function wegOwnerGroups(){const W=wegState();const g={};wegUnits().forEach(u=>{const n=(W.owners[u.id]?.name||"").trim();if(!n)return;(g[n.toLowerCase()]=g[n.toLowerCase()]||{name:n,units:[]}).units.push(u);});return Object.values(g);}
function wegOwnerLetters(groups){const url=appUrl();return wegDoc("Zugang für Eigentümer",groups.map(g=>`<div class="pg"><p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>${esc(g.name)}</p>
  <h1>Ihre Eigentümergemeinschaft jetzt in der App</h1><p>Hausgeld, Wirtschaftsplan, Abrechnung, Einladungen, Niederschriften und die Beschluss-Sammlung finden Sie ab sofort in Hauswerk. Schäden am Gemeinschaftseigentum melden Sie dort direkt.</p>
  <p>Ihr persönlicher Code für ${g.units.map(u=>`${esc(street())} ${esc(u.hnr)}, ${esc(short(u))}`).join("; ")}:</p><div style="font:700 26px ui-monospace,monospace;border:2px solid #111;border-radius:10px;padding:12px 16px;display:inline-block">${esc(wegState().owners[g.units[0].id]?.code||"")}</div>
  <ol><li>Öffnen Sie <b>${esc(url)}</b></li><li>Tippen Sie auf „Mit Code anmelden“ und geben Sie den Code ein.</li></ol><p style="font-size:13px;color:#555">Sie sehen nur Ihre eigenen Wohnungen und Unterlagen, keine Daten anderer Eigentümer oder Mieter.</p><p>${fmtD(today())}</p></div>`));}
/* Ansicht für Eigentümer */
const myOwned=()=>S.ownedUnits||[];
const myWegDocs=()=>(S.wegDocs||[]).filter(d=>!d.unit||myOwned().includes(d.unit)).sort((a,b)=>b.d.localeCompare(a.d)||b.y.localeCompare(a.y));
const WEG_AREAS=["Treppenhaus","Dach","Fassade","Keller","Außenanlagen","Heizung","Aufzug","In meiner Wohnung"];
V["e-start"]=()=>{const docs=myWegDocs();const plan=docs.find(d=>d.kind==="plan"),abr=docs.find(d=>d.kind==="abr"),inv=docs.find(d=>d.kind==="inv"&&d.info?.date>=today());const us=S.units.filter(u=>myOwned().includes(u.id));
  return `<div><div class="eyebrow">${esc(S.house.name||"")} · ${esc(street())}</div><h2>Meine Eigentumswohnung${us.length>1?"en":""}</h2></div>
  <div class="kpis"><div class="kpi"><span class="l">Hausgeld</span><span class="v">${plan?eur(plan.info.month):"–"}</span><span class="s">${plan?`pro Monat, Plan ${esc(plan.y)}`:"noch kein Wirtschaftsplan"}</span></div>
    <div class="kpi"><span class="l">Abrechnung</span><span class="v">${abr?eur(Math.abs(abr.info.diff)):"–"}</span><span class="s">${abr?`${abr.info.diff>=0?"Guthaben":"Nachzahlung"} ${esc(abr.y)}`:"noch keine"}</span></div>
    <div class="kpi"><span class="l">Nächste Versammlung</span><span class="v" style="font-size:1.3rem">${inv?fmtD(inv.info.date):"–"}</span><span class="s">${inv?esc(inv.info.place||""):"keine geplant"}</span></div></div>
  <section class="box"><h3>Neue Unterlagen</h3><div class="slist">${docs.slice(0,4).map(d=>`<button type="button" class="srow" data-wdoc="${esc(d.id)}"><span class="dot p-ok"></span><span class="sm"><b>${esc(d.t)}</b><span>${fmtD(d.d)}</span></span><span></span><span class="go">›</span></button>`).join("")||'<p class="muted small" style="margin:0">Noch keine Unterlagen.</p>'}</div></section>
  ${S.notices.filter(n=>!n.unit).length?`<section class="box"><h3>Aushänge</h3>${S.notices.filter(n=>!n.unit).slice(0,3).map(n=>`<div class="item" style="grid-template-columns:minmax(0,1fr)"><div><div class="t">${esc(n.title)}</div><div class="d">${esc(n.body||"")}</div></div></div>`).join("")}</section>`:""}`;};
V["e-docs"]=()=>`<h2>Unterlagen</h2><section class="box"><div class="slist">${myWegDocs().filter(d=>d.kind!=="res").map(d=>`<button type="button" class="srow" data-wdoc="${esc(d.id)}"><span class="dot p-ok"></span><span class="sm"><b>${esc(d.t)}</b><span>${fmtD(d.d)}</span></span><span></span><span class="go">›</span></button>`).join("")||'<p class="muted small" style="margin:0">Noch keine Unterlagen. Sobald die Verwaltung etwas sendet, steht es hier.</p>'}</div></section>`;
V["e-res"]=()=>{const R=myWegDocs().find(d=>d.kind==="res");const rows=R?.info?.rows||[];
  return `<h2>Beschlüsse</h2><section class="box"><p class="small muted" style="margin:0">Die Beschluss-Sammlung Ihrer Gemeinschaft (§ 24 Abs. 7 WEG).</p><div class="list">${rows.slice().reverse().map(r=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">Nr. ${r.no} · ${esc(r.text)}</div><div class="d">${fmtD(r.date)} · ${esc(r.kind)}${(r.notes||[]).map(n=>` · ${fmtD(n.d)}: ${esc(n.t)}`).join("")}</div></div><span class="pill ${r.result==="angenommen"?"p-ok":"p-mute"}">${esc(r.result)}</span></div>`).join("")||'<p class="muted small" style="margin:0">Noch keine Beschlüsse.</p>'}</div>${R?`<div class="row"><button type="button" data-wdoc="${esc(R.id)}">Als PDF</button></div>`:""}</section>`;};
V["e-dmg"]=()=>{const mine=S.damages.filter(d=>d.kind==="weg"&&d.byOwner).sort((a,b)=>b.at-a.at);
  return `<h2>Schaden melden</h2><section class="box"><form class="add" id="f-edmg" style="border:0;padding:0"><label style="flex:1 1 100%">Was ist kaputt?<input name="title" required placeholder="z. B. Haustür schließt nicht"></label>
    <label style="flex:1 1 180px">Wo?<select name="area">${WEG_AREAS.map(a=>`<option>${a}</option>`).join("")}</select></label><label style="flex:1 1 180px">Wie dringend?<select name="urgency"><option value="normal">normal</option><option value="dringend">dringend</option></select></label>
    <label style="flex:1 1 100%">Beschreibung<textarea name="desc" rows="3"></textarea></label><button class="primary" type="submit">An die Verwaltung senden</button></form></section>
  <section class="box"><h3>Meine Meldungen</h3><div class="list">${mine.map(d=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">${esc(d.title)}</div><div class="d">${esc(d.area)} · ${esc(fmtT(d.at))}</div></div><span class="pill ${statusCls(d.status)}">${esc(d.status)}</span></div>`).join("")||'<p class="muted small" style="margin:0">Noch keine Meldungen.</p>'}</div></section>`;};
function wireWeg2(){
  on("[data-wdoc]","click",(e,b)=>{const d=(S.wegDocs||[]).find(x=>x.id===b.dataset.wdoc);if(d)openHtml(d.html);});
  on("#f-edmg","submit",(e,f)=>{e.preventDefault();const d=fd(f);const unit=d.area==="In meiner Wohnung"?myOwned()[0]||null:null;
    change(()=>S.damages.unshift({id:BE.uuid(),kind:"weg",byOwner:true,unit,title:d.title.trim(),desc:d.desc||"",area:d.area==="In meiner Wohnung"?"Wohnung":d.area,urgency:d.urgency,status:"gemeldet",at:Date.now(),craft:"",photo:"",log:[{s:"gemeldet",at:Date.now()}]}));toast("Gesendet. Die Verwaltung kümmert sich.");});
  const y=()=>String(state.wy||new Date().getFullYear());
  on("#wpsend","click",()=>{const P=wegState().plans[y()];const R=wegPlanCalc(P);change(()=>R.forEach(r=>wegPublish("plan",y(),r.u.id,`Wirtschaftsplan ${y()}`,wegPlanLetters(y(),P,[r.u.id]),{month:r.month})));toast(`Einzelwirtschaftspläne an ${R.length} Eigentümer gesendet.`);});
  on("#wasend","click",()=>{const C=wegAcctCalc(y());change(()=>C.rows.forEach(r=>wegPublish("abr",y(),r.u.id,`Jahresabrechnung ${y()}`,wegAcctLetters(y(),[r.u.id]),{diff:Math.round(r.diff*100)/100})));toast(`Abrechnungen an ${C.rows.length} Eigentümer gesendet.`);});
  on("[data-winvsend]","click",(e,b)=>{const M=wegState().meetings.find(m=>m.id===b.dataset.winvsend);change(()=>{wegUnits().forEach(u=>wegPublish("inv",M.id,u.id,`Einladung Eigentümerversammlung ${fmtD(M.date)}`,wegInvite(M,[u.id]),{date:M.date,place:M.place}));if(!M.invited)M.invited=today();});toast("Einladungen an alle Eigentümer gesendet.");});
  on("#wbfile","change",async(e,i)=>{const f=i.files[0];if(!f)return;try{let r;change(()=>{});const text=await readTextFile(f);change(()=>{r=wegImportBank(text);});toast(`${r.n} Zahlungen eingelesen, ${r.auto} automatisch zugeordnet.`);}catch(err){toast("Der Kontoauszug ließ sich nicht lesen: "+err.message);}});
  on("[data-wbset]","change",(e,s)=>{const B=wegBank();const x=B.tx.find(t=>t.id===s.dataset.wbset);if(!x||!s.value)return;change(()=>{x.unit=s.value;if(x.iban)B.rules[x.iban]=s.value;B.tx.forEach(t=>{if(!t.unit&&t.iban&&t.iban===x.iban)t.unit=s.value;});});toast("Zugeordnet. Weitere Zahlungen von diesem Konto ordnet Hauswerk künftig selbst zu.");});
  on("[data-wrem]","click",(e,b)=>{const r=wegHgAccount(y()).find(x=>x.u.id===b.dataset.wrem);openHtml(wegReminder(y(),r));change(()=>wegPublish("rem",y()+"-"+today(),r.u.id,`Zahlungserinnerung Hausgeld ${y()}`,wegReminder(y(),r),{}));});
  on("#wbtoacct","click",()=>{const A=wegHgAccount(y());change(()=>{const W=wegState();W.accts[y()]=W.accts[y()]||{costs:[],paid:{}};W.accts[y()].paid=W.accts[y()].paid||{};A.forEach(r=>{W.accts[y()].paid[r.u.id]=Math.round(r.ist*100)/100;});});toast("Eingänge in die Jahresabrechnung übernommen.");});
  on("#wowninv","click",async()=>{const W=wegState();const groups=wegOwnerGroups().filter(g=>!W.owners[g.units[0].id]?.code);const all=wegOwnerGroups();if(!all.length){toast("Bitte zuerst Eigentümer eintragen.");return;}
    try{for(const g of groups){const code=isLive()?await BE.createInvite("eigentuemer",g.name,g.units.map(u=>u.id)):"HE-"+Math.random().toString(36).slice(2,7).toUpperCase();g.units.forEach(u=>{W.owners[u.id]={...(W.owners[u.id]||{}),code,invited:today()};});}
      change(()=>{});openHtml(wegOwnerLetters(all));toast(groups.length?`${groups.length} neue Zugänge erstellt.`:"Alle Eigentümer haben schon einen Code.");}catch(err){toast("Das hat nicht geklappt: "+err.message);}});
  on("[data-aseig]","click",(e,b)=>{S.role="eigner";S.ownedUnits=[b.dataset.aseig];location.hash="e-start";render();toast("Ansicht gewechselt: Eigentümer");});
}

/* ---------- Kalender (ICS), Eigenheim Plus, Steuer § 35a ---------- */
const deNum=v=>Number(String(v??"").replace(/\./g,"").replace(",","."))||0;
const TAX35={hw:{label:"Handwerkerleistung",rate:.2,max:1200},dl:{label:"Haushaltsnahe Dienstleistung",rate:.2,max:4000}};
const isPlus=()=>!!(S.demo||S.plus);
function icsEsc(s){return String(s||"").replace(/\\/g,"\\\\").replace(/[;,]/g,m=>"\\"+m).replace(/\r?\n/g,"\\n");}
function icsFold(l){const enc=new TextEncoder();const out=[];let cur="",n=0;for(const ch of l){const b=enc.encode(ch).length;if(n+b>74){out.push(cur);cur=" ";n=1;}cur+=ch;n+=b;}out.push(cur);return out.join("\r\n");}
function icsFile(evs){const st=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Hauswerk//DE","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
  evs.forEach(e=>{const d=e.date.replace(/-/g,"");const h=[...(e.title+e.date)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7).toString(36);
    L.push("BEGIN:VEVENT","UID:hw-"+d+"-"+h+"@hauswerk","DTSTAMP:"+st,"DTSTART;VALUE=DATE:"+d,"DTEND;VALUE=DATE:"+addDays(e.date,1).replace(/-/g,""),"SUMMARY:"+icsEsc(e.title),...(e.desc?["DESCRIPTION:"+icsEsc(e.desc)]:[]),"TRANSP:TRANSPARENT","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+icsEsc(e.title),"TRIGGER:"+(e.alarm||"-PT6H"),"END:VALARM","END:VEVENT");});
  L.push("END:VCALENDAR");return L.map(icsFold).join("\r\n")+"\r\n";}
function icsEvents(k,id){
  if(k==="waste"||k==="waste-home"){const W=k==="waste"?S.waste:S.home.waste;return wasteDates(56,W).map(d=>({date:d.date,title:d.type+" (Abfuhr)",desc:"Tonne am Vorabend rausstellen.",alarm:"-PT6H"}));}
  if(k==="tasks"){const h=S.home;const ev=h.tasks.map(t=>{const s=tState(t);return {date:s.d<0?today():s.next,title:t.title,desc:"Wartung, alle "+t.months+" Monate. In Hauswerk als erledigt abhaken.",alarm:"PT9H"};});
    h.contracts.forEach(c=>{const n=noticeBy(c);if(n&&daysUntil(n)>=0)ev.push({date:n,title:"Kündigen bis heute: "+c.kind,desc:c.provider+(c.no?", Nr. "+c.no:""),alarm:"-P14D"});});return ev;}
  if(k==="notice"){const n=S.notices.find(x=>x.id===id);return n&&n.date?[{date:n.date,title:n.title,desc:n.body,alarm:"-PT6H"}]:[];}
  return [];}
function icsDownload(k,id){const ev=icsEvents(k,id);if(!ev.length){toast("Keine Termine gefunden.");return;}
  download(k.startsWith("waste")?"muellabfuhr.ics":k==="tasks"?"hauswerk-wartung.ics":"aushang.ics",icsFile(ev),"text/calendar");
  toast(ev.length===1?"Termin geladen. Öffne die Datei, um ihn in deinen Kalender zu übernehmen.":ev.length+" Termine geladen. Öffne die Datei, um sie in deinen Kalender zu übernehmen.");}

function taxCalc(list){const r={};for(const k in TAX35){const base=list.filter(i=>i.kind===k&&i.transfer).reduce((s,i)=>s+(i.labour||0),0);r[k]={base,ded:Math.min(base*TAX35[k].rate,TAX35[k].max)};}r.total=r.hw.ded+r.dl.ded;return r;}
function taxSection(){const h=H_();
  if(!isPlus())return `<section class="box"><div class="row spread"><h3>Handwerkerrechnungen für die Steuer</h3><span class="pill p-mute">Eigenheim Plus</span></div><p class="small muted" style="margin:0">Sammelt deine Rechnungen von Handwerkern und Diensten und rechnet aus, wie viel du nach § 35a EStG direkt von der Steuer abziehst (20 % der Arbeitskosten). <a href="#o-set">Eigenheim Plus ansehen</a></p></section>`;
  const inv=h.invoices||[];const cy=String(new Date().getFullYear());const y=state.taxY||cy;
  const years=[...new Set([cy,String(Number(cy)-1),...inv.map(i=>i.date.slice(0,4))])].sort().reverse().slice(0,4);
  const list=inv.filter(i=>i.date.startsWith(y)).sort((a,b)=>a.date.localeCompare(b.date));const T=taxCalc(list);const cash=list.filter(i=>!i.transfer);
  return `<section class="box"><div class="row spread"><h3>Handwerkerrechnungen für die Steuer</h3><div class="seg">${years.map(x=>`<button type="button" data-taxy="${x}" aria-pressed="${x===y}">${x}</button>`).join("")}</div></div>
  <div class="row spread"><div><div class="small muted">Steuerersparnis ${esc(y)}</div><div style="font-size:1.8rem;font-weight:700">${eur(T.total)}</div></div><div class="small muted" style="text-align:right">Handwerker ${eur(T.hw.base)} Arbeitskosten<br>Dienste ${eur(T.dl.base)} Arbeitskosten<br>davon je 20 %</div></div>
  <div class="list">${list.map(i=>`<div class="item"><span class="dot ${i.transfer?"p-ok":"p-bad"}"></span><div><div class="t">${esc(i.what)} <span class="small muted">· ${esc(i.company)}</span></div><div class="d">${fmtD(i.date)} · ${esc(TAX35[i.kind]?.label||"")} · Arbeitskosten ${eur(i.labour)} von ${eur(i.total)}</div></div><div class="row">${i.transfer?"":'<span class="pill p-bad">bar bezahlt, zählt nicht</span>'}<button type="button" class="ghost mini" data-invdel="${i.id}">Löschen</button></div></div>`).join("")||'<p class="muted small">Für dieses Jahr noch keine Rechnungen.</p>'}</div>
  ${cash.length?`<p class="small" style="margin:0"><b>Achtung:</b> ${cash.length===1?"Eine Rechnung wurde":cash.length+" Rechnungen wurden"} bar bezahlt. Das Finanzamt erkennt nur Überweisungen an.</p>`:""}
  <details><summary>Rechnung hinzufügen</summary><form class="add" id="f-inv" style="border:0;padding:8px 0 0"><label style="flex:0 1 160px">Datum<input name="date" type="date" required value="${today()}"></label><label style="flex:2 1 200px">Betrieb<input name="company" required placeholder="z. B. Malerbetrieb Schulz"></label><label style="flex:2 1 200px">Was wurde gemacht?<input name="what" required placeholder="z. B. Fenster gestrichen"></label><label style="flex:1 1 220px">Art<select name="kind"><option value="hw">Handwerker (Reparatur, Wartung, Modernisierung)</option><option value="dl">Dienst (Garten, Reinigung, Winterdienst)</option></select></label><label style="flex:0 1 140px">Arbeitskosten €<input name="labour" inputmode="decimal" required placeholder="steht auf der Rechnung"></label><label style="flex:0 1 130px">Gesamt €<input name="total" inputmode="decimal"></label><label class="chk" style="flex:1 1 100%"><input type="checkbox" name="transfer" checked> per Überweisung bezahlt</label><button class="primary" type="submit">Speichern</button></form></details>
  <div class="row"><button type="button" data-taxpdf="${esc(y)}">Übersicht für die Steuererklärung</button></div>
  <p class="small muted" style="margin:0">Es zählen nur Arbeits-, Fahrt- und Maschinenkosten, kein Material. Nicht begünstigt sind Neubau, Gutachten und Messungen sowie Arbeiten, für die du schon eine Förderung bekommst. In der Steuererklärung gehört das in die Anlage Haushaltsnahe Aufwendungen.</p></section>`;}
const AKTE_CSS=`<style>body{font:13px/1.45 -apple-system,Segoe UI,sans-serif;max-width:800px;margin:24px auto;padding:0 18px;color:#111}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 6px;border-bottom:2px solid #1F4D3A;padding-bottom:3px}table{width:100%;border-collapse:collapse}td,th{padding:4px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}td.n,th.n{text-align:right}.m{color:#555;font-size:12px}@media print{h2{break-after:avoid}tr{break-inside:avoid}}</style>`;
function taxHtml(y){const h=H_();const list=(h.invoices||[]).filter(i=>i.date.startsWith(y)).sort((a,b)=>a.date.localeCompare(b.date));const T=taxCalc(list);
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Handwerkerrechnungen ${esc(y)}</title>${AKTE_CSS}</head><body><h1>Handwerker und Dienste ${esc(y)}</h1><p class="m">${esc(h.name)}, ${esc(h.city||"")}. Steuerermäßigung nach § 35a EStG.</p>
  <table><thead><tr><th>Datum</th><th>Betrieb</th><th>Leistung</th><th>Art</th><th class="n">Arbeitskosten</th><th class="n">Gesamt</th><th>Zahlung</th></tr></thead><tbody>${list.map(i=>`<tr><td>${fmtD(i.date)}</td><td>${esc(i.company)}</td><td>${esc(i.what)}</td><td>${esc(TAX35[i.kind]?.label||"")}</td><td class="n">${eur(i.labour)}</td><td class="n">${eur(i.total)}</td><td>${i.transfer?"Überweisung":"bar (zählt nicht)"}</td></tr>`).join("")}</tbody></table>
  <h2>Für die Anlage Haushaltsnahe Aufwendungen</h2><table><tbody><tr><td>Haushaltsnahe Dienstleistungen, Arbeitskosten</td><td class="n">${eur(T.dl.base)}</td></tr><tr><td>Handwerkerleistungen, Arbeitskosten</td><td class="n">${eur(T.hw.base)}</td></tr><tr><td><b>Voraussichtliche Steuerermäßigung</b></td><td class="n"><b>${eur(T.total)}</b></td></tr></tbody></table>
  <p class="m">Nur per Überweisung bezahlte Rechnungen sind eingerechnet. Rechnungen und Kontoauszüge aufbewahren, das Finanzamt kann sie anfordern. Keine Steuerberatung.</p><p class="m">Erstellt mit Hauswerk am ${fmtD(today())}.</p></body></html>`;}
function hausakteHtml(){const h=H_();const areas=[...new Set(h.circuits.map(c=>c.area))];const yrs=[...new Set((h.invoices||[]).map(i=>i.date.slice(0,4)))].sort().reverse();
  const last=m=>{const r=(m.readings||[]).slice(-1)[0];return r?`${num(r.v,1)} ${esc(m.unit||"")} am ${fmtD(r.d)}`:"–";};
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Hausakte ${esc(h.name)}</title>${AKTE_CSS}</head><body>
  <h1>Hausakte: ${esc(h.name)}</h1><p class="m">${esc(h.city||"")} · Baujahr ${esc(String(h.built||"–"))} · ${esc(String(h.size||"–"))} m² Wohnfläche · Stand ${fmtD(today())}</p>
  <h2>Wichtige Stellen im Haus</h2><table><tbody>${h.plans.flatMap(p=>(p.marks||[]).map(m=>`<tr><td>${esc(m)}</td><td class="m">${esc(p.title)}</td></tr>`)).join("")||'<tr><td class="m">Keine Markierungen in den Plänen.</td></tr>'}</tbody></table>
  <h2>Stromkreise</h2>${areas.map(a=>`<p style="margin:8px 0 2px"><b>${esc(a)}</b></p><table><tbody>${h.circuits.filter(c=>c.area===a).map(c=>`<tr><td style="width:60px">${esc(c.no)}</td><td style="width:120px">${esc(c.rating)}</td><td>${c.fi?"FI-Schalter ":""}${esc(c.label)}</td><td class="m">${esc(c.parent||"")}</td></tr>`).join("")}</tbody></table>`).join("")}
  <h2>Wartung</h2><table><thead><tr><th>Aufgabe</th><th>Intervall</th><th>Zuletzt</th><th>Nächste</th></tr></thead><tbody>${h.tasks.map(t=>{const s=tState(t);return `<tr><td>${esc(t.title)}</td><td>alle ${t.months} Monate</td><td>${t.last?fmtD(t.last):"–"}</td><td>${fmtD(s.next)}</td></tr>`}).join("")}</tbody></table>
  <h2>Zähler</h2><table><tbody>${h.meters.map(m=>`<tr><td>${esc(m.type)}</td><td>${esc(m.no||"")}</td><td>${last(m)}</td></tr>`).join("")||'<tr><td class="m">Keine Zähler.</td></tr>'}</tbody></table>
  <h2>Verträge und Versicherungen</h2><table><thead><tr><th>Vertrag</th><th>Anbieter</th><th>Nummer</th><th class="n">Beitrag</th><th>Kündigen bis</th></tr></thead><tbody>${h.contracts.map(c=>`<tr><td>${esc(c.kind)}</td><td>${esc(c.provider)}</td><td>${esc(c.no||"")}</td><td class="n">${eur(c.premium)} ${esc(c.pay)}</td><td>${noticeBy(c)?fmtD(noticeBy(c)):"–"}</td></tr>`).join("")}</tbody></table>
  <h2>Handwerker</h2><table><tbody>${S.crafts.map(c=>`<tr><td>${esc(c.trade)}</td><td>${esc(c.company)}</td><td>${esc(c.phone||"")}${c.emergency?" · Notdienst "+esc(c.emergency):""}</td></tr>`).join("")||'<tr><td class="m">Keine Handwerker.</td></tr>'}</tbody></table>
  ${yrs.length?`<h2>Arbeiten am Haus (Rechnungen)</h2><table><tbody>${(h.invoices||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(i=>`<tr><td>${fmtD(i.date)}</td><td>${esc(i.what)}</td><td>${esc(i.company)}</td><td class="n">${eur(i.total||i.labour)}</td></tr>`).join("")}</tbody></table>`:""}
  <p class="m" style="margin-top:20px">Erstellt mit Hauswerk am ${fmtD(today())}.</p></body></html>`;}
const NK35={"Hauswart":"dl","Gebäudereinigung":"dl","Gartenpflege":"dl","Wartung Rauchmelder":"hw","Schornsteinfeger":"hw"};
function nk35a(r){const rows=r.items.filter(i=>NK35[i.kind]&&i.share>0);if(!rows.length)return "";
  return `<h2 style="font-size:16px;margin-top:20px">Bescheinigung für die Steuer (§ 35a EStG)</h2><p style="font-size:13px">Diese Kosten können Sie in Ihrer Steuererklärung in der Anlage Haushaltsnahe Aufwendungen angeben. Abziehbar sind 20 % des Arbeitsanteils.</p>
  <table><thead><tr><th>Kostenart</th><th>Art</th><th class="n">Ihr Anteil</th></tr></thead><tbody>${rows.map(i=>`<tr><td>${esc(i.kind)}</td><td>${esc(TAX35[NK35[i.kind]].label)}</td><td class="n">${eur(i.share)}</td></tr>`).join("")}</tbody></table>
  <p style="font-size:12px;color:#555">Angegeben ist Ihr Anteil an den Gesamtkosten. Steuerlich zählen nur Arbeits-, Fahrt- und Maschinenkosten, kein Material und keine Mess- oder Prüfgebühren (zum Beispiel die Messung durch den Schornsteinfeger). Den Arbeitsanteil können Sie in den Rechnungen einsehen.</p>`;}
function wirePlus(){
  on("[data-ics]","click",(e,b)=>icsDownload(b.dataset.ics));
  on("[data-icsn]","click",(e,b)=>icsDownload("notice",b.dataset.icsn));
  on("[data-akte]","click",()=>{if(!isPlus()){toast("Die Hausakte als PDF gehört zu Eigenheim Plus.");location.hash="#o-set";return;}openHtml(hausakteHtml());});
  on("[data-taxy]","click",(e,b)=>{state.taxY=b.dataset.taxy;render();});
  on("[data-taxpdf]","click",(e,b)=>openHtml(taxHtml(b.dataset.taxpdf)));
  on("[data-invdel]","click",(e,b)=>change(()=>{const h=S.home;h.invoices=(h.invoices||[]).filter(i=>i.id!==b.dataset.invdel);}));
  on("#f-inv","submit",(e,f)=>{e.preventDefault();const d=fd(f);const labour=deNum(d.labour),total=deNum(d.total)||labour;if(labour>total){toast("Die Arbeitskosten können nicht höher sein als die Rechnung.");return;}
    change(()=>{const h=S.home;(h.invoices=h.invoices||[]).push({id:BE.uuid(),date:d.date,company:d.company.trim(),what:d.what.trim(),kind:d.kind,labour,total,transfer:!!d.transfer});});state.taxY=d.date.slice(0,4);toast("Rechnung gespeichert.");});
}

/* ---------- Mieterhöhung (§§ 557b, 558 BGB) und Mahnungen ---------- */
const BASISZINS={from:"2026-07-01",rate:1.52}; // Bundesbank, gilt bis 31.12.2026; zum 1.1. und 1.7. prüfen
const INDEX_REFORM_NOTE="Geplant, aber noch nicht beschlossen (Stand Dezember 2026): In Gebieten mit angespanntem Wohnungsmarkt soll eine Indexsteigerung über 3 % im Jahr nur zur Hälfte zählen.";
const monthPlus=(d,n)=>{const x=D(d.slice(0,7)+"-01");x.setMonth(x.getMonth()+n);return iso(x);};
const monthEnd=(d,n)=>addDays(monthPlus(d,n+1),-1);
const addMonthsD=(d,n)=>{const x=D(d);const day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,last));return iso(x);};
const r2=v=>Math.round(v*100)/100;
function rentAt(L,date){const ch=(L?.history||[]).filter(h=>h.from>date).sort((a,b)=>a.from.localeCompare(b.from));return ch.length?Number(ch[0].old)||0:Number(L?.cold)||0;}
function lastChange(L){const h=(L?.history||[]).map(x=>x.from).sort();return h.length?h[h.length-1]:(L?.start||"");}
function applyRaises(){let ch=false;S.units.forEach(u=>{const L=u.lease,R=L&&L.raise;if(R&&R.status==="zugestimmt"&&R.from<=today()){(L.history=L.history||[]).push({from:R.from,old:Number(L.cold)||0,cold:R.cold,kind:R.kind});L.cold=R.cold;if(R.kind==="idx")L.idx={base:R.vpiNew,month:R.vpiMonth};L.raise=null;ch=true;}});return ch;}
function raiseCalc(u,o){const L=u.lease;const send=o.send||today();const size=Number(u.size)||0;const cur=Number(L.cold)||0;const lc=lastChange(L);const why=[];
  if(o.kind==="idx"){const from=monthPlus(send,2);const earliest=addMonthsD(lc,12);const pct=o.vpiOld>0&&o.vpiNew>0?o.vpiNew/o.vpiOld-1:0;const cold=r2(cur*(1+pct));
    if(from<earliest)why.push(`Die Miete muss bei Wirksamwerden mindestens ein Jahr unverändert sein (seit ${fmtD(lc)}). Frühestens wirksam ab ${fmtD(earliest)}.`);
    if(pct<=0)why.push("Der Index ist nicht gestiegen.");
    return {kind:"idx",send,from,cold,cur,diff:r2(cold-cur),pct,lc,ok:!why.length,why,vpiOld:o.vpiOld,vpiNew:o.vpiNew,vpiOldM:o.vpiOldM||"",vpiMonth:o.vpiMonth||"",deadline:""};}
  const earliestSend=addMonthsD(lc,12);let from=monthPlus(send,3);const min15=addMonthsD(lc,15);if(min15>from)from=min15;
  const base3=rentAt(L,addMonthsD(from,-36));const capPct=o.tight?15:20;const cap=r2(base3*(1+capPct/100));const vglTotal=r2((Number(o.vgl)||0)*size);
  const cold=r2(Math.min(cap,vglTotal||0));
  if(/index|staffel/i.test(L.type||""))why.push(`Bei ${L.type} ist eine Erhöhung auf die Vergleichsmiete ausgeschlossen.`);
  if(send<earliestSend)why.push(`Das Erhöhungsverlangen darf frühestens ein Jahr nach der letzten Änderung (${fmtD(lc)}) zugehen, also ab ${fmtD(earliestSend)}.`);
  if(!size)why.push("Die Wohnfläche fehlt. Trag sie unter Bearbeiten ein.");
  if(!(o.vgl>0))why.push("Trag die ortsübliche Vergleichsmiete pro m² ein.");
  else if(cold<=cur+0.5)why.push(vglTotal<=cur?"Die Miete liegt schon auf oder über der Vergleichsmiete.":"Die Kappungsgrenze ist ausgeschöpft.");
  return {kind:"ms",send,from,cold,cur,diff:r2(cold-cur),pct:cur?cold/cur-1:0,lc,base3,cap,capPct,vglTotal,vgl:Number(o.vgl)||0,size,basis:o.basis||"Mietspiegel",src:o.src||"",deadline:monthEnd(send,2),limitBy:cap<vglTotal?"cap":"vgl",ok:!why.length,why};}
const LETTER_CSS=`<style>body{font:14px/1.55 -apple-system,Segoe UI,sans-serif;max-width:760px;margin:30px auto;padding:0 20px;color:#111}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:5px 8px;border-bottom:1px solid #ddd}td.n{text-align:right}h1{font-size:19px;margin:22px 0 10px}.m{font-size:12px;color:#555}.sig{margin-top:44px}</style>`;
function letterHead(u,t,title){return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${esc(title)}</title>${LETTER_CSS}</head><body><p>${esc(S.house.name||"")}<br>${esc(street())}, ${esc(S.house.city||"")}</p><p>${esc(t.name)}<br>${esc(street())} ${esc(u.hnr||"")}, ${esc(short(u))}</p><p style="text-align:right">${fmtD(today())}</p>`;}
function raiseLetter(u,c){const t=tenantOf(u)||{name:""};const tail=`<p class="sig">Mit freundlichen Grüßen<br><br>______________________<br>${esc(S.house.name||"")}</p><p class="m">Erstellt mit Hauswerk.</p></body></html>`;
  if(c.kind==="idx")return letterHead(u,t,"Anpassung der Indexmiete")+`<h1>Anpassung der Miete nach der Indexvereinbarung (§ 557b BGB)</h1><p>Sehr geehrte Damen und Herren, sehr geehrte/r ${esc(t.name)},</p>
  <p>nach der Indexvereinbarung in Ihrem Mietvertrag richtet sich die Miete nach dem Verbraucherpreisindex für Deutschland (VPI, 2020 = 100), den das Statistische Bundesamt veröffentlicht.</p>
  <table><tr><td>Index bei der letzten Festlegung der Miete${c.vpiOldM?" ("+esc(c.vpiOldM)+")":""}</td><td class="n">${num(c.vpiOld,1)}</td></tr><tr><td>Aktueller Index${c.vpiMonth?" ("+esc(c.vpiMonth)+")":""}</td><td class="n">${num(c.vpiNew,1)}</td></tr><tr><td>Veränderung</td><td class="n">${num(c.pct*100,2)} %</td></tr>
  <tr><td>Bisherige Nettokaltmiete</td><td class="n">${eur(c.cur)}</td></tr><tr><td>Erhöhung</td><td class="n">${eur(c.diff)}</td></tr><tr><td><b>Neue Nettokaltmiete ab ${fmtD(c.from)}</b></td><td class="n"><b>${eur(c.cold)}</b></td></tr></table>
  <p>Die neue Miete ist ab dem ${fmtD(c.from)} zu zahlen (Beginn des übernächsten Monats nach Zugang dieser Erklärung). Die Vorauszahlung auf die Betriebskosten bleibt unverändert. Bitte passen Sie Ihren Dauerauftrag an.</p>`+tail;
  return letterHead(u,t,"Mieterhöhungsverlangen")+`<h1>Mieterhöhungsverlangen bis zur ortsüblichen Vergleichsmiete (§ 558 BGB)</h1><p>Sehr geehrte Damen und Herren, sehr geehrte/r ${esc(t.name)},</p>
  <p>wir bitten Sie, einer Erhöhung der Nettokaltmiete für die Wohnung ${esc(short(u))} (${num(c.size,1)} m²) zuzustimmen.</p>
  <table><tr><td>Bisherige Nettokaltmiete</td><td class="n">${eur(c.cur)} (${num(c.cur/c.size,2)} €/m²)</td></tr><tr><td>Ortsübliche Vergleichsmiete</td><td class="n">${num(c.vgl,2)} €/m² = ${eur(c.vglTotal)}</td></tr>
  <tr><td>Kappungsgrenze: Miete vor drei Jahren ${eur(c.base3)} + ${c.capPct} %</td><td class="n">${eur(c.cap)}</td></tr><tr><td><b>Neue Nettokaltmiete ab ${fmtD(c.from)}</b></td><td class="n"><b>${eur(c.cold)}</b></td></tr><tr><td>Erhöhung</td><td class="n">${eur(c.diff)} im Monat</td></tr></table>
  <p><b>Begründung:</b> ${esc(c.basis)}${c.src?": "+esc(c.src):""}. ${c.limitBy==="cap"?`Die Erhöhung ist auf die Kappungsgrenze von ${c.capPct} % in drei Jahren begrenzt.`:"Die neue Miete übersteigt die ortsübliche Vergleichsmiete nicht."}</p>
  <p>Bitte stimmen Sie der Erhöhung bis zum <b>${fmtD(c.deadline)}</b> zu (Ablauf des zweiten Kalendermonats nach Zugang). Die neue Miete ist dann ab dem ${fmtD(c.from)} zu zahlen. Die Betriebskostenvorauszahlung bleibt unverändert.</p>
  <p class="m">Sie können bis zum Ablauf der Zustimmungsfrist zum Ende des übernächsten Monats kündigen (§ 561 BGB). Wird nicht zugestimmt, kann der Vermieter innerhalb von drei weiteren Monaten auf Zustimmung klagen (§ 558b BGB).</p>
  <p>Zustimmung<br><br>Ich/wir stimme(n) der Erhöhung der Nettokaltmiete auf ${eur(c.cold)} ab ${fmtD(c.from)} zu.<br><br>______________________ Datum, Unterschrift</p>`+tail;}
function raiseForm(u){const L=u.lease;const F=finState();const idx=/index/i.test(L.type||"");const o=state.rr&&state.rr.u===u.id?state.rr.o:{};
  return idx?`<form class="add" id="f-raise" data-unit="${u.id}" style="border:0;padding:8px 0 0"><input type="hidden" name="kind" value="idx">
    <label style="flex:1 1 150px">Index bei letzter Festlegung<input name="vpiOld" inputmode="decimal" required value="${esc(o.vpiOld??L.idx?.base??"")}" placeholder="z. B. 119,3"></label><label style="flex:1 1 130px">Monat dazu<input name="vpiOldM" value="${esc(o.vpiOldM??L.idx?.month??"")}" placeholder="z. B. Okt. 2025"></label>
    <label style="flex:1 1 150px">Aktueller Index<input name="vpiNew" inputmode="decimal" required value="${esc(o.vpiNew??"")}" placeholder="vom Statistischen Bundesamt"></label><label style="flex:1 1 130px">Monat dazu<input name="vpiMonth" value="${esc(o.vpiMonth??"")}" placeholder="z. B. Okt. 2026"></label>
    <label style="flex:0 1 160px">Brief geht zu am<input type="date" name="send" value="${esc(o.send||today())}"></label><button class="primary" type="submit">Prüfen</button></form>
    <p class="small muted" style="margin:0">Den Verbraucherpreisindex (2020 = 100) findest du bei <a href="https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/_inhalt.html" target="_blank" rel="noopener">destatis.de</a>. ${INDEX_REFORM_NOTE}</p>`
  :`<form class="add" id="f-raise" data-unit="${u.id}" style="border:0;padding:8px 0 0"><input type="hidden" name="kind" value="ms">
    <label style="flex:1 1 170px">Vergleichsmiete €/m²<input name="vgl" inputmode="decimal" required value="${esc(o.vgl??F.cfg.vgl??"")}" placeholder="aus dem Mietspiegel"></label>
    <label style="flex:1 1 190px">Begründung<select name="basis">${["Mietspiegel","Qualifizierter Mietspiegel","Mietdatenbank","Sachverständigengutachten","Drei Vergleichswohnungen"].map(b=>`<option ${o.basis===b?"selected":""}>${b}</option>`).join("")}</select></label>
    <label style="flex:2 1 240px">Quelle<input name="src" value="${esc(o.src??F.cfg.vglSrc??"")}" placeholder="z. B. Mietspiegel Gotha 2025, Feld C3"></label>
    <label style="flex:0 1 160px">Brief geht zu am<input type="date" name="send" value="${esc(o.send||today())}"></label>
    <label class="chk" style="flex:1 1 100%"><input type="checkbox" name="tight" ${(o.tight??F.cfg.tight)?"checked":""}> Gemeinde mit gesenkter Kappungsgrenze (15 % statt 20 %)</label><button class="primary" type="submit">Prüfen</button></form>`;}
function raiseResult(u){const r=state.rr;if(!r||r.u!==u.id)return "";const c=raiseCalc(u,r.o);
  return `<div class="callout ${c.ok?"":"warnc"}">${c.ok?`<b>Möglich: ${eur(c.cold)} statt ${eur(c.cur)}</b> (+${eur(c.diff)} im Monat, +${num(c.pct*100,1)} %) ab ${fmtD(c.from)}.${c.kind==="ms"?` Grenze: ${c.limitBy==="cap"?`Kappung ${c.capPct} % (${eur(c.cap)})`:`Vergleichsmiete (${eur(c.vglTotal)})`}. Zustimmung bis ${fmtD(c.deadline)}.`:""}`:`<b>So nicht möglich:</b> ${c.why.map(esc).join(" ")}`}</div>
  ${c.ok?`<div class="row"><button type="button" data-raiseview="${u.id}">Brief ansehen</button><button type="button" class="primary" data-raisesend="${u.id}">An Mieter senden</button></div><p class="small muted" style="margin:0">Der Brief landet in der Wohnungsakte des Mieters. Schick ihn zusätzlich per Post oder E-Mail, damit du den Zugang nachweisen kannst.</p>`:""}`;}
function rentRaiseBox(u){const L=u.lease;const R=L.raise;const t=tenantOf(u);
  if(R){const agreed=S.messages.some(m=>m.unit===u.id&&m.from==="tenant"&&m.at>=(R.sentAt||0)&&/^Ich stimme der Mieterhöhung/.test(m.text||""));
    const head=R.kind==="idx"?`Indexanpassung auf ${eur(R.cold)} ab ${fmtD(R.from)}`:`Mieterhöhung auf ${eur(R.cold)} ab ${fmtD(R.from)}`;
    if(R.status==="zugestimmt")return `<div class="callout"><b>${head}</b> ${R.kind==="idx"?"ist erklärt":"ist zugestimmt"}. Hauswerk stellt die Miete am ${fmtD(R.from)} um.</div>`;
    const late=R.deadline&&R.deadline<today();
    return `<section class="box"><h3>${head}</h3><p class="small muted" style="margin:0">Gesendet am ${fmtD(R.sent)}${R.deadline?` · Zustimmung bis ${fmtD(R.deadline)}`:""}</p>
      ${agreed?`<div class="callout"><b>${esc(t?.name||"Der Mieter")} hat in der App zugestimmt.</b></div>`:late?`<div class="callout warnc">Die Frist ist abgelaufen. Ohne Zustimmung kannst du bis ${fmtD(addMonthsD(R.deadline,3))} auf Zustimmung klagen. Lass das vorher beraten.</div>`:""}
      <div class="row"><button type="button" class="primary" data-raiseok="${u.id}">Zustimmung liegt vor</button><button type="button" data-raiseno="${u.id}">Zurückziehen</button></div></section>`;}
  if(/staffel/i.test(L.type||""))return `<p class="small muted" style="margin:0">Staffelmiete: Die Erhöhungen stehen im Vertrag, eine Mieterhöhung ist daneben nicht möglich.</p>`;
  return `<details ${state.rr&&state.rr.u===u.id?"open":""}><summary><b>${/index/i.test(L.type||"")?"Indexmiete anpassen":"Miete erhöhen"}</b> <span class="small muted">· zuletzt geändert ${fmtD(lastChange(L))}</span></summary>${raiseForm(u)}${raiseResult(u)}</details>`;}
function tenantRaiseBox(u){const R=u.lease?.raise;if(!R||R.status!=="offen")return "";const sent=S.messages.some(m=>m.unit===u.id&&m.from==="tenant"&&m.at>=(R.sentAt||0)&&/^Ich stimme der Mieterhöhung/.test(m.text||""));
  return `<section class="box"><h3>${R.kind==="idx"?"Anpassung deiner Miete":"Bitte um Zustimmung: neue Miete"}</h3><p style="margin:0">Neue Kaltmiete <b>${eur(R.cold)}</b> ab ${fmtD(R.from)}${R.deadline?`. Antwort bis ${fmtD(R.deadline)}`:""}. Den Brief mit Begründung findest du unter „Meine Wohnung“.</p>
  ${R.kind==="ms"?(sent?'<span class="pill p-ok">Zustimmung gesendet</span>':`<div class="row"><button type="button" class="primary" data-tagree="${u.id}">Zustimmen</button><a class="btn" href="#t-msg">Frage stellen</a></div><p class="small muted" style="margin:0">Du musst nicht sofort antworten. Lass dich bei Zweifeln vom Mieterverein beraten.</p>`):""}</section>`;}
function rentHints(){const out=[];S.units.forEach(u=>{const L=u.lease,t=tenantOf(u);if(!L||!t||!t.active)return;const lc=lastChange(L);
    if(L.raise&&L.raise.status==="offen")out.push({u,txt:`Antwort auf Mieterhöhung bis ${fmtD(L.raise.deadline||L.raise.from)}`,cls:"p-warn"});
    else if(/index/i.test(L.type||"")&&addMonthsD(lc,12)<=monthPlus(today(),2))out.push({u,txt:"Indexanpassung möglich",cls:"p-ok"});
    else if(!/index|staffel/i.test(L.type||"")&&lc&&addMonthsD(lc,12)<=today())out.push({u,txt:`Miete seit ${fmtD(lc)} gleich: Erhöhung prüfen`,cls:"p-mute"});});
  if(!out.length)return "";
  return `<section class="box"><div class="row spread"><h3>Miete prüfen</h3><span class="small muted">${out.length} Wohnung${out.length>1?"en":""}</span></div><div class="list">${out.slice(0,4).map(x=>`<div class="item clickable" data-rentgo="${x.u.id}" tabindex="0" role="button"><span class="dot ${x.cls}"></span><div><div class="t">${esc(x.u.name)} · ${esc(tenantOf(x.u).name)}</div><div class="d">${esc(x.txt)}</div></div><span class="go">›</span></div>`).join("")}${out.length>4?`<p class="small muted" style="margin:0">und ${out.length-4} weitere</p>`:""}</div></section>`;}

// Mahnungen
// Bundesweite Feiertage. Regionale fehlen; deshalb rechnet arrears() einen Tag Puffer, damit nie zu früh gemahnt wird.
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return `${y}-${String(mo).padStart(2,"0")}-${String(da).padStart(2,"0")}`;}
function holidaysDE(y){const e=easter(y);return new Set([`${y}-01-01`,addDays(e,-2),addDays(e,1),`${y}-05-01`,addDays(e,39),addDays(e,50),`${y}-10-03`,`${y}-12-25`,`${y}-12-26`]);}
function thirdWorkday(ym){const H=holidaysDE(Number(ym.slice(0,4)));let d=ym+"-01",n=0;for(;;){const wd=D(d).getDay();if(wd>0&&wd<6&&!H.has(d)){n++;if(n===3)return d;}d=addDays(d,1);}}
function arrears(t){const cy=new Date().getFullYear();const F=finState();const ys=[String(cy)];if(F.tx.some(x=>x.type==="rent"&&x.d.startsWith(String(cy-1))))ys.unshift(String(cy-1));
  const rows=[];ys.forEach(y=>{const r=rentAccount(y).find(x=>x.t.id===t.id);if(r)r.months.forEach((m,i)=>{const ym=`${y}-${String(i+1).padStart(2,"0")}`;if(m.s>0||m.ist)rows.push({ym,s:m.s,ist:m.ist,due:thirdWorkday(ym)});});});
  let paid=rows.reduce((a,b)=>a+b.ist,0);const open=[];rows.forEach(r=>{const take=Math.min(paid,r.s);paid-=take;const o=r2(r.s-take);if(o>0.5&&addDays(r.due,1)<today())open.push({...r,amt:o});});
  const rate=(BASISZINS.rate+5)/100;open.forEach(o=>{o.days=Math.max(0,Math.round((D(today())-D(addDays(o.due,1)))/864e5));o.zins=r2(o.amt*rate*o.days/365);});
  const u=unitById(t.unit);const per=(Number(u?.lease?.cold)||0)+(Number(u?.lease?.nk)||0);const total=r2(open.reduce((a,b)=>a+b.amt,0));
  let kuend=per>0&&total>=2*per;for(let i=1;i<open.length&&!kuend;i++){if(monthPlus(open[i-1].ym+"-01",1).slice(0,7)===open[i].ym&&open[i-1].amt+open[i].amt>per)kuend=true;}
  return {open,total,zins:r2(open.reduce((a,b)=>a+b.zins,0)),kuend,per};}
const DUN_STAGE=["","Zahlungserinnerung","Mahnung","Letzte Mahnung"];
function dunHist(t,A){const F=finState();const first=A.open[0]?.due||today();return ((F.dun||{})[t.id]||[]).filter(x=>x.d>=first);}
function dunNext(t,A){return Math.min(3,dunHist(t,A).length+1);}
const ymName=ym=>new Date(ym+"-15T12:00:00").toLocaleDateString("de-DE",{month:"long",year:"numeric"});
function dunLetter(t,A,stage,until){const u=unitById(t.unit);const H=dunHist(t,A);const prev=H.length?H[H.length-1]:null;
  return letterHead(u,t,DUN_STAGE[stage])+`<h1>${DUN_STAGE[stage]}</h1><p>Sehr geehrte/r ${esc(t.name)},</p>
  <p>${stage===1?"bei der Durchsicht Ihres Mietkontos ist uns aufgefallen, dass folgende Beträge noch offen sind. Sicher handelt es sich um ein Versehen.":stage===2?`trotz ${prev?`unseres Schreibens vom ${fmtD(prev.d)}`:"Fälligkeit"} sind folgende Mieten noch nicht bei uns eingegangen. Sie befinden sich mit der Zahlung in Verzug.`:`leider sind die folgenden Mieten trotz ${prev?`unserer Mahnung vom ${fmtD(prev.d)}`:"Mahnung"} weiterhin offen. Dies ist unsere letzte Mahnung.`}</p>
  <table>${A.open.map(o=>`<tr><td>Miete ${esc(ymName(o.ym))}, fällig ${fmtD(o.due)}</td><td class="n">${eur(o.amt)}</td></tr>`).join("")}<tr><td><b>Offen insgesamt</b></td><td class="n"><b>${eur(A.total)}</b></td></tr></table>
  <p>Bitte überweisen Sie ${eur(A.total)} bis spätestens <b>${fmtD(until)}</b> auf das bekannte Konto.${stage>1?` Wir behalten uns vor, Verzugszinsen in Höhe von 5 Prozentpunkten über dem Basiszinssatz geltend zu machen (§ 288 BGB); bis heute sind das ${eur(A.zins)}.`:""}</p>
  ${stage===3?`<p>Geht der Betrag nicht fristgerecht ein, werden wir weitere rechtliche Schritte einleiten.${A.kuend?" Wir weisen darauf hin, dass der Rückstand eine fristlose Kündigung des Mietverhältnisses rechtfertigen kann (§ 543 Abs. 2 Satz 1 Nr. 3 BGB).":""}</p>`:""}
  <p>Sollte sich Ihre Zahlung mit diesem Schreiben überschnitten haben, betrachten Sie es bitte als gegenstandslos. Wenn Sie gerade in Schwierigkeiten sind, sprechen Sie uns bitte an, damit wir gemeinsam eine Lösung finden.</p>
  <p class="sig">Mit freundlichen Grüßen<br><br>${esc(S.house.name||"")}</p><p class="m">Erstellt mit Hauswerk.</p></body></html>`;}
function dunBox(t){const A=arrears(t);if(!A.open.length)return `<div class="callout">Bei ${esc(t.name)} ist keine fällige Miete offen.</div>`;
  const H=dunHist(t,A);const st=state.dunStage||dunNext(t,A);const until=state.dunUntil||addDays(today(),st===1?10:7);
  return `<section class="box" id="dunbox"><div class="row spread"><h3>Mahnen: ${esc(t.name)}</h3><button type="button" class="ghost mini" data-dunclose>Schließen</button></div>
  <div class="list">${A.open.map(o=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="t">Miete ${esc(ymName(o.ym))}</div><div class="d">fällig ${fmtD(o.due)} · ${o.days} Tage überfällig · Zinsen ${eur(o.zins)}</div></div><b>${eur(o.amt)}</b></div>`).join("")}</div>
  <p style="margin:0">Offen: <b>${eur(A.total)}</b>, Verzugszinsen bis heute ${eur(A.zins)} (${num(BASISZINS.rate+5,2)} % im Jahr).</p>
  ${A.kuend?`<div class="callout warnc"><b>Der Rückstand reicht für eine fristlose Kündigung</b> (§ 543 Abs. 2 Satz 1 Nr. 3 BGB). Eine Kündigung schreibt Hauswerk bewusst nicht automatisch: Lass sie von Haus & Grund oder einem Anwalt prüfen. Zahlt der Mieter innerhalb von zwei Monaten nach Zustellung einer Räumungsklage alles nach, wird die fristlose Kündigung unwirksam.</div>`:""}
  ${H.length?`<p class="small muted" style="margin:0">Bisher: ${H.map(x=>`${DUN_STAGE[x.stage]} am ${fmtD(x.d)}`).join(", ")}</p>`:""}
  <div class="row"><div class="seg">${[1,2,3].map(s=>`<button type="button" data-dunst="${s}" aria-pressed="${s===st}">${DUN_STAGE[s]}</button>`).join("")}</div><label class="small muted">Zahlen bis <input type="date" id="dununtil" value="${until}" style="width:auto"></label></div>
  <div class="row"><button type="button" data-dunview="${t.id}">Brief ansehen</button><button type="button" class="primary" data-dunsend="${t.id}">${DUN_STAGE[st]} senden</button></div>
  <p class="small muted" style="margin:0">Miete ist am dritten Werktag fällig. Ab dann ist der Mieter auch ohne Mahnung in Verzug. Basiszinssatz ${num(BASISZINS.rate,2)} % seit ${fmtD(BASISZINS.from)}.</p></section>`;}
function wireRent(){
  on("#f-raise","submit",(e,f)=>{e.preventDefault();const d=fd(f);const u=unitById(f.dataset.unit);const o={kind:d.kind,send:d.send||today(),vgl:deNum(d.vgl),basis:d.basis,src:(d.src||"").trim(),tight:!!d.tight,vpiOld:deNum(d.vpiOld),vpiNew:deNum(d.vpiNew),vpiOldM:d.vpiOldM||"",vpiMonth:d.vpiMonth||""};
    state.rr={u:u.id,o};if(o.kind==="ms")change(()=>{const F=finState();F.cfg.vgl=o.vgl;F.cfg.vglSrc=o.src;F.cfg.tight=o.tight;});else render();});
  on("[data-raiseview]","click",(e,b)=>{const u=unitById(b.dataset.raiseview);openHtml(raiseLetter(u,raiseCalc(u,state.rr.o)));});
  on("[data-raisesend]","click",(e,b)=>{const u=unitById(b.dataset.raisesend);const c=raiseCalc(u,state.rr.o);if(!c.ok)return;const html=raiseLetter(u,c);const data="data:text/html;base64,"+b64html(html);
    change(()=>{u.docs=u.docs||[];u.docs.push({id:BE.uuid(),t:c.kind==="idx"?"Indexanpassung der Miete":"Mieterhöhungsverlangen",d:today(),scope:"tenancy",file:data});
      u.lease.raise={kind:c.kind,cold:c.cold,from:c.from,deadline:c.deadline,sent:today(),sentAt:Date.now(),status:c.kind==="idx"?"zugestimmt":"offen",vpiNew:c.vpiNew,vpiMonth:c.vpiMonth};
      S.messages.push({id:BE.uuid(),unit:u.id,from:"landlord",text:c.kind==="idx"?`Ihre Miete wird nach der Indexvereinbarung ab ${fmtD(c.from)} auf ${eur(c.cold)} kalt angepasst. Das Schreiben liegt unter „Meine Wohnung“.`:`Wir bitten Sie um Zustimmung zu einer neuen Kaltmiete von ${eur(c.cold)} ab ${fmtD(c.from)}. Das Schreiben mit Begründung liegt unter „Meine Wohnung“. Antwort bitte bis ${fmtD(c.deadline)}.`,at:Date.now(),unreadT:true});});
    state.rr=null;toast("An den Mieter gesendet.");});
  on("[data-raiseok]","click",(e,b)=>{const u=unitById(b.dataset.raiseok);change(()=>{u.lease.raise.status="zugestimmt";applyRaises();});toast("Zustimmung eingetragen.");});
  on("[data-raiseno]","click",(e,b)=>{const u=unitById(b.dataset.raiseno);change(()=>{u.lease.raise=null;});});
  on("[data-tagree]","click",(e,b)=>{const u=unitById(b.dataset.tagree);const R=u.lease.raise;change(()=>S.messages.push({id:BE.uuid(),unit:u.id,from:"tenant",text:`Ich stimme der Mieterhöhung auf ${eur(R.cold)} Kaltmiete ab ${fmtD(R.from)} zu.`,at:Date.now(),unread:true}));toast("Zustimmung gesendet.");});
  on("[data-rentgo]","click",(e,b)=>{state.unit=b.dataset.rentgo;state.unitTab="vertrag";if(location.hash==="#v-units")render();else location.hash="v-units";});
  on("[data-rentgo]","keydown",(e,b)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();b.click();}});
  on("[data-dun]","click",(e,b)=>{state.dun=b.dataset.dun;state.dunStage=null;state.dunUntil=null;render();document.getElementById("dunbox")?.scrollIntoView({block:"start"});});
  on("[data-dunclose]","click",()=>{state.dun=null;render();});
  on("[data-dunst]","click",(e,b)=>{state.dunStage=Number(b.dataset.dunst);state.dunUntil=null;render();});
  on("#dununtil","change",(e,i)=>{state.dunUntil=i.value;});
  on("[data-dunview]","click",(e,b)=>{const t=tenantById(b.dataset.dunview);const A=arrears(t);openHtml(dunLetter(t,A,state.dunStage||dunNext(t,A),state.dunUntil||addDays(today(),7)));});
  on("[data-dunsend]","click",(e,b)=>{const t=tenantById(b.dataset.dunsend);const u=unitById(t.unit);const A=arrears(t);const st=state.dunStage||dunNext(t,A);const until=state.dunUntil||addDays(today(),st===1?10:7);const html=dunLetter(t,A,st,until);const data="data:text/html;base64,"+b64html(html);
    change(()=>{const F=finState();F.dun=F.dun||{};(F.dun[t.id]=F.dun[t.id]||[]).push({d:today(),stage:st,amt:A.total,until});u.docs=u.docs||[];u.docs.push({id:BE.uuid(),t:`${DUN_STAGE[st]} ${fmtD(today())}`,d:today(),scope:"tenancy",file:data});
      S.messages.push({id:BE.uuid(),unit:u.id,from:"landlord",text:`${DUN_STAGE[st]}: Auf Ihrem Mietkonto sind ${eur(A.total)} offen. Bitte überweisen Sie den Betrag bis ${fmtD(until)}. Das Schreiben liegt unter „Meine Wohnung“.`,at:Date.now(),unreadT:true});});
    state.dun=null;state.dunStage=null;toast(`${DUN_STAGE[st]} an ${t.name} gesendet.`);});
}

/* ---------- Chat Verwaltung <-> einzelner Mitarbeiter (Hausmeister) ---------- */
const myUid=()=>isLive()?BE.info().uid:(S.role==="janitor"?"demo-j":"me");
const staffMsgs=()=>(S.staffMsgs=S.staffMsgs||[]);
const staffThread=staff=>staffMsgs().filter(m=>m.staff===staff).sort((a,b)=>a.at-b.at);
// ungelesen: für die Verwaltung alles, was der Mitarbeiter geschrieben hat; für den Mitarbeiter alles von der Verwaltung
function staffUnread(staff){const me=myUid();return staffMsgs().filter(m=>(S.role==="janitor"?m.staff===me&&m.by!==me:(staff==null||m.staff===staff)&&m.by===m.staff)&&m.unread).length;}
function staffMarkRead(staff){const me=myUid();let ch=false;staffMsgs().forEach(m=>{if(m.staff===staff&&m.unread&&(S.role==="janitor"?m.by!==me:m.by===m.staff)){m.unread=false;ch=true;}});if(ch)setTimeout(save,0);}
const staffList=()=>teamMembers().filter(m=>!m.self&&m.role==="janitor");
function staffChatHtml(staff,other){const me=myUid();const ms=staffThread(staff);staffMarkRead(staff);const jan=S.role==="janitor";
  return `<div class="chat">${ms.map(m=>`<div class="bubble ${m.by===me?"mine":""}"><div>${esc(m.text)}</div><span>${esc(m.by===me?"Du":m.byName||other)} · ${esc(fmtT(m.at))}</span></div>`).join("")||`<p class="muted small">Noch keine Nachrichten mit ${esc(other)}.</p>`}</div>
  ${jan?`<div class="row">${["Erledigt","Bin unterwegs","Bitte um Rückruf"].map(q=>`<button type="button" class="mini" data-squick="${esc(q)}">${esc(q)}</button>`).join("")}</div>`:""}
  <form class="chatform" id="f-schat" data-staff="${esc(staff)}"><input name="text" required placeholder="Nachricht an ${esc(other)}" autocomplete="off"><button class="primary" type="submit">Senden</button></form>`;}
function staffChatBox(){const L=staffList();if(!L.length)return "";const cur=L.find(m=>m.user_id===state.schat)?state.schat:(L.find(m=>staffUnread(m.user_id))||L[0]).user_id;const who=L.find(m=>m.user_id===cur);
  return `<section class="box" id="staffchat"><div class="row spread"><h3>Mitarbeiter</h3>${L.length>1?`<div class="seg">${L.map(m=>{const n=staffUnread(m.user_id);return `<button type="button" data-schat="${esc(m.user_id)}" aria-pressed="${m.user_id===cur}">${esc(m.name||"Hausmeister")}${n?` (${n})`:""}</button>`}).join("")}</div>`:`<span class="small muted">${esc(who.name||"Hausmeister")} · ${esc(ROLE_TXT[who.role]||"")}</span>`}</div>
    ${staffChatHtml(cur,who.name||"Hausmeister")}
    <p class="small muted" style="margin:0">Jeder Mitarbeiter sieht nur sein eigenes Gespräch mit der Verwaltung, nie die Nachrichten der Mieter. Der Verlauf bleibt beim Haus, auch wenn jemand wechselt.</p></section>`;}
V["h-msg"]=()=>`<h2>Nachrichten</h2><section class="box"><h3>Mit der Verwaltung</h3>${staffChatHtml(myUid(),"Verwaltung")}<p class="small muted" style="margin:0">Nur du und die Verwaltung sehen dieses Gespräch.</p></section>`;
function wireStaffChat(){
  const send=(staff,text)=>{text=String(text||"").trim();if(!text)return;const me=myUid();change(()=>staffMsgs().push({id:BE.uuid(),staff,by:me,byName:S.role==="janitor"?(S.janitor?.name||S.session?.name||"Hausmeister"):(S.session?.name||"Verwaltung"),text,at:Date.now(),unread:true}));};
  on("#f-schat","submit",(e,f)=>{e.preventDefault();send(f.dataset.staff,new FormData(f).get("text"));});
  on("[data-squick]","click",(e,b)=>send(myUid(),b.dataset.squick));
  on("[data-schat]","click",(e,b)=>{state.schat=b.dataset.schat;render();});
  on("[data-schatgo]","click",(e,b)=>{state.schat=b.dataset.schatgo;state.only=null;if(location.hash==="#v-msg")render();else location.hash="v-msg";setTimeout(()=>document.getElementById("staffchat")?.scrollIntoView({block:"start"}),50);});
}


/* ---------- Plausibilität Zählerstände ---------- */
function readingErr(m,v,date){if(!m)return "Zähler nicht gefunden.";if(!Number.isFinite(v)||v<0)return "Bitte einen gültigen Zählerstand eingeben (0 oder größer).";
  if(date>today())return "Das Datum liegt in der Zukunft.";
  const rs=(m.readings||[]).slice().sort((a,b)=>a.d.localeCompare(b.d));const prev=[...rs].reverse().find(r=>r.d<=date);const next=rs.find(r=>r.d>date);
  if(prev&&v<prev.v)return `Der Stand ist kleiner als der letzte (${num(prev.v,1)} am ${fmtD(prev.d)}). Wurde der Zähler getauscht? Dann bitte als neuen Zähler anlegen.`;
  if(next&&v>next.v)return `Der Stand ist größer als der spätere Stand vom ${fmtD(next.d)} (${num(next.v,1)}). Bitte Datum und Wert prüfen.`;
  return "";}
function addReading(m,r){m.readings=(m.readings||[]).filter(x=>!(x.d===r.d&&x.v===r.v));m.readings.push(r);m.readings.sort((a,b)=>a.d.localeCompare(b.d));}

if(/[?&]hwtest\b/.test(location.search))window.__hw={raiseCalc,arrears,rentAt,lastChange,thirdWorkday,holidaysDE,monthPlus,monthEnd,addMonthsD,taxCalc,icsFile,readingErr,brand,delDue,logoSrc,priceFor,eur,eur0,deNum,applyRaises,rentAccount,blank,render,save,get S(){return S;},set S(v){S=v;}};
// Barrierefreiheit: Felder ohne sichtbare Beschriftung bekommen eine aus Spaltenkopf, Platzhalter oder Zeile
function autoLabel(){document.querySelectorAll("#view input:not([type=hidden]), #view select, #view textarea").forEach(el=>{
  if(el.closest("label")||el.getAttribute("aria-label")||(el.id&&document.querySelector(`label[for="${el.id}"]`)))return;
  let l=el.placeholder||"";const td=el.closest("td");
  if(td){const tr=td.parentElement;const th=td.closest("table")?.querySelectorAll("thead th")[[...tr.children].indexOf(td)];const row=tr.querySelector("td")?.textContent.trim()||"";l=[th?.textContent.trim(),row&&row!==td.textContent.trim()?row:""].filter(Boolean).join(": ")||l;}
  if(!l)l=el.closest(".item,.row,section")?.querySelector(".t,h3,b")?.textContent.trim()||el.name||"Eingabe";
  el.setAttribute("aria-label",l.slice(0,80));});}
S=blank();
boot();
