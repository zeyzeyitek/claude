/* Tarayıcı testleri (Playwright + gerçek Three.js r128).
   node tools/test/run.js [parça…]   parçalar: core params pinc slx demo (boş: hepsi, paralel)
   THREE_JS=<three.min.js r128>  zorunlu  ·  SLX=<PinManager….slx>  slx parçası için (depoya konmaz)  ·  SHOT=<klasör> ekran görüntüleri */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..'),THREE=fs.readFileSync(process.env.THREE_JS||path.join(__dirname,'three.min.js'));
const HTML=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script>\n\(function\(\)\{/,'<script>\n(function(){window.__ev=c=>eval(c);');
let fails=0;const ok=(n,c,x)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+n+(x!==undefined&&!c?'  → '+(typeof x==='string'?x:JSON.stringify(x)):''));};
async function open(b,o={}){const c=await b.newContext({viewport:o.vp||{width:1400,height:900},colorScheme:o.dark?'dark':'light'}),p=await c.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(e.message+' '+((e.stack||'').split('\n')[1]||'')));
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='t.local')return /three/.test(u.href)?r.fulfill({contentType:'text/javascript',body:THREE}):r.fulfill({body:''});
    if(u.pathname.startsWith('/data/'))return r.fulfill({contentType:'application/json',body:fs.readFileSync(path.join(ROOT,u.pathname))});return r.fulfill({contentType:'text/html; charset=utf-8',body:HTML});});
  await p.goto('http://t.local/'+(o.hash||''));await p.waitForFunction(()=>window.__ev,null,{timeout:20000});await p.waitForTimeout(o.wait||1500);
  const E=s=>p.evaluate(s=>window.__ev(s),s);if(!o.render)await E('renderer.render=()=>{}'); /* yazılımla WebGL çizimi yavaş; nesneler yine gerçek Three.js */
  return {p,errs,E,c,W:ms=>p.waitForTimeout(ms),until:(s,t=20000)=>p.waitForFunction(s=>window.__ev(s),s,{timeout:t}).then(()=>true,()=>false),shot:async n=>{if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,n+'.png')});}};}
