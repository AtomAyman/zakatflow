const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2600,height:1500},deviceScaleFactor:1});
await p.goto('file://'+__dirname+'/social.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
const ids=await p.$$eval('.f',e=>e.map(x=>x.id));for(const id of ids){await (await p.$('#'+id)).screenshot({path:__dirname+'/png/zakatfolio-'+id+'.png'});}
console.log(await p.evaluate(()=>[...document.fonts].filter(f=>f.status=='loaded').map(f=>f.family).join(',')));await b.close();})();
