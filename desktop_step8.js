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
hint.innerHTML = '<button id="fsBtnStep8" type="button" title="全螢幕（Alt+Enter）">⛶ 全螢幕</button>'; /* 3-2 去掉下方鍵盤提示排，保留全螢幕按鈕 */
document.body.appendChild(hint);
/* 3-2 提示排已移除，無收合按鈕 */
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
function startPad(){ if(rafId===null){ if(padState) padState.textContent="手把：已連接（左搖桿移動 A普攻 B閃避 X劍技一 Y劍技二 LB換位 RB奧義 LT疾跑 RT普攻 Start選單）"; if(padState) padState.className="padOn"; pollPad(); } }
function stopPad(){
  if(rafId!==null){ cancelAnimationFrame(rafId); rafId=null; }
  for(var k in prevAxis){ if(prevAxis[k]) sendKey(k,"Key"+k.toUpperCase(),false); prevAxis[k]=false; }
  prevBtn=[]; if(padState){ padState.textContent="手把：未連接"; padState.className=""; }
}
window.addEventListener("gamepadconnected",startPad);
window.addEventListener("gamepaddisconnected",stopPad);
window.__desktopStep8={applyDesktop:applyDesktop,toggleFs:toggleFs,btnMap:BTN};
})();
