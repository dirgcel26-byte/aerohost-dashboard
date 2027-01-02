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
const attachButton=document.getElementById("aerochat-attach");
const attachMenu=document.getElementById("aerochat-attach-menu");
const imageFile=document.getElementById("aerochat-image-file");
const anyFile=document.getElementById("aerochat-any-file");
const emojiButton=document.getElementById("aerochat-emoji-button");
const composeEmojiPicker=document.getElementById("aerochat-compose-emoji-picker");
const messages=document.getElementById("aerochat-messages");
const status=document.getElementById("aerochat-status");
const dmList=document.getElementById("aerochat-dm-list");
const dmAdd=document.getElementById("aerochat-dm-add");
const roomTitle=document.getElementById("aerochat-room-title");
if(!launcher||!panel||!closeButton||!expandButton||!form||!input||!send||!messages||!status){console.error("AeroChat: required dashboard elements are missing.");return;}
let timer=null,lastId=0,loading=false,customEmojis=[],emojiLoaded=false,currentUsername="",activeDm=null;
const reactionChoices=["👍","❤️","😂","🎉","☁️","🔥"];
function token(){try{return localStorage.getItem(TOKEN_KEY)||""}catch(_){return""}}
function setStatus(value,error=false){status.textContent=value;status.classList.toggle("error",error)}
async function api(path,options={}){const t=token();if(!t)throw new Error("Sign in to AeroHost to use AeroChat.");const response=await fetch(API+path,{...options,headers:{"Content-Type":"application/json","Authorization":"Bearer "+t,...(options.headers||{})}});let data={};try{data=await response.json()}catch(_){}if(!response.ok)throw new Error(data.error||"AeroChat request failed.");return data}
function makeButton(text,className,title,handler){const button=document.createElement("button");button.type="button";button.className=className;button.textContent=text;button.title=title||text;button.addEventListener("click",handler);return button}
function renderReactions(container,reactions,messageId){
container.replaceChildren();
(reactions||[]).forEach(reaction=>{
const button=makeButton(reaction.emoji+" "+reaction.count,"aerochat-reaction"+(reaction.mine?" is-mine":""),reaction.emoji+" reaction",async()=>{
button.disabled=true;
try{const data=await api("/api/chat/reactions",{method:"POST",body:JSON.stringify({messageId,emoji:reaction.emoji})});renderReactions(container,data.reactions,messageId)}
catch(error){setStatus(error.message,true)}finally{button.disabled=false}
});
container.append(button);
});
}
async function loadReactions(node,item){
const target=node.querySelector(".aerochat-reactions");
if(!target)return;
try{const data=await api("/api/chat/reactions?messageId="+encodeURIComponent(item.id));renderReactions(target,data.reactions,item.id)}
catch(error){console.warn("AeroChat reactions unavailable:",error.message)}
}
function addMessage(item){
const existingNode=messages.querySelector('[data-chat-id="'+item.id+'"]');
if(existingNode){
const existingAvatar=existingNode.querySelector(".aerochat-avatar");
if(existingAvatar){
existingAvatar.dataset.theme=item.avatarTheme==="classic"?"classic":"driggycloud";
existingAvatar.replaceChildren();
if(item.avatarDataUrl){const img=document.createElement("img");img.src=item.avatarDataUrl;img.alt="";existingAvatar.append(img)}
else existingAvatar.textContent=item.avatarEmoji||String(item.username||"?").slice(0,1).toUpperCase();
}
if(item.isDeleted&&!existingNode.classList.contains("deleted")){
existingNode.classList.add("deleted");
const existingBody=existingNode.querySelector(".aerochat-message-text");
if(existingBody)existingBody.textContent="This message was deleted.";
existingNode.querySelector(".aerochat-message-actions")?.remove();
}
return;
}
const placeholder=messages.querySelector(".aerochat-state");if(placeholder)placeholder.remove();
const node=document.createElement("article");node.className="aerochat-message"+(item.isMine?" mine":"")+(item.isDeleted?" deleted":"");node.dataset.chatId=String(item.id);
const avatarLink=document.createElement("a");avatarLink.className="aerochat-avatar-link";avatarLink.href="user.html?username="+encodeURIComponent(item.username);avatarLink.title="View @"+item.username+"'s profile";
const avatar=document.createElement("span");avatar.className="aerochat-avatar";avatar.dataset.theme=item.avatarTheme==="classic"?"classic":"driggycloud";
if(item.avatarDataUrl){const img=document.createElement("img");img.src=item.avatarDataUrl;img.alt="";avatar.append(img)}else avatar.textContent=item.avatarEmoji||String(item.username||"?").slice(0,1).toUpperCase();
avatarLink.append(avatar);
const content=document.createElement("div");content.className="aerochat-message-content";
const head=document.createElement("div");head.className="aerochat-message-head";
const nameLink=document.createElement("a");nameLink.className="aerochat-username";nameLink.href=avatarLink.href;nameLink.textContent=item.username;
head.append(nameLink);
if(item.isFounder){const badge=document.createElement("span");badge.className="aerochat-founder-badge";badge.textContent="☁ Founder";badge.title="Founder & Developer of AeroHost";head.append(badge)}
const time=document.createElement("time");time.textContent=new Date(item.createdAt*1000).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});head.append(time);
const body=document.createElement("p");body.className="aerochat-message-text";body.textContent=item.isDeleted?"This message was deleted.":item.message;
content.append(head,body);
if(!item.isDeleted){
const actions=document.createElement("div");actions.className="aerochat-message-actions";
const reactionBar=document.createElement("div");reactionBar.className="aerochat-reactions";reactionBar.setAttribute("aria-label","Message reactions");
const picker=makeButton("＋ React","aerochat-add-reaction","Add a reaction",()=>openReactionPicker(picker,item.id,reactionBar));
actions.append(reactionBar,picker);
if(item.isMine||currentUsername.toLowerCase()==="driggycreations"){
const del=makeButton("···","aerochat-message-menu","Delete message",async()=>{
if(!confirm(item.isMine?"Delete your message?":"As founder, delete this community message?"))return;
del.disabled=true;
try{await api("/api/chat/messages/delete",{method:"POST",body:JSON.stringify({messageId:item.id})});node.classList.add("deleted");body.textContent="This message was deleted.";actions.remove();setStatus("Message deleted.")}catch(error){setStatus(error.message,true);del.disabled=false}
});
actions.append(del);
}
content.append(actions);
}
node.append(avatarLink,content);messages.append(node);lastId=Math.max(lastId,Number(item.id)||0);
if(!item.isDeleted)loadReactions(node,item);
}
function openReactionPicker(anchor,messageId,reactionBar){
document.querySelectorAll(".aerochat-reaction-picker").forEach(el=>el.remove());
const picker=document.createElement("div");picker.className="aerochat-reaction-picker";
reactionChoices.forEach(emoji=>picker.append(makeButton(emoji,"aerochat-picker-emoji","React with "+emoji,async()=>{
try{const data=await api("/api/chat/reactions",{method:"POST",body:JSON.stringify({messageId,emoji})});renderReactions(reactionBar,data.reactions,messageId);picker.remove()}catch(error){setStatus(error.message,true)}
})));
customEmojis.forEach(item=>picker.append(makeButton(":"+item.name+":","aerochat-picker-emoji custom","React with :"+item.name+":",async()=>{
try{const data=await api("/api/chat/reactions",{method:"POST",body:JSON.stringify({messageId,emoji:":"+item.name+":"})});renderReactions(reactionBar,data.reactions,messageId);picker.remove()}catch(error){setStatus(error.message,true)}
})));
anchor.insertAdjacentElement("afterend",picker);
}
async function loadEmojis(){
try{const data=await api("/api/chat/emojis");customEmojis=Array.isArray(data.emojis)?data.emojis:[];emojiLoaded=true;renderEmojiTools()}
catch(error){console.warn("AeroChat emoji library:",error.message)}
}
function renderEmojiTools(){
let tools=document.getElementById("aerochat-emoji-tools");
if(!tools){tools=document.createElement("div");tools.id="aerochat-emoji-tools";tools.className="aerochat-emoji-tools";const roomTitle=panel.querySelector(".aerochat-room-title");if(roomTitle)roomTitle.append(tools)}
tools.replaceChildren();
const label=document.createElement("span");label.textContent=customEmojis.length+" custom emoji"+(customEmojis.length===1?"":"s");tools.append(label);
customEmojis.forEach(item=>{
const image=document.createElement("img");image.src=item.dataUrl;image.alt=":"+item.name+":";image.title=":"+item.name+":";image.className="aerochat-custom-emoji";tools.append(image);
});
if(currentUsername.toLowerCase()==="driggycreations"){
const upload=document.createElement("input");upload.type="file";upload.accept="image/png,image/gif,image/webp";upload.hidden=true;upload.id="aerochat-emoji-upload";
const uploadButton=makeButton("＋ Upload emoji","aerochat-emoji-upload-button","Upload a shared custom emoji",()=>upload.click());
upload.addEventListener("change",async()=>{
const file=upload.files&&upload.files[0];if(!file)return;
if(file.size>128*1024){setStatus("Custom emojis must be 128 KB or smaller.",true);upload.value="";return}
const name=prompt("Choose a name for this emoji (2-24 lowercase letters, numbers, or underscores):");
if(!name){upload.value="";return}
const reader=new FileReader();
reader.onload=async()=>{try{await api("/api/chat/emojis",{method:"POST",body:JSON.stringify({action:"upload",name,dataUrl:reader.result})});await loadEmojis();setStatus("Custom emoji uploaded!")}catch(error){setStatus(error.message,true)}};
reader.readAsDataURL(file);
});
tools.append(uploadButton,upload);
if(customEmojis.length){
const manage=makeButton("Manage","aerochat-emoji-manage","Delete a custom emoji",()=>{
const chosen=prompt("Enter the exact emoji name to delete:\n"+customEmojis.map(item=>item.name).join(", "));
if(!chosen)return;
api("/api/chat/emojis",{method:"POST",body:JSON.stringify({action:"delete",name:chosen})}).then(()=>loadEmojis()).then(()=>setStatus("Custom emoji deleted.")).catch(error=>setStatus(error.message,true));
});
tools.append(manage);
}
}
}

