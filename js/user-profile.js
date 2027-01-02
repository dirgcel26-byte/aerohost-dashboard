(()=>{"use strict";
const API="https://aerohost-api.dirgcel26.workers.dev";
const $=id=>document.getElementById(id);
const username=new URLSearchParams(location.search).get("username")||"";
function status(message){$("public-user-status").textContent=message}
async function init(){
if(!/^[a-zA-Z0-9_]{3,20}$/.test(username)){ $("public-user-name").textContent="Unknown member";status("That profile link is not valid.");return}
try{
const response=await fetch(API+"/api/account/profile?username="+encodeURIComponent(username));
const data=await response.json();
if(!response.ok||!data.profile)throw new Error(data.error||"This member has not made a public profile yet.");
const p=data.profile;
$("public-user-name").textContent=p.username;
$("public-user-handle").textContent="@"+p.username;
$("public-user-bio").textContent=p.bio||"This member hasn't added a bio yet.";
const avatar=$("public-user-avatar");avatar.replaceChildren();
if(p.avatarDataUrl){const img=document.createElement("img");img.src=p.avatarDataUrl;img.alt=p.username+"'s profile picture";avatar.append(img)}else avatar.textContent=p.avatarEmoji||p.username.slice(0,1).toUpperCase();
if(p.isFounder){const badge=document.createElement("span");badge.className="aerochat-founder-badge";badge.textContent="☁ Founder & Developer";$("public-user-badge").append(badge)}
$("public-user-card").dataset.theme=p.theme==="classic"?"classic":"driggycloud";
status("");
}catch(error){$("public-user-name").textContent=username;status(error.message)}
}
init();
})();