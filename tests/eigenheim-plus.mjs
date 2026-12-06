import { chromium } from "playwright-core";
const url=process.argv[2];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const c=await b.newContext({acceptDownloads:true});const p=await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));
const demo=async d=>{await p.goto(url);await p.evaluate(()=>localStorage.clear());await p.goto(url);await p.waitForTimeout(500);await p.$eval(`[data-ademo="${d}"]`,e=>e.click());await p.waitForTimeout(300);};
await demo("owner");
console.log("Score:",(await p.textContent(".hero")).includes("startet bei 100"));
await p.goto(url+"#o-docs");await p.waitForTimeout(300);
console.log("Steuer:",(await p.textContent("main")).match(/Steuerersparnis[^€]*€/)?.[0]);
await p.$eval("#f-inv",f=>f.closest("details").open=true);await p.fill("#f-inv [name=company]","Maler Schulz");await p.fill("#f-inv [name=what]","Fenster gestrichen");await p.fill("#f-inv [name=labour]","1.000");await p.fill("#f-inv [name=total]","1.300");
await p.$eval("#f-inv",f=>f.requestSubmit());await p.waitForTimeout(300);
console.log("nach Rechnung:",(await p.textContent("main")).match(/Steuerersparnis[^€]*€/)?.[0]);
let pop=p.waitForEvent("popup");await p.click("[data-taxpdf]");let w=await pop;await w.waitForTimeout(200);console.log("Steuer-PDF:",(await w.textContent("body")).slice(0,120).replace(/\s+/g," "));await w.close();
await p.goto(url+"#o-start");await p.waitForTimeout(300);
pop=p.waitForEvent("popup");await p.click("[data-akte]");w=await pop;await w.waitForTimeout(200);const ak=await w.textContent("body");console.log("Hausakte:",ak.length,ak.includes("Hauptabsperrung"),ak.includes("Maler Schulz"));await w.close();
await p.goto(url+"#o-tasks");await p.waitForTimeout(300);
let dl=p.waitForEvent("download");await p.click("[data-ics=tasks]");let f=await dl;const fs=await import("fs");const t=fs.readFileSync(await f.path(),"utf8");console.log("ICS tasks:",(t.match(/BEGIN:VEVENT/g)||[]).length,t.includes("Kündigen bis"),t.split("\r\n").every(l=>l.length<=75));
await p.goto(url+"#o-waste");await p.waitForTimeout(300);
dl=p.waitForEvent("download");await p.click("[data-ics]");f=await dl;console.log("ICS Müll:",(fs.readFileSync(await f.path(),"utf8").match(/BEGIN:VEVENT/g)||[]).length);
await demo("landlord");await p.goto(url+"#v-nk");await p.waitForTimeout(400);
for(const [k,a] of [["Hauswart","1200"],["Gartenpflege","600"],["Grundsteuer","900"]]){await p.selectOption("#f-nkcost [name=kind]",k);await p.fill("#f-nkcost [name=amount]",a);await p.$eval("#f-nkcost",f=>f.requestSubmit());await p.waitForTimeout(200);}
const btn=await p.$("[data-nkshow]");console.log("NK Brief-Button:",!!btn);
if(btn){pop=p.waitForEvent("popup");await btn.click();w=await pop;await w.waitForTimeout(200);const tx=await w.textContent("body");console.log("35a im Brief:",(tx.match(/Bescheinigung für/g)||[]).length);}
await p.goto(url+"#v-tenants");await p.waitForTimeout(300);console.log("Hints:",(await p.textContent("main")).match(/\d+ Schä?a?den\b|\d Nachricht\w*/g));
console.log("ERR",errs);await b.close();
