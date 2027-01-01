const $=s=>document.querySelector(s);
const defaultGoals=["Run 10–15 miles per week","Strength train 3–4 times per week","Complete graduate applications","Grow Twitch and YouTube"];
const defaultTasks=["Run or complete planned workout","Work on graduate applications","Create or edit a content clip"];
let goals=JSON.parse(localStorage.getItem("KAIROGoals")||"null")||defaultGoals;
let tasks=JSON.parse(localStorage.getItem("KAIROTasks")||"null")||defaultTasks.map(t=>({text:t,done:false}));
function save(){localStorage.setItem("KAIROGoals",JSON.stringify(goals));localStorage.setItem("KAIROTasks",JSON.stringify(tasks))}
function render(){ $("#goalList").innerHTML=goals.map((g,i)=>`<div class="goal">${esc(g)}<div class="goal-line"><i style="width:${[35,60,20,45][i%4]}%"></i></div></div>`).join("")||'<p class="note">No goals added.</p>'; $("#taskList").innerHTML=tasks.map((t,i)=>`<div class="task"><label><input type="checkbox" data-task="${i}" ${t.done?"checked":""}><span style="${t.done?"text-decoration:line-through;opacity:.55":""}">${esc(t.text)}</span></label></div>`).join("")||'<p class="note">No directives added.</p>'}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#addGoal").onclick=()=>{let v=$("#goalInput").value.trim();if(v){goals.push(v);$("#goalInput").value="";save();render()}};
$("#addTask").onclick=()=>{let v=$("#taskInput").value.trim();if(v){tasks.push({text:v,done:false});$("#taskInput").value="";save();render()}};
$("#taskList").addEventListener("change",e=>{if(e.target.dataset.task!==undefined){tasks[+e.target.dataset.task].done=e.target.checked;save();render()}});
$("#nav").addEventListener("click",e=>{let b=e.target.closest("button[data-tab]");if(!b)return;document.querySelectorAll(".nav button").forEach(x=>x.classList.toggle("active",x===b));let tab=b.dataset.tab;$("#assistantHint").textContent=tab==="HOME"?"LOCAL INTERFACE READY — AI BRAIN NOT YET CONNECTED":`${tab} MODULE SELECTED — CONNECTIVITY PENDING`;});
document.querySelectorAll(".quick-links button").forEach(b=>b.onclick=()=>{document.querySelector(`.nav button[data-tab="${b.dataset.tab}"]`).click()});
function say(text) {
  window.speechSynthesis.cancel();

  const message = new SpeechSynthesisUtterance(
    "My Lord, " + text
  );

  function setFemaleVoice() {
    const voices = window.speechSynthesis.getVoices();

    const preferredVoice = voices.find(voice =>
        /samantha|ava|zira|aria|jenny|victoria|allison/i.test(voice.name)
    );

    if (preferredVoice) {
        message.voice = preferredVoice;
    }
}

setFemaleVoice();
window.speechSynthesis.onvoiceschanged = setFemaleVoice;

  message.lang = "en-US";
  message.rate = 0.95;
  message.pitch = 1.05;
  message.volume = 1;

  window.speechSynthesis.speak(message);
}
function addMessage(who,msg){
  let d = document.createElement("div");
  d.className = "message " + who;

  let speaker = (who.toLowerCase() === "Kairo" || who.toLowerCase() === "kairo")
    ? "KAIRO"
    : "YOU";

  d.innerHTML = `<b>${speaker}:</b> ${esc(msg)}`;

  $("#chat").append(d);
  $("#chat").scrollTop = $("#chat").scrollHeight;
}
function send(){let v=$("#messageInput").value.trim();if(!v)return;addMessage("you",v);$("#messageInput").value="";let reply="I received your command. My AI brain is not connected yet. This interface is currently running in local demo mode.";addMessage("Kairo",reply)}
$("#sendBtn").onclick=send;$("#messageInput").addEventListener("keydown",e=>{if(e.key==="Enter")send()});
let rec;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){rec=new SR();rec.lang="en-US";rec.onstart=()=>{$("#voiceStatus").textContent="LISTENING";$("#micBtn").textContent="⏺"};rec.onend=()=>{$("#voiceStatus").textContent="STANDBY";$("#micBtn").textContent="🎙"};rec.onresult=e=>{$("#messageInput").value=e.results[0][0].transcript;send()};$("#micBtn").onclick=()=>rec.start()}else{$("#micBtn").onclick=()=>addMessage("Kairo","Voice recognition is not available in this browser. You can still type commands.");}
function tick(){let d=new Date();$("#clock").textContent=d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});$("#date").textContent=d.toLocaleDateString([], {weekday:"short",month:"short",day:"numeric",year:"numeric"}).toUpperCase()}tick();setInterval(tick,30000);render();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
