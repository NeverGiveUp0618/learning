(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch (_) { return fallback; }
  };
  const JOURNEY_KEY="sharedLearningJourney_v1",BACKUP_AT_KEY="learningLastBackup_v1";
  const SCREEN_NAMES={home:"首页",map:"地图",unit:"单元",study:"学单词",review:"复习",arcade:"游戏厅",phonics:"自然拼读",reward:"奖励屋",design:"设计工坊",reading:"阅读书架",reader:"阅读答题",readingPlay:"英语阅读答题",models:"原创作文库",modelDetail:"范文与改写",stop:"城市",cards:"知识卡",write:"写作练习",idea:"脑洞",gems:"宝库",essay:"作文",essayWrite:"作文写作",station:"数学站点",core:"课内夯实",extend:"课外拓展",challenge:"思维挑战",challengeRun:"挑战答题",exam:"阶段测验",rewards:"数学宝库",pk:"PK擂台",pkRun:"擂台对战",think:"思维乐园",thinkGame:"思维游戏",pinyin:"拼音闯关",pinyinLevel:"拼音讲解",pinyinQuiz:"拼音练习",hanzi:"生字过关",hanziUnit:"生字精讲",hanziQuiz:"生字练习",rhetoric:"修辞道场",rhetoricLevel:"修辞讲解",rhetoricQuiz:"修辞实战",sentence:"句式工坊",sentenceLevel:"句式口诀",sentenceQuiz:"句式实战",classics:"古诗积累馆",classicsLevel:"积累速记",classicsQuiz:"积累检测",mock:"10分钟模考",basics:"基础提分",writingHub:"写作训练",wrongHub:"错题清零"};
  const MATH_WONDERS = 13;  // 数学奇境的文明总数（收集进度分母）
  /* ⚠️ 分母写死过一次 9，数学站 2026-08-30 扩到 13 个站后这里没跟着改，
     进度条一直是错的。改数学站 CIVS 数量时必须同步这里，tests 有断言守着。 */
  function snapshot() {
    const wallet = read("sharedWallet_v1", { coins: 0, tickets: 0 });
    const en = read("magicEnglish_v1", {}), cn = read("treasureWriting_v1", {}), ma = read("mathQuest_v1", {});
    const ed = en.daily && en.daily.date === todayStr() ? en.daily : {};
    const cd = cn.daily && cn.daily.date === todayStr() ? cn.daily : {};
    const english = [ed.t1, ed.t2, ed.t3, ed.t4].filter(Boolean).length;
    const cnStudy = (cd.quests || 0) + (cd.pinyin || 0) + (cd.hanzi || 0) + (cd.rhetoric || 0) + (cd.sentence || 0) + (cd.classics || 0) + (cd.mock || 0);
    const chinese = [cnStudy >= 1 || cd.readings >= 1, cd.ideas >= 1 || cnStudy >= 2, cd.gems >= 1].filter(Boolean).length;
    // 数学不设每天打卡：用「今天做对题数」当鼓励、用「已收集奇观」当长期进度
    const mathToday = ma.daily && ma.daily.date === todayStr() ? (Number(ma.daily.correct) || 0) : 0;
    const mathWonders = ma.wonders ? Object.keys(ma.wonders).length : 0;
    return { coins: Number(wallet.coins) || 0, tickets: Number(wallet.tickets) || 0, english, chinese, mathToday, mathWonders };
  }
  function paint() {
    const s = snapshot();
    $("#coins").textContent = s.coins;
    $("#tickets").textContent = s.tickets;
    $("#englishToday").textContent = s.english === 4 ? "星星收集好啦 ✓" : s.english ? `今天发现 ${s.english} 颗星` : "等你来玩 ✦";
    $("#chineseToday").textContent = s.chinese === 3 ? "今日提分达标 ✓" : s.chinese ? `今天完成 ${s.chinese} 项练习` : "等你来提分 ✦";
    $("#englishAction").textContent = s.english === 4 ? "回去看看我的伙伴" : s.english ? "继续我的魔法冒险" : "去魔法学院玩一会儿";
    $("#chineseAction").textContent = s.chinese === 3 ? "看看今日学情" : s.chinese ? "继续语文提分" : "进入语文提分营";
    $("#englishProgress").style.width = `${s.english / 4 * 100}%`;
    $("#chineseProgress").style.width = `${s.chinese / 3 * 100}%`;
    $("#mathToday").textContent = s.mathToday ? `今天做对 ${s.mathToday} 题` : "等你来探险 ✦";
    $("#mathAction").textContent = s.mathWonders ? "继续穿越数学史" : "出发去古埃及";
    $("#mathProgress").style.width = `${s.mathWonders / MATH_WONDERS * 100}%`;
    const backup=backupHealth(),due=backup.days===null||backup.days>=5;
    $("#parentEntry").textContent=due?"🛡️ 该备份了":"🔐 家长中心";
  }
  const fmt = sec => sec < 60 ? `${Math.round(sec)}秒` : `${Math.floor(sec/60)}分${Math.round(sec%60)}秒`;
  const dayKey = offset => { const d=new Date();d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  function parentData(){
    const en=read("magicEnglish_v1",{}),cn=read("treasureWriting_v1",{}),ma=read("mathQuest_v1",{}),wallet=read("sharedWallet_v1",{coins:0,tickets:0});
    const days=Array.from({length:7},(_,i)=>dayKey(i-6));
    const enSec=k=>Number((en.history||{})[k]?.mins||0)*60;
    const cnSec=k=>Object.values((cn.timeLog||{})[k]||{}).reduce((a,v)=>a+(Number(v)||0),0);
    const maSec=k=>Object.values((ma.timeLog||{})[k]||{}).reduce((a,v)=>a+(Number(v)||0),0);
    const total=(fn)=>days.reduce((a,k)=>a+fn(k),0),today=days[6];
    return {en,cn,ma,wallet,days,enSec,cnSec,maSec,subjects:[
      {id:"en",icon:"🏰",name:"英语",today:enSec(today),week:total(enSec),main:`${Object.keys(en.srs||{}).length} 个词进入学习`,extra:`错词 ${Object.keys(en.wrong||{}).length} 个 · 阅读 ${Object.values(en.readings||{}).filter(x=>x&&x.passed).length}/12 篇 · 阶段卷 ${Object.keys(en.stageExams||{}).length} 次`,next:Object.keys(en.wrong||{}).length?"先看错词本":"按当前单元继续即可",url:"https://nevergiveup0618.github.io/English/?parent=1"},
      {id:"cn",icon:"🗺️",name:"语文",today:cnSec(today),week:total(cnSec),main:`${Object.keys(cn.essays||{}).length} 篇作文记录`,extra:`宝库 ${(cn.gems||[]).length} 条 · 句式 ${Object.values((cn.sentence||{}).levels||{}).filter(x=>x&&x.passed).length}/9 · 古诗 ${Object.values((cn.classics||{}).levels||{}).filter(x=>x&&x.passed).length}/6 · 修辞 ${Object.values((cn.rhetoric||{}).levels||{}).filter(x=>x&&x.passed).length}/7 · 生字 ${Object.values((cn.hanzi||{}).units||{}).filter(x=>x&&x.passed).length}/8 · 模考 ${(cn.mocks||[]).length} 次`,next:Object.values(cn.essays||{}).some(x=>x.done&&!x.reviewed)?"有作文等待家长批阅":"今晚 10 分钟高效提分模考",url:"https://nevergiveup0618.github.io/Chinese/?parent=1"},
      {id:"ma",icon:"🔭",name:"数学",today:maSec(today),week:total(maSec),main:`累计做对 ${Number(ma.totalRight)||0} 题 · 擂台 ${(ma.pk&&ma.pk.win)||0} 胜`,extra:`奇观 ${Object.keys(ma.wonders||{}).length}/${MATH_WONDERS} · 待复习 ${Object.values(ma.srs||{}).filter(x=>x.due<=today).length}`,next:Object.values(ma.srs||{}).some(x=>x.due<=today)?"先走个性化复习路线":"可自由探索思维挑战",url:"https://nevergiveup0618.github.io/Math/?parent=1"}
    ]};
  }
  function journeyData(){const cutoff=Date.now()-14*86400000,rows=read(JOURNEY_KEY,[]).filter(x=>x&&x.at>=cutoff&&["en","cn","ma"].includes(x.subject));const by={en:{},cn:{},ma:{}};rows.forEach(x=>{const k=SCREEN_NAMES[x.screen]||x.screen||"其他",v=by[x.subject][k]||(by[x.subject][k]={visits:0,seconds:0,quick:0});v.visits++;v.seconds+=Number(x.seconds)||0;if((Number(x.seconds)||0)<12)v.quick++});const top=s=>Object.entries(by[s]).sort((a,b)=>b[1].seconds-a[1].seconds).slice(0,3);return{rows,by,top,last:rows.reduce((m,x)=>Math.max(m,Number(x.at)||0),0)};}
  function safeParse(key){try{const raw=localStorage.getItem(key);return raw?{ok:true,value:JSON.parse(raw),bytes:raw.length}:{ok:false,value:null,bytes:0}}catch(e){return{ok:false,value:null,bytes:0}}}
  function backupHealth(){const keys=["magicEnglish_v1","treasureWriting_v1","mathQuest_v1","sharedWallet_v1","sharedPet_v1"],parts=keys.map(safeParse),last=Number(localStorage.getItem(BACKUP_AT_KEY)||0),days=last?Math.floor((Date.now()-last)/86400000):null;return{ok:parts.filter(x=>x.ok).length,total:keys.length,bytes:parts.reduce((a,x)=>a+x.bytes,0),last,days};}
  function hashText(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,"0")}
  /* ⚠️ 2026-09-15：原来只备份 5 个 key，漏了三个共享档案 ——
   最要命的是 sharedPet_v1（白白的造型和一身装扮，孩子在英语衣橱里花最多心思的东西），
   恢复备份后白白会变回默认样子。另外补上三科均衡标记（防恢复后当天重复领 +20 金币）
   和学习足迹（家长报告的「最近14天去过哪儿」靠它）。 */
