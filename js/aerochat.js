(()=>{"use strict";
function init(){
const API="https://aerohost-api.dirgcel26.workers.dev";
const TOKEN_KEY="aerohost_account_token";
const launcher=document.getElementById("aerochat-launcher");
const panel=document.getElementById("aerochat-panel");
const closeButton=document.getElementById("aerochat-close");
const expandButton=document.getElementById("aerochat-expand");
const form=document.getElementById("aerochat-form");
const input=document.getElementById("aerochat-input");
const send=document.getElementById("aerochat-send");
const messages=document.getElementById("aerochat-messages");
const status=document.getElementById("aerochat-status");
if(!launcher||!panel||!closeButton||!expandButton||!form||!input||!send||!messages||!status){console.error("AeroChat: required dashboard elements are missing.");return;}
let timer=null,lastId=0,loading=false;
function token(){try{return localStorage.getItem(TOKEN_KEY)||""}catch(_){return""}}
function setStatus(value,error=false){status.textContent=value;status.classList.toggle("error",error)}
async function api(path,options={}){const t=token();if(!t)throw new Error("Sign in to AeroHost to use AeroChat.");const response=await fetch(API+path,{...options,headers:{"Content-Type":"application/json","Authorization":"Bearer "+t,...(options.headers||{})}});let data={};try{data=await response.json()}catch(_){}if(!response.ok)throw new Error(data.error||"AeroChat request failed.");return data}
function addMessage(item){if(document.querySelector('[data-chat-id="'+item.id+'"]'))return;const placeholder=messages.querySelector(".aerochat-state");if(placeholder)placeholder.remove();const node=document.createElement("article");node.className="aerochat-message"+(item.isMine?" mine":"");node.dataset.chatId=String(item.id);const head=document.createElement("div");head.className="aerochat-message-head";const name=document.createElement("strong");name.textContent=item.username;const time=document.createElement("time");time.textContent=new Date(item.createdAt*1000).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});const body=document.createElement("p");body.textContent=item.message;head.append(name,time);node.append(head,body);messages.append(node);lastId=Math.max(lastId,Number(item.id)||0)}
async function load(){if(loading||!token())return;loading=true;try{const data=await api("/api/chat/messages?channel=general&after="+lastId);if(Array.isArray(data.messages)){if(!lastId&&data.messages.length===0)messages.innerHTML='<p class="aerochat-state">It\'s quiet here. Start the conversation!</p>';for(const item of data.messages)addMessage(item);messages.scrollTop=messages.scrollHeight}input.disabled=false;send.disabled=false;setStatus("Connected as "+(data.username||"AeroHost member"));}catch(error){setStatus(error.message,true);input.disabled=true;send.disabled=true}finally{loading=false}}
function openChat(){panel.hidden=false;panel.style.display="flex";launcher.setAttribute("aria-expanded","true");load();if(timer)clearInterval(timer);timer=setInterval(load,5000)}
const pageNav=document.querySelector('[data-view="aerochat"]');
if(pageNav){pageNav.addEventListener("click",()=>{panel.hidden=false;panel.style.display="flex";panel.classList.add("page-mode");launcher.setAttribute("aria-expanded","false");load();if(timer)clearInterval(timer);timer=setInterval(load,5000);});}

function closeChat(){panel.hidden=true;panel.style.display="none";panel.classList.remove("expanded");launcher.setAttribute("aria-expanded","false");if(timer){clearInterval(timer);timer=null}}
launcher.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();if(panel.hidden||panel.style.display==="none")openChat();else closeChat()});
closeButton.addEventListener("click",closeChat);
expandButton.addEventListener("click",()=>{panel.classList.toggle("expanded");expandButton.textContent=panel.classList.contains("expanded")?"⤢":"⛶"});
form.addEventListener("submit",async event=>{event.preventDefault();const message=input.value.trim();if(!message||message.length>1000)return;send.disabled=true;try{const data=await api("/api/chat/messages",{method:"POST",body:JSON.stringify({channel:"general",message})});if(data.message)addMessage(data.message);input.value="";messages.scrollTop=messages.scrollHeight;setStatus("Message sent");}catch(error){setStatus(error.message,true)}finally{send.disabled=false;input.focus()}});
input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit()}});
if(!token())setStatus("Sign in to AeroHost to join #general.");
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!panel.hidden)load()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();