const PARTS={
 async core(b){const {p,errs,E,W,until,shot}=await open(b,{render:true,wait:3000});ok('açılışta hata yok',!errs.length,errs);await shot('sim');await E('renderer.render=()=>{}');
  ok('kapalı butonların lambası sönük',await E("(()=>{const n=()=>[...document.querySelectorAll('#bgrid .on')].length;refreshBtns();const a=n();refreshBtns();return a===n()&&a===BTN.filter(b=>b.type==='toggle'&&b.get()).length})()"));
  const x0=await E('st.x');await p.focus('#view');await p.keyboard.down('w');await W(700);await p.keyboard.up('w');ok('yürüme',Math.abs(await E('st.x')-x0)>0.3);
  ok('NV 0: Türfreigabe çıkış vermez',(await E("pressBtn(BTN[0],'T');V.release"))===false);ok('NV 0: K2 açılmaz',(await E("doorToggle(2,'T');doorS[2].state"))==='CLOSED');
  ok('_P = 1, Nv = 0: Türfreigabe çalışır',(await E("CSIM.params.DR_StsFctEna_P=1;pressBtn(BTN[0],'T');V.release"))===true);
  await E("delete CSIM.params.DR_StsFctEna_P");ok('NV ve _P 0 olunca Türfreigabe kapanır',await until('V.release===false',4000));
  await E("nvSetAll(1,'T');resetSim();V.engine=false;airLeak(1,true,'T')");ok('kaçak yalnızca kapı 1’i POWERLESS yapar',await until("doorS[1].state==='POWERLESS'",15000)&&await E("doorS[2].state==='CLOSED'&&doorS[3].state==='CLOSED'&&openDoor(2,'T',false)"));
  await E("resetSim()");await p.focus('#view');await p.keyboard.down('Control');await p.keyboard.press('r');await p.keyboard.up('Control');await W(200);ok('Ctrl+R rampayı çalıştırmaz',await E('V.rampBtn===false&&V.rampDir===0'));
  await p.goto('http://t.local/').catch(()=>{});await W(2000);await E("renderer.render=()=>{};nvSetAll(1,'T');resetSim();pressBtn(BB('PARK'),'T');toggleDrive('T')");await p.focus('#view');await p.keyboard.down('w');await W(1500);await p.keyboard.up('w');ok('sürüş',await E('V.speed>1'),await E('V.speed'));
  ok('hata yok',!errs.length,errs);},
 async params(b){const {p,errs,E,W,shot}=await open(b,{hash:'#parametre'});await E('plLoad()');await W(500);
  await p.fill('#plPaste',['AANN_PARA_1]','SG=EIOB24,0000','SACHNR_PSW=33258062093,0000','PARA_NAME=B24_DR_p_StsFctEna,000','PARAMASKE=10','PARAWERT=10','BESCHREIBUNG=1','[AANN_PARA_2]','SG=EIOB24,0000','PARA_NAME=B24_DR_p_StBstbrkByDoorRelsTime,000','PARAWERT=0F','BESCHREIBUNG=12',
    '[AANN_PARA_3]','SG=EIOB03,0000','PARA_NAME=B03_B03_p_KSWUint16Reserve1,000','BESCHREIBUNG=0','[AANN_PARA_4]','SG=EIOB24,0000','PARA_NAME=B24_B24_p_KSWBoolReserve281,000','PARAMASKE=01','PARAWERT=01','BESCHREIBUNG=Taster','[AANN_PARA_5]','SG=EIOB24,0000','PARA_NAME=B24_DAD_p_StDrvrDrLckAftrIgnTi,000','BESCHREIBUNG=5','[AANN_PARA_6]','SG=EIOB24,0000','PARA_NAME=B24_BBC_p_StsFctEna,000','BESCHREIBUNG=7'].join('\n'));
  await p.click('[data-plact="paste"]');await W(400);
  const I=await E("JSON.stringify({n:PLX.imp.n,s:PLX.imp.skip.length,c:PLX.imp.conf.length,o:PLX.imp.old.length,b:PLX.imp.bad.length,v:[nvRaw('DR_StsFctEnaNv'),nvRaw('DR_StBstbrkByDoorRelsTimeNv'),nvRaw('DR_StDoorRelsBtnTasterNv')]})");
  ok('yapıştırma: “AANN_PARA_1]”, başka SG, çelişki, eski satır, geçersiz değer',I==='{"n":3,"s":1,"c":1,"o":1,"b":1,"v":[1,12,1]}',I);
  await E("plSetVal('D1AFKSW_StsFcnEnaNv',1);plBuild()");const out=await E('PLX.out');ok('iki satırlı NV bir kez, etkin satırıyla',(out.match(/PARA_NAME=/g)||[]).length===4&&out.includes('B24_B24_p_KSWBoolReserve290')&&!out.includes('B24_D1AFKSW_p_StsFcnEna'));
  ok('liste biçimi',/\[AANN_PARA_1\]\r\nSG=EIOB24,0000\r\nSACHNR_PSW=33258062093,0000\r\nPARA_NAME=\w+,000\r\nPL_TYP=0,STANDARD\r\nPL_MODE=0,FIX_PARA\r\nADR_MODE=0,LID\r\nLOCAL_ID=[0-9A-F]{4}\r\nLOCAL_ID_OFFSET=[0-9A-F]{4}\r\nPARATYP=0,Value\r\n/.test(out),out.slice(0,300));
  const re=await E("(async()=>{const o=PLX.out,a=JSON.stringify(CSIM.params);const P=plImport(o,'x');setTimeout(()=>document.querySelector('.cask .pbtn').click(),100);await P;return [PLX.imp.n,PLX.imp.conf.length,Object.keys(CSIM.params).filter(k=>+CSIM.params[k]).length]+''})()");ok('üretilen liste geri okunur (sıfırlayarak)',re==='4,0,4',re);
  await E('renderPar()');await shot('parametre');ok('kutular kartın içinde',await p.evaluate(()=>[...document.querySelectorAll('.pz-card textarea,.pz-card input.pz-in')].every(x=>x.getBoundingClientRect().right<=x.closest('.pz-card').getBoundingClientRect().right)));await p.setViewportSize({width:390,height:844});await W(300);ok('telefonda yatay taşma yok',await p.evaluate(()=>document.documentElement.scrollWidth<=390));await shot('parametre-tel');ok('hata yok',!errs.length,errs);},
 async pinc(b){const {p,errs,E,W,until,shot}=await open(b,{hash:'#entegrasyon'});
  /* yapay PinManager: bus tipi 3'te çalışır; 3/15 seçiciye göre, 3/16 BSW çağrısıyla okunur */
  const mk=(date)=>`(async()=>{const B='EIO_B24/ASW/PinManagerB24/src/',f=[[B+'PinManagerB24.c',${JSON.stringify(`typedef unsigned char u8;
extern u8 GW_BusTyp; extern u8 PinMB24_S03P15_DigIn; extern u8 DR_Lamp; extern u8 PinMB24_S03P15_DigInSelNv;
extern u8 PinT_D2PB_StBtn; extern u8 PinT_D2SR_StBtn; extern u8 PinMB24_S03P42_DigOut; extern u8 Dio_ReadChannel(u8 ch);
void PinMB24_100ms(void){ u8 a=0; u8 c=0;
  if(GW_BusTyp==3){ if(PinMB24_S03P15_DigInSelNv==1){a=PinMB24_S03P15_DigIn;} if(Dio_ReadChannel(46)){c=1;} PinMB24_S03P42_DigOut=DR_StIntBtnGrnBcklgForDoor2; }
  PinT_D2PB_StBtn=a; PinT_D2SR_StBtn=c; }`.replace('extern u8 DR_Lamp;','extern u8 DR_StIntBtnGrnBcklgForDoor2;'))}],[B+'PinManagerB24_Local.c','unsigned char PinMB24_S03P15_DigInSelNv;\\n'],[B+'PinManagerB24_Output.c','unsigned char PinT_D2PB_StBtn;\\nunsigned char PinT_D2SR_StBtn;\\nunsigned char PinMB24_S03P42_DigOut;\\n'],
    ['EIO_B24/ASW/Demo_Asw/src/Demo_Asw.c','typedef unsigned char u8; extern u8 PinT_D2PB_StBtn; extern u8 Demo_Out; void Demo_10ms(void){Demo_Out=PinT_D2PB_StBtn;}\\n'],['EIO_B24/ASW/Demo_Asw/src/Demo_Asw_Output.c','unsigned char Demo_Out;\\n']];
    const z=cZip(f);await intImport([new File([z],'B24.zip')]);return JSON.stringify([INT.msg,Object.keys(CSIM.chk).map(n=>n+':'+CSIM.chk[n].ok+(CSIM.chk[n].msg||''))])})()`;
  const r=await E(mk());ok('zip derlenir, araç modu başlar',/1 ASW çalışıyor/.test(r)&&await E('CSIM.on'),r);
  await E("nvMode(false,'T');plSetVal('PinMB24_S03P15_DigInSelNv',1);pmProbe(true)");ok('tarama biter',await until('!PM.busy&&PM.rows&&PM.rows.length>0'),await E("PM.err+JSON.stringify(PM.rows)"));
  ok('GW_BusTyp kodu bulunur',await E('PM.busIn==="GW_BusTyp"&&PM.bus===3&&PM.busCodes.length===1'),await E("JSON.stringify([PM.busIn,PM.bus,PM.busCodes])"));
  const m=await E("JSON.stringify(PM.rows.map(r=>[r.lbl,r.outs.map(o=>o.n)+'']))");ok('giriş pinleri',m==='[["3/15","PinT_D2PB_StBtn"],["Dio_ReadChannel(46)","PinT_D2SR_StBtn"]]',m);
  await E("PM.sig.str2='PinT_D2PB_StBtn';PM.sig.stop2='PinT_D2SR_StBtn';window.__wt=n=>new Promise(r=>{let hit=0;const t0=performance.now(),i=setInterval(()=>{if(CSIM.G[n])hit=1;if(performance.now()-t0>1300){clearInterval(i);r(hit+':'+(+CSIM.G[n]));}},8);})");
  await E("cSetActive('PinManagerB24',true)");await W(500);await E('pmProbe(true)');await until('!PM.busy');
  ok('24 V gerçekten C kodundan geçer ve söner',(await E("(stopRequest('stroller','T',2),setTimeout(()=>stopRequest('stroller','T',2),150),window.__wt('PinT_D2PB_StBtn'))"))==='1:0');
  await E("PIN.map.str2={hw:'DIO_READCHANNEL(46)'}");ok('kablo taşınınca öbür sinyal',(await E("(stopRequest('stroller','T',2),window.__wt('PinT_D2SR_StBtn'))"))==='1:0');
  const k0=await E('pmKey()');await E("CSIM.asws.PinManagerB24.files['PinManagerB24.c'].cur+='/* x */'");ok('kod değişince harita eskir',k0!==await E('pmKey()'));
  await E('renderInt()');await W(300);ok('elle değişen dosya farkıyla listelenir',await p.$('[data-indiff]')!=null);await shot('entegrasyon-c');ok('hata yok',!errs.length,errs);},
 async slx(b){if(!process.env.SLX){console.log('  atlandı: SLX tanımlı değil');return;}const {p,errs,E,W,until,shot}=await open(b,{hash:'#entegrasyon'});
  const b64=fs.readFileSync(process.env.SLX).toString('base64');
  /* .slx entegrasyon zip'inin içinde gelsin */
  await E(`(async()=>{const bin=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0));window.__slx=bin;await slxImport({name:'PinManagerB24_Test.slx',arrayBuffer:()=>Promise.resolve(bin.buffer.slice(0))})})()`);
  ok('model yüklenir',await until('SLXS.m&&PM.rows&&PM.rows.length===25'));ok('City Step 2: 25/25 pin, 34 çıkış',await E("SLXS.bus==='CityStep2'&&PM.rows.every(r=>r.outs.length)&&PM.outRows.length===34"));
  const o=n=>E(`PM.rows.find(r=>r.lbl==='${n}').outs.map(o=>o.n)+''`);ok('3/15 → engelli K2',await o('3/15')==='D2W_StDoor2WhlchrBtnInsd');
  ok('3/23 seçici 0 → bebek arabası K3',await o('3/23')==='D3PB_StDoor3PrmBtnInsd');await E("plSetVal('PinMB24_S03P23_DigInSelNv',1);pmProbe()");ok('3/23 seçici 1 → engelli K3',await o('3/23')==='D3W_StDoor3WhlchrBtnInsd');
  await W(400);await shot('entegrasyon-slx');await E("document.querySelector('#inPins').scrollIntoView()");await shot('pinler');await p.emulateMedia({colorScheme:'dark'});await shot('pinler-koyu');await p.goto('http://t.local/?r');await p.waitForFunction(()=>window.__ev);await until('!!SLXS.m');await E("renderer.render=()=>{};nvMode(false,'T');stopRequest('prm','T',2)");
  ok('yenilemeden sonra 24 V hemen görünür',/3\/15/.test(await p.$eval('#pinFlash',e=>e.innerText).catch(()=>'yok')));ok('kendi fonksiyonu çalışır',await E('ZR[2].prm'));
  await E("resetSim();PIN.map.prm2={hw:'S03P16'};stopRequest('prm','T',2)");ok('kablo 3/16’ya taşınınca kapı 2 AÇ',await E('doorS[2].reqOpen&&!ZR[2].prm'));
  const s=await E("(async()=>{PIN.map={};CSIM.G={};CSIM.on=true;CSIM.build={n:1};CSIM.extIn=['D2W_StDoor2WhlchrBtnInsd'];pinRedirect('prm2','a');await new Promise(r=>setTimeout(r,120));pinRedirect('prm2','b');pmApplyHot(CSIM.G);const a=CSIM.G.D2W_StDoor2WhlchrBtnInsd;await new Promise(r=>setTimeout(r,600));CSIM.G.D2W_StDoor2WhlchrBtnInsd=0;pmApplyHot(CSIM.G);const z=[a,CSIM.G.D2W_StDoor2WhlchrBtnInsd,JSON.stringify(CSIM.forces)]+'';CSIM.on=false;CSIM.build=null;CSIM.extIn=[];return z})()");ok('hızlı çift basışta sinyal takılmaz',s==='1,0,{}',s);ok('hata yok',!errs.length,errs);},
 async demo(b){const N=6,shard=async i=>{const {errs,E,c}=await open(b);const r=JSON.parse(await E(`(async()=>{const ks=[...new Set(REQS.filter(r=>DEMOS[r.kind]).map(r=>r.kind))].filter((k,j)=>j%${N}===${i});for(const k of ks)await runDemo(REQS.find(r=>r.kind===k));return JSON.stringify(ks.map(k=>[k,REQS.filter(r=>r.kind===k).length,REQS.find(r=>r.kind===k).status]))})()`));await c.close();return {r,errs};};
  const all=await Promise.all([...Array(N).keys()].map(shard)),r=all.flatMap(x=>x.r),bad=r.filter(x=>x[2]!=='pass');ok(`gereksinim testleri: ${r.length} senaryo, ${r.reduce((t,x)=>t+x[1],0)} gereksinim`,!bad.length,bad);ok('hata yok',all.every(x=>!x.errs.length),all.flatMap(x=>x.errs));}
};
(async()=>{const want=process.argv.slice(2).length?process.argv.slice(2):Object.keys(PARTS);const b=await chromium.launch({args:['--ignore-gpu-blocklist','--enable-webgl']});
  for(const n of want){console.log(n);try{await PARTS[n](b);}catch(e){fails++;console.log('  FAIL '+n+': '+String(e.message).split('\n')[0]);}}
  await b.close();console.log(fails?fails+' HATA':'tamam');process.exit(fails?1:0);})();