async function loadDms(){
 if(!dmList)return;
 try{
  const data=await api("/api/dm/conversations");
  dmList.replaceChildren();
  (data.conversations||[]).forEach(conversation=>{
   const button=document.createElement("button");
   button.type="button";
   button.className="aerochat-dm-item"+(activeDm&&activeDm.id===conversation.id?" active":"");
   const name=document.createElement("strong");
   name.textContent=conversation.peer.username;
   const note=document.createElement("small");
   note.textContent=conversation.status==="pending"?(conversation.isRequester?"Request sent":"Message request"):(conversation.lastMessage||"Open conversation");
   button.append(name,note);
   button.addEventListener("click",()=>{activeDm={id:conversation.id,username:conversation.peer.username};load();loadDms()});
   dmList.append(button);
  });
 }catch(error){console.warn("AeroChat DMs:",error.message)}
}
async function startDm(username){
 const name=String(username||"").trim();
 if(!name)return;
 const data=await api("/api/dm/request",{method:"POST",body:JSON.stringify({username:name})});
 activeDm={id:data.conversationId,username:data.username||name};
 await loadDms();
 await load();
}
function renderDmMessages(data){
 messages.replaceChildren();
 const list=Array.isArray(data.messages)?data.messages:[];
 if(!list.length){const empty=document.createElement("p");empty.className="aerochat-state";empty.textContent="This is the start of your conversation.";messages.append(empty)}
 list.forEach(item=>{
  const node=document.createElement("article");node.className="aerochat-message"+(item.isMine?" mine":"");
  const avatar=document.createElement("span");avatar.className="aerochat-avatar";avatar.dataset.theme=item.avatarTheme==="classic"?"classic":"driggycloud";
  if(item.avatarDataUrl){const img=document.createElement("img");img.src=item.avatarDataUrl;img.alt="";avatar.append(img)}else avatar.textContent=item.avatarEmoji||String(item.username||"?").slice(0,1).toUpperCase();
  const content=document.createElement("div");content.className="aerochat-message-content";
  const head=document.createElement("div");head.className="aerochat-message-head";
  const name=document.createElement("strong");name.className="aerochat-username";name.textContent=item.username;
  const time=document.createElement("time");time.textContent=new Date(item.createdAt*1000).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
  head.append(name,time);
  const body=document.createElement("p");body.className="aerochat-message-text";body.textContent=item.message;
  content.append(head,body);node.append(avatar,content);messages.append(node);
 });
 if(roomTitle){
  roomTitle.replaceChildren();
  const heading=document.createElement("strong");heading.textContent="@"+activeDm.username;
  const note=document.createElement("span");
  note.textContent=data.status==="accepted"?"Private conversation":data.isRequester?"Message request sent · Up to 5 messages until accepted":"Message request · Accept to continue chatting";
  roomTitle.append(heading,note);
  if(data.status==="pending"&&!data.isRequester){
   const accept=makeButton("Accept request","aerochat-dm-accept","Accept this message request",async()=>{
    accept.disabled=true;
    try{await api("/api/dm/respond",{method:"POST",body:JSON.stringify({conversationId:activeDm.id,action:"accept"})});setStatus("Message request accepted.");await loadDms();await load()}
    catch(error){setStatus(error.message,true);accept.disabled=false}
   });
   roomTitle.append(accept);
  }
 }
 input.placeholder="Message @"+activeDm.username+"...";
 input.setAttribute("aria-label","Message @"+activeDm.username);
 input.disabled=data.status==="declined"||(data.status==="pending"&&(!data.isRequester||list.length>=5));
 send.disabled=input.disabled;
 if(data.status==="pending"&&data.isRequester&&list.length>=5&&roomTitle){const limit=document.createElement("span");limit.textContent="5-message limit reached · Waiting for acceptance";roomTitle.append(limit)}
 messages.scrollTop=messages.scrollHeight;
}
async function load(){
if(loading||!token())return;loading=true;
try{
if(activeDm){
const data=await api("/api/dm/messages?conversationId="+encodeURIComponent(activeDm.id));
renderDmMessages(data);
currentUsername=currentUsername||"AeroHost member";
setStatus("Private conversation with @"+activeDm.username);
await loadDms();
return;
}
const data=await api("/api/chat/messages?channel=general&recent=1");
if(Array.isArray(data.messages)){
if(!lastId&&data.messages.length===0)messages.innerHTML='<p class="aerochat-state">It\'s quiet here. Start the conversation!</p>';
for(const item of data.messages)addMessage(item);
messages.scrollTop=messages.scrollHeight;
}
currentUsername=data.username||currentUsername;
input.placeholder="Message #general...";input.setAttribute("aria-label","Message #general");
input.disabled=false;send.disabled=false;setStatus("Connected as "+(data.username||"AeroHost member"));
await loadDms();
if(!emojiLoaded)await loadEmojis();
}catch(error){setStatus(error.message,true);input.disabled=true;send.disabled=true}
finally{loading=false}
}
function openChat(){panel.hidden=false;panel.style.display="flex";launcher.setAttribute("aria-expanded","true");load();if(timer)clearInterval(timer);timer=setInterval(load,5000)}
const generalRoom=panel.querySelector(".aerochat-room");
if(generalRoom)generalRoom.addEventListener("click",()=>{activeDm=null;loadDms();load()});
const pageNav=document.querySelector('[data-view="aerochat"]');
if(pageNav){pageNav.addEventListener("click",()=>{panel.hidden=false;panel.style.display="flex";panel.classList.add("page-mode");launcher.setAttribute("aria-expanded","false");activeDm=null;const requestedDm=new URLSearchParams(location.search).get("dm");load().then(()=>{if(requestedDm)startDm(requestedDm).catch(error=>setStatus(error.message,true))});if(timer)clearInterval(timer);timer=setInterval(load,5000);});}
if(pageNav&&location.hash==="#aerochat"){pageNav.click();}
function closeChat(){panel.hidden=true;panel.style.display="none";panel.classList.remove("expanded");launcher.setAttribute("aria-expanded","false");if(timer){clearInterval(timer);timer=null}}
launcher.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();if(panel.hidden||panel.style.display==="none")openChat();else closeChat()});
closeButton.addEventListener("click",closeChat);
expandButton.addEventListener("click",()=>{panel.classList.toggle("expanded");expandButton.textContent=panel.classList.contains("expanded")?"⤢":"⛶"});
form.addEventListener("submit",async event=>{
event.preventDefault();const message=input.value.trim();if(!message||message.length>1000)return;send.disabled=true;
try{if(activeDm){await api("/api/dm/messages?conversationId="+encodeURIComponent(activeDm.id),{method:"POST",body:JSON.stringify({message})});input.value="";await load();setStatus("DM sent")}else{const data=await api("/api/chat/messages",{method:"POST",body:JSON.stringify({channel:"general",message})});if(data.message)addMessage(data.message);input.value="";messages.scrollTop=messages.scrollHeight;setStatus("Message sent")}}
catch(error){setStatus(error.message,true)}finally{send.disabled=false;input.focus()}
});
input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit()}});
function closeComposePopovers(){if(attachMenu)attachMenu.hidden=true;if(composeEmojiPicker)composeEmojiPicker.hidden=true}
if(attachButton&&attachMenu){
attachButton.addEventListener("click",()=>{const opening=attachMenu.hidden;closeComposePopovers();attachMenu.hidden=!opening});
attachMenu.querySelectorAll("[data-attach-type]").forEach(button=>button.addEventListener("click",()=>{closeComposePopovers();(button.dataset.attachType==="image"?imageFile:anyFile)?.click()}));
}
function handleAttachmentSelection(event){const file=event.target.files&&event.target.files[0];if(!file)return;setStatus("Selected: "+file.name+" · attachment upload support is being added.",false);event.target.value=""}
imageFile?.addEventListener("change",handleAttachmentSelection);
anyFile?.addEventListener("change",handleAttachmentSelection);
if(emojiButton&&composeEmojiPicker){
const composeEmojiChoices=["😀","😃","😄","😁","😆","😂","🥹","😊","😍","🤔","😭","😎","🙌","👏","👍","👎","❤️","💙","💚","🎉","🔥","✨","☁️","🐱","🌸","⭐"];
function buildComposeEmojiPicker(){composeEmojiPicker.replaceChildren();[...composeEmojiChoices,...customEmojis.map(item=>({name:item.name,dataUrl:item.dataUrl}))].forEach(choice=>{const isCustom=typeof choice==="object";const button=document.createElement("button");button.type="button";button.className="aerochat-picker-emoji";button.title=isCustom?":"+choice.name+":":choice; if(isCustom){const img=document.createElement("img");img.src=choice.dataUrl;img.alt=button.title;button.append(img)}else button.textContent=choice;button.addEventListener("click",()=>{const value=isCustom?":"+choice.name+":":choice;const start=input.selectionStart??input.value.length;const end=input.selectionEnd??start;input.setRangeText(value,start,end,"end");input.focus();composeEmojiPicker.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}))});composeEmojiPicker.append(button)})}
emojiButton.addEventListener("click",()=>{const opening=composeEmojiPicker.hidden;closeComposePopovers();if(opening){buildComposeEmojiPicker();composeEmojiPicker.hidden=false}});
document.addEventListener("click",event=>{if(!event.target.closest(".aerochat-compose-tools"))closeComposePopovers()});
}

if(dmAdd)dmAdd.addEventListener("click",()=>{const username=prompt("Enter the AeroHost username you want to message:");if(username)startDm(username).catch(error=>setStatus(error.message,true))});
if(!token())setStatus("Sign in to AeroHost to join #general.");
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!panel.hidden)load()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();