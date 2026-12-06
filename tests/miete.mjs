import { chromium } from "playwright-core";
const url=process.argv[2];
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/google-chrome",args:["--no-sandbox"]});
const p=await b.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));
const demo=async d=>{await p.goto(url);await p.evaluate(()=>localStorage.clear());await p.goto(url);await p.waitForTimeout(400);await p.$eval(`[data-ademo="${d}"]`,e=>e.click());await p.waitForTimeout(300);};
const txt=async s=>(await p.textContent(s)).replace(/\s+/g," ");
await demo("landlord");
const hints=await p.$$eval("[data-rentgo]",els=>els.map(e=>e.textContent.replace(/\s+/g," ").trim()));console.log("Hinweise:",hints);
// Standard-Wohnung: erste ohne Index/Staffel
const ids=await p.$$eval("[data-rentgo]",els=>els.map(e=>[e.dataset.rentgo,e.textContent]));
const std=ids.find(x=>/Erhöhung prüfen/.test(x[1]));const idx=ids.find(x=>/Index/.test(x[1]));
await p.click(`[data-rentgo="${std[0]}"]`);await p.waitForTimeout(300);
await p.$eval("#f-raise",f=>f.closest("details").open=true);
await p.fill("#f-raise [name=vgl]","11,50");await p.fill("#f-raise [name=src]","Mietspiegel Test 2025");
await p.$eval("#f-raise",f=>f.requestSubmit());await p.waitForTimeout(300);
console.log("Prüfung:",(await txt("main")).match(/(Möglich|So nicht möglich)[^\n]{0,250}/)?.[0]);
if(await p.$("[data-raiseview]")){const pop=p.waitForEvent("popup");await p.click("[data-raiseview]");const w=await pop;await w.waitForTimeout(200);console.log("Brief:",(await w.textContent("body")).replace(/\s+/g," ").match(/Bisherige[\s\S]{0,330}/)?.[0]);await w.close();
  await p.click("[data-raisesend]");await p.waitForTimeout(300);console.log("Status:",(await txt("main")).match(/Mieterhöhung auf[^·]*· Zustimmung bis [0-9.]*/)?.[0]);}
await p.click('[data-utab="mieter"]');await p.waitForTimeout(200);await p.click("[data-as]");await p.waitForTimeout(300);
console.log("Mieter sieht:",(await txt("main")).match(/Bitte um Zustimmung[^.]*\./)?.[0]);await p.click("[data-tagree]");await p.waitForTimeout(200);
await p.click("#view [data-endprev]");await p.waitForTimeout(300);await p.click(`[data-rentgo="${std[0]}"]`);await p.waitForTimeout(300);
console.log("Vermieter sieht:",(await txt("main")).match(/hat in der App zugestimmt/)?.[0]);await p.click("[data-raiseok]");await p.waitForTimeout(200);console.log("Nach OK:",(await txt("main")).match(/Mieterhöhung auf[^.]*\.[^.]*\./)?.[0]);
// Indexmiete
await p.goto(url+"#v-start");await p.waitForTimeout(300);
if(idx){await p.click(`[data-rentgo="${idx[0]}"]`);await p.waitForTimeout(300);await p.$eval("#f-raise",f=>f.closest("details").open=true);
  await p.fill("#f-raise [name=vpiOld]","117,4");await p.fill("#f-raise [name=vpiNew]","123,1");await p.$eval("#f-raise",f=>f.requestSubmit());await p.waitForTimeout(300);
  console.log("Index:",(await txt("main")).match(/(Möglich|So nicht möglich)[^.]*\.[^.]*\./)?.[0]);}
// Mahnung
await p.goto(url+"#v-fin");await p.waitForTimeout(400);
const dun=await p.$("[data-dun]");console.log("Mahnknopf:",dun?await dun.textContent():"keiner");
if(dun){await dun.click();await p.waitForTimeout(300);console.log("Mahnbox:",(await txt("#dunbox")).slice(0,400));
  const pop=p.waitForEvent("popup");await p.click("[data-dunview]");const w=await pop;await w.waitForTimeout(200);console.log("Mahnbrief:",(await w.textContent("body")).replace(/\s+/g," ").slice(150,500));await w.close();
  await p.click("[data-dunsend]");await p.waitForTimeout(300);console.log("Nächste Stufe:",await (await p.$("[data-dun]"))?.textContent());}
console.log("ERR",errs);await b.close();
