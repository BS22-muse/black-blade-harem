/* STEP8 桌機模式（2026-12-30，腳本批次）：16:9 桌機判定、提示列、全螢幕、手把->既有鍵位合成事件。
   不改數值/冷卻/存檔key/CRC32；手把僅在連接時 rAF 輪詢（低耗能），未連接零輪詢。 */
(function(){
"use strict";
var mq = window.matchMedia("(hover:hover) and (pointer:fine)");
function isShell(){ return !!(window.__TAURI__ || window.__TAURI_INTERNALS__ || /Electron/.test(navigator.userAgent)); }
function applyDesktop(){
  var on = isShell() || (mq.matches && window.innerWidth >= 1024) || /[?&]desktop=1/.test(location.search);
  document.body.classList.toggle("desktopStep8", on);
  return on;
}
var hint = document.createElement("div");
hint.id = "desktopHintStep8"; hint.setAttribute("role","note"); hint.setAttribute("aria-label","桌機操作提示");
hint.innerHTML = '<span class="hintBody"><b>WASD</b> 移動 <b>Space/J</b> 普攻 <b>Y</b> 劍技一 <b>R</b> 劍技二 '+
  '<b>T</b> 奧義 <b>Q</b> 換位 <b>E</b> 互動 <b>F</b> 閃避 <b>Shift</b> 疾跑 <b>1–4</b> 道具 <b>C/Esc</b> 選單 '+
  '滑鼠左鍵普攻・右鍵劍技一 <span id="padStateStep8">手把：未連接</span></span>'+
  '<button id="fsBtnStep8" type="button" title="全螢幕（Alt+Enter）">⛶ 全螢幕</button>'+
  '<button id="hintBtnStep8" type="button" title="收合/展開提示">提示</button>';
document.body.appendChild(hint);
try{ if(localStorage.getItem("bbh_desktop_hint_step8")==="0") document.body.classList.add("hintOffStep8"); }catch(e){}
document.getElementById("hintBtnStep8").addEventListener("click",function(){
  var off=document.body.classList.toggle("hintOffStep8");
  try{localStorage.setItem("bbh_desktop_hint_step8",off?"0":"1");}catch(e){}
});
function toggleFs(){
  if(document.fullscreenElement){ document.exitFullscreen&&document.exitFullscreen(); }
  else if(document.documentElement.requestFullscreen){ document.documentElement.requestFullscreen(); }
}
document.getElementById("fsBtnStep8").addEventListener("click",toggleFs);
window.addEventListener("keydown",function(e){
  if(e.altKey && e.key==="Enter"){ e.preventDefault(); toggleFs(); }
});
var rzT=null;
window.addEventListener("resize",function(){ /* 視窗縮放：重判桌機模式，canvas 由引擎 resize 接手 */
  clearTimeout(rzT); rzT=setTimeout(applyDesktop,120);
});
if(mq.addEventListener) mq.addEventListener("change",applyDesktop);
applyDesktop();

/* ---- 手把：合成既有鍵盤事件（不新增遊戲邏輯） ---- */
var padState=document.getElementById("padStateStep8");
var prevBtn=[], prevAxis={w:false,a:false,s:false,d:false}, rafId=null;
var BTN={0:[" ","Space"],1:["f","KeyF"],2:["y","KeyY"],3:["r","KeyR"],4:["q","KeyQ"],5:["t","KeyT"],
         6:["Shift","ShiftLeft"],7:[" ","Space"],8:["c","KeyC"],9:["Escape","Escape"],
         12:["ArrowUp","ArrowUp"],13:["ArrowDown","ArrowDown"],14:["ArrowLeft","ArrowLeft"],15:["ArrowRight","ArrowRight"]};
function sendKey(key,code,down){
  window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{key:key,code:code,bubbles:true,cancelable:true}));
}
function pollPad(){
  rafId=requestAnimationFrame(pollPad);
  var pads=navigator.getGamepads?navigator.getGamepads():[], gp=null;
  for(var i=0;i<pads.length;i++){ if(pads[i]&&pads[i].connected){ gp=pads[i]; break; } }
  if(!gp){ stopPad(); return; }
  var ax=gp.axes[0]||0, ay=gp.axes[1]||0, DZ=0.35;
  var cur={w:ay<-DZ,s:ay>DZ,a:ax<-DZ,d:ax>DZ};
  for(var k in cur){ if(cur[k]!==prevAxis[k]){ sendKey(k,"Key"+k.toUpperCase(),cur[k]); prevAxis[k]=cur[k]; } }
  for(var b in BTN){
    var pressed=!!(gp.buttons[b]&&gp.buttons[b].pressed);
    if(pressed!==!!prevBtn[b]){ sendKey(BTN[b][0],BTN[b][1],pressed); prevBtn[b]=pressed; }
  }
}
function startPad(){ if(rafId===null){ padState.textContent="手把：已連接（左搖桿移動 A普攻 B閃避 X劍技一 Y劍技二 LB換位 RB奧義 LT疾跑 RT普攻 Start選單）"; padState.className="padOn"; pollPad(); } }
function stopPad(){
  if(rafId!==null){ cancelAnimationFrame(rafId); rafId=null; }
  for(var k in prevAxis){ if(prevAxis[k]) sendKey(k,"Key"+k.toUpperCase(),false); prevAxis[k]=false; }
  prevBtn=[]; padState.textContent="手把：未連接"; padState.className="";
}
window.addEventListener("gamepadconnected",startPad);
window.addEventListener("gamepaddisconnected",stopPad);
window.__desktopStep8={applyDesktop:applyDesktop,toggleFs:toggleFs,btnMap:BTN};
})();