const BACKUP_KEYS = ["magicEnglish_v1","treasureWriting_v1","mathQuest_v1","sharedWallet_v1","sharedCardDaily_v1","sharedPet_v1","sharedSubjectBalance_v1","sharedLearningJourney_v1"];
function makeBackup(){const keys=BACKUP_KEYS,data={};keys.forEach(k=>{const p=safeParse(k);if(p.ok)data[k]=p.value});if(data.magicEnglish_v1?.pet)data.magicEnglish_v1.pet.pics={};
  /* 自定义底图是 base64，单张就能到 1.5MB，会把备份码撑到没法复制。
     丢掉底图、保留 items（搭配才是花心思的部分），恢复后白白用默认身子但衣服还在。 */
  if(typeof data.sharedPet_v1?.body === "string" && data.sharedPet_v1.body.startsWith("data:")) data.sharedPet_v1 = {...data.sharedPet_v1, body: ""};
  /* 足迹只留最近 200 条，否则备份码越滚越大 */
  if(Array.isArray(data.sharedLearningJourney_v1)) data.sharedLearningJourney_v1 = data.sharedLearningJourney_v1.slice(-200);const body=JSON.stringify(data),pack={version:1,createdAt:new Date().toISOString(),checksum:hashText(body),data};return JSON.stringify(pack)}
  function backupCode(raw){return btoa(unescape(encodeURIComponent(raw)))}
  async function compactBackupCode(raw){
    if(typeof CompressionStream==="undefined")return backupCode(raw);
    const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return "GZ1."+btoa(binary);
  }
  function restoreBackup(code){try{const raw=decodeURIComponent(escape(atob(code.trim()))),pack=JSON.parse(raw),body=JSON.stringify(pack.data),allowed=new Set(BACKUP_KEYS);if(pack.version!==1||pack.checksum!==hashText(body)||!pack.data||typeof pack.data!=="object"||!pack.data.magicEnglish_v1||!pack.data.treasureWriting_v1||!pack.data.mathQuest_v1)return false;Object.entries(pack.data).forEach(([k,v])=>{if(allowed.has(k))localStorage.setItem(k,JSON.stringify(v))});localStorage.setItem(BACKUP_AT_KEY,String(Date.now()));return true}catch(e){return false}}
  async function restoreAnyBackup(code){
    const clean=String(code||"").replace(/\s+/g,"");
    if(!clean.startsWith("GZ1."))return restoreBackup(clean);
    try{const binary=atob(clean.slice(4)),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),raw=await new Response(stream).text();return restoreBackup(backupCode(raw))}catch(e){return false}
  }
  const PARENT_AUTH_KEY="learningParentAuth_v1";
  const CLOUD_URL="https://udesvmkirvsdfxwdjccj.supabase.co/rest/v1/family_sync";
  const CLOUD_KEY="sb_publishable_v_Cb9YpMTj--S7NJ2sZMeQ_f5ZKQ_nI";
  const SYNC_CODE_KEY="familySyncCode_v1";
  const ROLE_KEY="familyDeviceRole_v1"; // "child" | "parent"
  const getSyncCode=()=>(localStorage.getItem(SYNC_CODE_KEY)||"223826").trim()||"223826";
  const getDeviceRole=()=>localStorage.getItem(ROLE_KEY)||"child";
  const escHtml=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let parentOK=sessionStorage.getItem(PARENT_AUTH_KEY)==="1";
  let parentTab="overview"; // overview | cn | en | tools
  let cloudCache={loaded:false,loading:false,error:false,cn:null,en:null};

  async function fetchCloudAll(){
    if(typeof fetch!=="function")return;
    cloudCache.loading=true;cloudCache.error=false;
    paintParentContent();
    try{
      const code=encodeURIComponent(getSyncCode());
      const res=await fetch(`${CLOUD_URL}?family_code=eq.${code}&select=subject,payload,updated_at`,{headers:{"apikey":CLOUD_KEY}});
      if(!res.ok)throw new Error("http");
      const rows=await res.json();
      cloudCache.cn=null;cloudCache.en=null;
      (rows||[]).forEach(r=>{if(r.subject==="cn")cloudCache.cn=r;if(r.subject==="en")cloudCache.en=r});
      cloudCache.loaded=true;
    }catch(_){
      cloudCache.error=true;
    }finally{
      cloudCache.loading=false;
      paintParentContent();
    }
  }

  const fmtTime=iso=>iso?new Date(iso).toLocaleString("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"暂无同步";

  function renderSessionRow(r,subj){
    const tag=subj==="cn"?`<span class="pcTag cn">语文</span>`:`<span class="pcTag en">英语</span>`;
    return `<div class="pcRow">
      <div class="pcRowTop">
        <div class="pcRowTitle">${tag}<span>${escHtml(r.title)}</span></div>
        <span class="pcScore ${r.acc>=80?"ok":"bad"}">${r.right}/${r.total} (${r.acc}%)</span>
      </div>
      <div class="pcRowMeta">${escHtml(r.date)} ${escHtml(r.time)} · 用时 ${r.sec}s</div>
      ${r.wrongs&&r.wrongs.length?`<div class="pcWrong">错项：${r.wrongs.map(escHtml).join("；")}</div>`:""}
    </div>`;
  }

  function paintParentContent(){
    const slot=$("#pcContent");if(!slot)return;
    const d=parentData(),health=backupHealth();
    const cnRow=cloudCache.cn,enRow=cloudCache.en;
    const cnP=cnRow&&cnRow.payload,enP=enRow&&enRow.payload;

    if(parentTab==="tools"){
      const isParentDev=getDeviceRole()==="parent";
      slot.innerHTML=`
        <div class="pcCard" style="margin-bottom:14px">
          <div class="pcCardHead"><h3>🛡️ 本机设备身份（防数据混淆）</h3><span class="pcTime">${isParentDev?"家长设备 · 只看不传":"孩子设备 · 自动上传"}</span></div>
          <p style="font-size:12.5px;color:#766484;line-height:1.6;margin:0 0 12px">
            ${isParentDev
              ?"当前设备已设为<b>家长查看设备</b>：你在这台手机/电脑上试玩刷题<b>不会上传到云端</b>，云端只保留孩子在自己设备上的真实记录。"
              :"当前设备为<b>孩子学习设备</b>：每次刷完一轮会自动上传云端。如果这是家长自己的设备，请切换为「家长查看设备」。"}
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
            <button class="parentBtn ${isParentDev?"":"ghost"}" id="btnRoleParent">🛡️ 设为家长设备（不上传）</button>
            <button class="parentBtn ${isParentDev?"ghost":""}" id="btnRoleChild">👧 设为孩子设备（上传）</button>
          </div>
          <button class="pcLinkBtn" id="btnClearCloud" style="color:#c04c5c;border-color:#f3cfd6;background:#fff5f7">🧹 清空云端测试记录（从零开始记录孩子数据）</button>
          <div id="clearCloudMsg" style="font-size:12px;color:#8b7f92;text-align:center;margin-top:6px"></div>
        </div>
        <div class="pcCard" style="margin-bottom:14px">
          <div class="pcCardHead"><h3>🪙 共享奖励钱包</h3><span class="pcTime">三科互通</span></div>
          <div class="walletAdmin" style="margin-top:0">
            <div class="walletNums"><small>当前余额</small><br><b>🪙 ${d.wallet.coins||0}　🎟️ ${d.wallet.tickets||0}</b></div>
            <div class="walletButtons"><button data-coin="10">+10币</button><button data-coin="50">+50币</button><button data-coin="-10">−10币</button><button data-ticket="1">+1券</button></div>
          </div>
        </div>
        <div class="pcCard">
          <div class="pcCardHead"><h3>🛟 本机数据备份与恢复</h3><span class="pcTime">${health.last?(health.days===0?"今日已备份":`${health.days}天前备份`):"未备份"}</span></div>
          <div class="backupActions" style="margin-top:0"><button class="parentBtn" id="downloadBackup">保存备份文件</button><button class="parentBtn ghost" id="copyBackup">复制备份码</button><button class="parentBtn ghost" id="openRestore">恢复备份</button></div>
          <div class="restoreBox" id="restoreBox" hidden><label class="backupFile">选择备份文件<input id="restoreFile" type="file" accept="application/json,.json"></label><span>或粘贴备份码</span><textarea id="restoreCode" placeholder="粘贴三科备份码" autocomplete="off"></textarea><button class="parentBtn" id="restoreNow">确认恢复</button><small id="restoreMsg"></small></div>
        </div>`;
      $("#btnRoleParent").onclick=()=>{localStorage.setItem(ROLE_KEY,"parent");renderParent()};
      $("#btnRoleChild").onclick=()=>{localStorage.setItem(ROLE_KEY,"child");renderParent()};
      $("#btnClearCloud").onclick=async()=>{
        const msg=$("#clearCloudMsg");msg.textContent="正在清空云端记录…";
        try{
          const code=getSyncCode();
          const empty={today:{date:todayStr(),total:0,right:0,rounds:0},summary:{total:0,right:0,rounds:0},recentSessions:[],wrongWords:[],wrongCount:0,wrongMastered:0,wrongTotal:36,readGuides:0};
          await Promise.all(["cn","en"].map(sub=>fetch(`${CLOUD_URL}?on_conflict=family_code,subject`,{
            method:"POST",headers:{"apikey":CLOUD_KEY,"Content-Type":"application/json","Prefer":"resolution=merge-duplicates"},
            body:JSON.stringify({family_code:code,subject:sub,payload:empty,updated_at:new Date().toISOString()})
          })));
          cloudCache.loaded=false;msg.textContent="已清空云端旧测试数据，孩子下次练习将从零记录！";
          fetchCloudAll();
        }catch(_){msg.textContent="清空失败，请检查网络重试"}
      };
      slot.querySelectorAll("[data-coin]").forEach(b=>b.onclick=()=>adjustWallet(Number(b.dataset.coin),0));
      slot.querySelectorAll("[data-ticket]").forEach(b=>b.onclick=()=>adjustWallet(0,Number(b.dataset.ticket)));
      $("#downloadBackup").onclick=downloadBackup;$("#copyBackup").onclick=copyBackup;
      $("#openRestore").onclick=()=>{$("#restoreBox").hidden=!$("#restoreBox").hidden};
      $("#restoreFile").onchange=e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{$("#restoreCode").value=backupCode(String(r.result||""));$("#restoreMsg").textContent="备份文件已读取，点击确认恢复"};r.readAsText(f)};
      $("#restoreNow").onclick=async()=>{const msg=$("#restoreMsg"),code=$("#restoreCode").value.trim();if(!code){msg.textContent="请先选择备份文件或粘贴备份码";return}msg.textContent="正在检查备份……";if(await restoreAnyBackup(code)){msg.textContent="恢复成功，重新打开各学科即可看到进度";paint()}else msg.textContent="备份码不完整或已损坏，请重新复制"};
      return;
    }

    if(cloudCache.loading&&!cloudCache.loaded){
      slot.innerHTML=`<div class="pcCard"><div class="pcEmpty">正在从云端同步孩子最新学习数据…</div></div>`;return;
    }
    if(cloudCache.error){
      slot.innerHTML=`<div class="pcCard"><div class="pcEmpty" style="color:#c04c5c">云端连接失败，请点右上角「刷新」重试</div></div>`;return;
    }

    if(parentTab==="overview"){
      const cnTd=cnP&&cnP.today&&cnP.today.date===todayStr()?cnP.today:{total:0,right:0};
      const enTd=enP&&enP.today&&enP.today.date===todayStr()?enP.today:{total:0,right:0};
      const cnAcc=cnTd.total?Math.round(cnTd.right/cnTd.total*100)+"%":"--";
      const enAcc=enTd.total?Math.round(enTd.right/enTd.total*100)+"%":"--";
      const merged=[
        ...((cnP&&cnP.recentSessions)||[]).map(r=>({...r,_s:"cn"})),
        ...((enP&&enP.recentSessions)||[]).map(r=>({...r,_s:"en"}))
      ].sort((a,b)=>`${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)).slice(0,8);

      slot.innerHTML=`
        <div class="pcGrid2">
          <div class="pcCard">
            <div class="pcCardHead"><h3>📘 语文提分营</h3><span class="pcTime">${fmtTime(cnRow&&cnRow.updated_at)}</span></div>
            <div class="pcBigRow"><span class="pcBig">${cnTd.total} 题</span><span class="pcBigSub">今日正确率 ${cnAcc}</span></div>
            <div class="pcRowMeta" style="margin-bottom:10px">错题已攻克 ${cnP?`${cnP.wrongMastered||0}/${cnP.wrongTotal||36}`:"--"} · 累计 ${cnP&&cnP.summary?cnP.summary.total:0} 题</div>
            <button class="pcLinkBtn" data-goto="cn">查看语文详细学情 →</button>
          </div>
          <div class="pcCard">
            <div class="pcCardHead"><h3>🏰 英语单词 PK</h3><span class="pcTime">${fmtTime(enRow&&enRow.updated_at)}</span></div>
            <div class="pcBigRow"><span class="pcBig">${enTd.total} 词</span><span class="pcBigSub">今日正确率 ${enAcc}</span></div>
            <div class="pcRowMeta" style="margin-bottom:10px">当前教材 ${escHtml(enP&&enP.book||"四上")} · 待清错词 ${enP?enP.wrongCount||0:0} 个</div>
            <button class="pcLinkBtn" data-goto="en">查看英语详细学情 →</button>
          </div>
        </div>
        <div class="pcCard">
          <div class="pcCardHead"><h3>📋 最近练习记录</h3><span class="pcTime">语文 + 英语按时间合并</span></div>
          ${merged.length?`<div class="pcList">${merged.map(r=>renderSessionRow(r,r._s)).join("")}</div>`:`<div class="pcEmpty">云端暂无记录，孩子完成任意一轮练习后会自动同步到这里</div>`}
        </div>`;
      slot.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>{parentTab=b.dataset.goto;renderParent()});
      return;
    }

    if(parentTab==="cn"){
      if(!cnP){slot.innerHTML=`<div class="pcCard"><div class="pcEmpty">语文暂无云端记录（孩子在自己设备完成一轮语文练习后自动同步）</div></div>`;return;}
      const td=cnP.today&&cnP.today.date===todayStr()?cnP.today:{total:0,right:0};
      const acc=td.total?Math.round(td.right/td.total*100)+"%":"--";
      const dims=cnP.dims||[];
      const recs=(cnP.recentSessions||[]).slice(0,12);
      slot.innerHTML=`
        <div class="pcCard" style="margin-bottom:14px">
          <div class="pcCardHead"><h3>📘 语文核心指标</h3><span class="pcTime">更新于 ${fmtTime(cnRow.updated_at)}</span></div>
          <div class="pcKpi4">
            <div class="pcKpi"><b>${td.total} 题</b><span>今日刷题</span></div>
            <div class="pcKpi"><b>${acc}</b><span>今日正确率</span></div>
            <div class="pcKpi"><b>${cnP.wrongMastered||0}/${cnP.wrongTotal||36}</b><span>错题攻克</span></div>
            <div class="pcKpi"><b>${cnP.readGuides||0} 讲</b><span>已读讲义</span></div>
          </div>
          ${dims.map(x=>`<div class="pcBarWrap"><div class="pcBarHead"><span>${escHtml(x.name)}</span><span>${x.score}%（剩${x.pending}错题）</span></div><div class="pcBar"><i style="width:${x.score}%"></i></div></div>`).join("")}
        </div>
        <div class="pcCard">
          <div class="pcCardHead"><h3>📋 语文练习明细</h3><span class="pcTime">最近 ${recs.length} 轮</span></div>
          ${recs.length?`<div class="pcList">${recs.map(r=>renderSessionRow(r,"cn")).join("")}</div>`:`<div class="pcEmpty">暂无明细</div>`}
        </div>`;
      return;
    }

    if(parentTab==="en"){
      if(!enP){slot.innerHTML=`<div class="pcCard"><div class="pcEmpty">英语暂无云端记录（孩子在自己设备完成一轮单词 PK 后自动同步）</div></div>`;return;}
      const td=enP.today&&enP.today.date===todayStr()?enP.today:{total:0,right:0};
      const acc=td.total?Math.round(td.right/td.total*100)+"%":"--";
      const words=enP.wrongWords||[];
      const recs=(enP.recentSessions||[]).slice(0,12);
      slot.innerHTML=`
        <div class="pcCard" style="margin-bottom:14px">
          <div class="pcCardHead"><h3>🏰 英语核心指标</h3><span class="pcTime">更新于 ${fmtTime(enRow.updated_at)}</span></div>
          <div class="pcKpi4">
            <div class="pcKpi"><b>${td.total} 词</b><span>今日刷词</span></div>
            <div class="pcKpi"><b>${acc}</b><span>今日正确率</span></div>
            <div class="pcKpi"><b>${escHtml(enP.book||"四上")}</b><span>当前教材</span></div>
            <div class="pcKpi"><b>${enP.wrongCount||0} 词</b><span>待清错词</span></div>
          </div>
          ${words.length?`<div style="font-size:12.5px;font-weight:800;color:#4a3c59;margin-bottom:7px">待巩固错词</div><div class="pcWordWrap">${words.map(w=>`<span class="pcWordChip">${escHtml(w)}</span>`).join("")}</div>`:`<div style="font-size:12.5px;color:#36843d;font-weight:700">🎉 当前没有待巩固错词</div>`}
        </div>
        <div class="pcCard">
          <div class="pcCardHead"><h3>📋 英语练习明细</h3><span class="pcTime">最近 ${recs.length} 轮</span></div>
          ${recs.length?`<div class="pcList">${recs.map(r=>renderSessionRow(r,"en")).join("")}</div>`:`<div class="pcEmpty">暂无明细</div>`}
        </div>`;
    }
  }

  function renderParent(){
    const body=$("#parentBody");
    if(!parentOK){body.innerHTML=`<div class="parentGate"><div style="font-size:38px">🔐</div><h2>家长验证</h2><p style="color:#8b7f92;font-size:13px;line-height:1.7">验证一次后，本次浏览器会话内往返三科不再重复输入。</p><input id="parentPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"><button class="parentBtn" id="parentGo">进入家长中心</button><div id="parentMsg" style="color:#c06f82;font-size:12px;margin-top:10px"></div></div>`;const go=()=>{if($("#parentPin").value==="223826"){parentOK=true;sessionStorage.setItem(PARENT_AUTH_KEY,"1");if(!localStorage.getItem(ROLE_KEY))localStorage.setItem(ROLE_KEY,"parent");renderParent()}else $("#parentMsg").textContent="密码不正确"};$("#parentGo").onclick=go;$("#parentPin").onkeydown=e=>{if(e.key==="Enter")go()};return;}
    const roleText=getDeviceRole()==="parent"?"🛡️ 本机已设为家长设备（试玩不上传）":"👧 本机为孩子设备（自动上传）";
    body.innerHTML=`
      <div class="pcTop">
        <div>
          <b style="font-size:17px;color:#3d2f4d">☁️ 孩子实时学情看板</b>
          <div class="pcTopMeta">家庭码 <b>${escHtml(getSyncCode())}</b> · ${roleText}</div>
        </div>
        <button class="parentBtn" id="refreshCloudBtn" style="padding:9px 14px;font-size:13px">🔄 刷新</button>
      </div>
      <div class="pcSeg">
        <button class="${parentTab==="overview"?"on":""}" data-pt="overview">今日总览</button>
        <button class="${parentTab==="cn"?"on":""}" data-pt="cn">语文明细</button>
        <button class="${parentTab==="en"?"on":""}" data-pt="en">英语明细</button>
        <button class="${parentTab==="tools"?"on":""}" data-pt="tools">奖励与备份</button>
      </div>
      <div id="pcContent"></div>`;
    $("#refreshCloudBtn").onclick=fetchCloudAll;
    body.querySelectorAll("[data-pt]").forEach(b=>b.onclick=()=>{parentTab=b.dataset.pt;renderParent()});
    paintParentContent();
    if(!cloudCache.loaded&&!cloudCache.loading&&typeof fetch==="function")fetchCloudAll();
  }
  function adjustWallet(coins,tickets){const w=read("sharedWallet_v1",{coins:0,tickets:0});w.coins=Math.max(0,(Number(w.coins)||0)+coins);w.tickets=Math.max(0,(Number(w.tickets)||0)+tickets);localStorage.setItem("sharedWallet_v1",JSON.stringify(w));paint();renderParent();}
  function markBackedUp(){localStorage.setItem(BACKUP_AT_KEY,String(Date.now()))}
  function downloadBackup(){const raw=makeBackup(),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([raw],{type:"application/json"}));a.download=`三科学习备份-${todayStr()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);markBackedUp();renderParent()}
  async function copyBackup(){const code=await compactBackupCode(makeBackup()),done=()=>{markBackedUp();renderParent()};if(navigator.clipboard?.writeText)navigator.clipboard.writeText(code).then(done).catch(()=>fallbackCopy(code,done));else fallbackCopy(code,done)}
  function fallbackCopy(code,done){const t=document.createElement("textarea");t.value=code;t.style.position="fixed";t.style.opacity="0";document.body.appendChild(t);t.select();try{document.execCommand("copy");done()}catch(e){}t.remove()}
  function saveReportImage(){const d=parentData(),c=document.createElement("canvas");c.width=1200;c.height=1500;const x=c.getContext("2d"),line=(t,y,size=32,color="#493f55",bold=false)=>{x.fillStyle=color;x.font=`${bold?"700 ":""}${size}px PingFang SC, sans-serif`;x.fillText(t,90,y)};const g=x.createLinearGradient(0,0,1200,1500);g.addColorStop(0,"#fff8f5");g.addColorStop(1,"#eee9ff");x.fillStyle=g;x.fillRect(0,0,c.width,c.height);line("我的学习星球 · 三科学习报告",100,44,"#493f55",true);line(`生成日期 ${todayStr()}`,150,24,"#8b7f92");let y=250;d.subjects.forEach(s=>{x.fillStyle="rgba(255,255,255,.78)";x.beginPath();x.roundRect(70,y-55,1060,250,28);x.fill();line(`${s.icon} ${s.name}`,y,34,"#695675",true);line(`今天 ${fmt(s.today)}　最近7天 ${fmt(s.week)}`,y+55,28);line(s.main,y+110,26,"#765f7d");line(s.extra,y+155,24,"#8b7f92");y+=285});line(`共享钱包　金币 ${d.wallet.coins||0}　转盘券 ${d.wallet.tickets||0}`,y+20,30,"#8a682f",true);line("不比较，不催进度；看见兴趣，也看见一点点积累。",y+90,26,"#8b7f92");const url=c.toDataURL("image/png");const a=document.createElement("a");a.href=url;a.download=`三科学习报告-${todayStr()}.png`;a.click();}
  const h = new Date().getHours();
  $("#greeting").textContent = h < 11 ? "早上好，今天想发现什么？" : h < 18 ? "欢迎回来，选个喜欢的冒险吧" : "晚上好，来玩一小会儿吧";
  $("#refreshBtn").onclick = paint;
  $("#parentEntry").onclick=()=>{$("#parentOverlay").classList.add("on");renderParent()};
  $("#parentBody").addEventListener("click",e=>{const b=e.target.closest("[data-design-minutes]");if(!b)return;const en=read("magicEnglish_v1",{});en.designMinutes=Number(b.dataset.designMinutes);localStorage.setItem("magicEnglish_v1",JSON.stringify(en));renderParent()});
  $("#parentClose").onclick=()=>$("#parentOverlay").classList.remove("on");
  if(new URLSearchParams(location.search).get("parent")==="1"){$("#parentOverlay").classList.add("on");renderParent();}
  document.querySelectorAll(".portal").forEach(portal => portal.addEventListener("click", () => {
    $("#openingText").textContent = portal.dataset.opening || "正在打开冒险";
    $("#openingMask").classList.add("on");
  }));
  window.addEventListener("pageshow", () => $("#openingMask").classList.remove("on"));
  window.addEventListener("storage", paint);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
  paint();
  if (navigator.serviceWorker) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  window.learningHub = { snapshot, paint, todayStr, journeyData, makeBackup, backupCode, compactBackupCode, restoreBackup, restoreAnyBackup };
}());
