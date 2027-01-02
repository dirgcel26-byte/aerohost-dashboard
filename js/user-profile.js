(()=>{"use strict";
const API="https://aerohost-api.dirgcel26.workers.dev";
const $=id=>document.getElementById(id);
const username=new URLSearchParams(location.search).get("username")||"";
function status(message){$("public-user-status").textContent=message}
function renderUpdates(items){
const box=$("public-user-updates");box.replaceChildren();
const updates=Array.isArray(items)?items.slice(-20).reverse():[];
if(!updates.length){const p=document.createElement("p");p.className="public-user-muted";p.textContent="No updates yet.";box.append(p);return}
updates.forEach(item=>{if(!item||typeof item.text!=="string")return;const article=document.createElement("article");article.className="public-user-update";const p=document.createElement("p");p.textContent=item.text;const small=document.createElement("small");const time=Number(item.time);small.textContent=Number.isFinite(time)?new Date(time).toLocaleString():"";article.append(p,small);box.append(article)});
}
async function init(){
if(!/^[a-zA-Z0-9_]{3,20}$/.test(username)){$("public-user-name").textContent="Unknown member";status("That profile link is not valid.");return}
try{
const response=await fetch(API+"/api/account/profile?username="+encodeURIComponent(username));
const data=await response.json();
if(!response.ok||!data.profile)throw new Error(data.error||"This member has not made a public profile yet.");
const p=data.profile;
$("public-user-name").textContent=p.username;
$("public-user-handle").textContent="@"+p.username;
$("public-user-bio").textContent=p.bio||"This member hasn't added a bio yet.";
const theme=p.theme==="classic"?"classic":"driggycloud";
document.body.dataset.profileTheme=theme;
const card=$("public-user-card");
card.dataset.theme=theme;
const banner=$("public-user-banner");
banner.dataset.banner=p.banner||"sky";
if(p.bannerDataUrl){banner.style.backgroundImage='url("'+p.bannerDataUrl+'")';banner.classList.add("has-image")}
const avatar=$("public-user-avatar");avatar.dataset.theme=theme;avatar.replaceChildren();
if(p.avatarDataUrl){const img=document.createElement("img");img.src=p.avatarDataUrl;img.alt=p.username+"'s profile picture";img.style.transform="scale("+Math.max(1,Math.min(3,Number(p.avatarZoom)||1))+")";avatar.append(img)}
else avatar.textContent=p.avatarEmoji||p.username.slice(0,1).toUpperCase();
$("public-user-badge").replaceChildren();
if(p.isFounder){const badge=document.createElement("span");badge.className="aerochat-founder-badge";badge.textContent="☁ Founder & Developer";$("public-user-badge").append(badge)}
renderUpdates(p.updates);
const action=$("public-user-action");
if(action){
let viewer=null;
try{
const token=localStorage.getItem("aerohost_account_token")||"";
if(token){
const meResponse=await fetch(API+"/api/account/me",{headers:{Authorization:"Bearer "+token}});
if(meResponse.ok){const meData=await meResponse.json();if(meData.authenticated)viewer=meData.user;}
}
}catch(_){}
const isOwn=!!viewer&&String(viewer.username||"").toLowerCase()===String(p.username||"").toLowerCase();
action.hidden=false;
action.textContent=isOwn?"Edit Profile":"Message";
action.href=isOwn?"profile.html":"index.html?dm="+encodeURIComponent(p.username)+"#aerochat";
action.classList.toggle("is-message",!isOwn);
}
status("");
}catch(error){$("public-user-name").textContent=username;status(error.message)}
}
init();
})();