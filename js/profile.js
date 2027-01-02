(()=>{"use strict";
const API="https://aerohost-api.dirgcel26.workers.dev";
const TOKEN_KEY="aerohost_account_token",USER_KEY="aerohost_account_user",PROFILE_KEY="aerohost_profile_v1";
const OWNER_USERNAME="driggycreations";
const $=id=>document.getElementById(id);
let user=null,profile={avatar:"🐱",banner:"sky",theme:"driggycloud",bio:"",updates:[],avatarZoom:1},assets={avatar:"",banner:""};
const DB_NAME="aerohost_profile_assets",STORE="images";
function openAssetDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function putAsset(key,value){const db=await openAssetDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(value,key);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
async function getAsset(key){const db=await openAssetDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly"),req=tx.objectStore(STORE).get(key);req.onsuccess=()=>{db.close();resolve(req.result||"")};req.onerror=()=>{db.close();reject(req.error)}})}
async function deleteAsset(key){const db=await openAssetDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(key);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
function read(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch(_){return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
function render(){document.body.dataset.profileTheme=profile.theme==="classic"?"classic":"driggycloud";document.querySelectorAll("[data-profile-theme]").forEach(b=>b.classList.toggle("selected",b.dataset.profileTheme===document.body.dataset.profileTheme));const name=user?.username||"AeroHost user";const isOwner=name.toLowerCase()===OWNER_USERNAME;const avatar=$("profile-avatar");avatar.replaceChildren();if(assets.avatar){const img=document.createElement("img");img.src=assets.avatar;img.alt="Profile picture";img.style.transform="scale("+Math.max(1,Math.min(3,Number(profile.avatarZoom)||1))+")";avatar.append(img)}else avatar.textContent=profile.avatar;$("profile-banner").dataset.banner=profile.banner;$("profile-banner").style.backgroundImage=assets.banner?'url("'+assets.banner+'")':"";$("profile-banner").style.backgroundSize="cover";$("profile-banner").style.backgroundPosition="center";$("preview-name").textContent=name;const titleNode=$("preview-title");titleNode.replaceChildren();titleNode.hidden=!isOwner;if(isOwner){const icon=document.createElement("span");icon.className="owner-title-icon";icon.textContent="☁";icon.dataset.rank="Founder & Developer of AeroHost";icon.dataset.description="I created and develop AeroHost, working on its hosting system, account features, and tools to make publishing websites easier. This badge marks the person behind the project.";icon.title="Founder & Developer of AeroHost";icon.tabIndex=0;icon.setAttribute("role","img");icon.setAttribute("aria-label","Founder & Developer of AeroHost. I created and develop AeroHost, working on its hosting system, account features, and tools to make publishing websites easier. This badge marks the person behind the project.");const label=document.createElement("span");label.textContent="Founder & Developer";titleNode.append(icon,label)}$("preview-handle").textContent="@"+name;$("preview-bio").textContent=profile.bio||"Add a little bio about yourself.";$("setting-username").textContent=name;document.querySelectorAll("[data-avatar]").forEach(b=>b.classList.toggle("selected",b.dataset.avatar===profile.avatar&&!assets.avatar));document.querySelectorAll("[data-banner]").forEach(b=>b.classList.toggle("selected",b.dataset.banner===profile.banner&&!assets.banner));const zoom=Math.max(1,Math.min(3,Number(profile.avatarZoom)||1));$("avatar-zoom").value=zoom;$("avatar-zoom-value").textContent=zoom.toFixed(1)+"×";renderUpdates();renderPublished()}
function renderUpdates(){const box=$("updates-list");box.replaceChildren();if(!profile.updates?.length){const p=document.createElement("p");p.className="profile-empty";p.textContent="No updates yet.";box.append(p);return}profile.updates.slice().reverse().forEach(item=>{const article=document.createElement("article");article.className="update-item";const p=document.createElement("p");p.textContent=item.text;const small=document.createElement("small");small.textContent=new Date(item.time).toLocaleString();article.append(p,small);box.append(article)})}
function renderPublished(){const box=$("published-list");box.replaceChildren();const projects=read("aerohost_010_projects",[]);const items=Array.isArray(projects)?projects.filter(p=>p&&(p.publishedUrl||p.publicUrl||p.url&&String(p.url).includes("/sites/"))):[];if(!items.length){const p=document.createElement("span");p.className="profile-empty";p.textContent="No published websites found in this browser yet.";box.append(p);return}items.forEach(project=>{const a=document.createElement("a");a.className="published-site";a.href=project.publishedUrl||project.publicUrl||project.url;a.target="_blank";a.rel="noopener";a.textContent=project.name||project.title||"Published website";box.append(a)})}
async function makePublicAvatar(){
if(!assets.avatar)return "";
try{
const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=assets.avatar});
const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0,256,256);
let quality=.78,data=canvas.toDataURL("image/webp",quality);
while(data.length>165000&&quality>.3){quality-=.08;data=canvas.toDataURL("image/webp",quality)}
return data.length<=165000?data:"";
}catch(_){return ""}
}
async function makePublicBanner(){
if(!assets.banner)return "";
try{
const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=assets.banner});
const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=360;
const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0,1200,360);
let quality=.72,data=canvas.toDataURL("image/webp",quality);
while(data.length>165000&&quality>.3){quality-=.07;data=canvas.toDataURL("image/webp",quality)}
return data.length<=165000?data:"";
}catch(_){return ""}
}
async function save(){
profile.bio=$("profile-bio").value.trim();
if(!write(PROFILE_KEY,profile)){$("profile-save-message").textContent="Could not save profile text. Browser storage may be full.";return}
render();$("profile-save-message").textContent="Saving your public AeroHost profile…";
try{
const avatarDataUrl=await makePublicAvatar();
const bannerDataUrl=await makePublicBanner();
if(assets.avatar&&!avatarDataUrl)throw new Error("Your profile picture could not be compressed. Try a smaller image.");
if(assets.banner&&!bannerDataUrl)throw new Error("Your banner could not be compressed. Try a smaller image.");
const response=await fetch(API+"/api/account/profile",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+(localStorage.getItem(TOKEN_KEY)||"")},body:JSON.stringify({avatarDataUrl,bannerDataUrl,avatarEmoji:profile.avatar||"🐱",bio:profile.bio,theme:profile.theme||"driggycloud",banner:profile.banner||"sky",avatarZoom:profile.avatarZoom||1,updates:(profile.updates||[]).slice(-20)})});
const data=await response.json();if(!response.ok)throw new Error(data.error||"Profile sync failed.");
$("profile-save-message").textContent="Saved! Your profile picture, banner, theme, bio, and updates are now synced across AeroHost.";
}catch(error){$("profile-save-message").textContent="Saved on this browser, but public sync failed: "+error.message}
}
let cropImage=null,cropZoom=1,cropX=0,cropY=0,cropDragging=false,cropLastX=0,cropLastY=0;let bannerImage=null,bannerZoom=1,bannerX=0,bannerY=0,bannerDragging=false,bannerLastX=0,bannerLastY=0;
function drawCrop(){const canvas=$("avatar-crop-canvas"),ctx=canvas.getContext("2d"),size=canvas.width;ctx.clearRect(0,0,size,size);if(!cropImage)return;const base=Math.max(size/cropImage.naturalWidth,size/cropImage.naturalHeight),scale=base*cropZoom,w=cropImage.naturalWidth*scale,h=cropImage.naturalHeight*scale;const maxX=Math.max(0,(w-size)/2),maxY=Math.max(0,(h-size)/2);cropX=Math.max(-maxX,Math.min(maxX,cropX));cropY=Math.max(-maxY,Math.min(maxY,cropY));ctx.save();ctx.beginPath();ctx.arc(size/2,size/2,size/2,0,Math.PI*2);ctx.clip();ctx.fillStyle="#eaf5fb";ctx.fillRect(0,0,size,size);ctx.drawImage(cropImage,(size-w)/2+cropX,(size-h)/2+cropY,w,h);ctx.restore();$("avatar-crop-zoom-value").textContent=cropZoom.toFixed(1)+"×"}
function drawBannerCrop(){const canvas=$("banner-crop-canvas"),ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;ctx.clearRect(0,0,W,H);if(!bannerImage)return;const base=Math.max(W/bannerImage.naturalWidth,H/bannerImage.naturalHeight),scale=base*bannerZoom,w=bannerImage.naturalWidth*scale,h=bannerImage.naturalHeight*scale;const maxX=Math.max(0,(w-W)/2),maxY=Math.max(0,(h-H)/2);bannerX=Math.max(-maxX,Math.min(maxX,bannerX));bannerY=Math.max(-maxY,Math.min(maxY,bannerY));ctx.fillStyle="#dceef7";ctx.fillRect(0,0,W,H);ctx.drawImage(bannerImage,(W-w)/2+bannerX,(H-h)/2+bannerY,w,h);$("banner-crop-zoom-value").textContent=bannerZoom.toFixed(1)+"×"}
function openBannerCrop(data){bannerImage=new Image();bannerImage.onload=()=>{bannerZoom=1;bannerX=0;bannerY=0;$("banner-crop-zoom").value=1;drawBannerCrop();const modal=$("banner-crop-modal");modal.classList.add("open");modal.setAttribute("aria-hidden","false")};bannerImage.onerror=()=>{$("profile-save-message").textContent="Could not preview that banner."};bannerImage.src=data}
function closeBannerCrop(){const modal=$("banner-crop-modal");modal.classList.remove("open");modal.setAttribute("aria-hidden","true");bannerImage=null}
function closeCrop(){const modal=$("avatar-crop-modal");modal.classList.remove("open");modal.setAttribute("aria-hidden","true");cropImage=null}
function openCrop(data){cropImage=new Image();cropImage.onload=()=>{cropZoom=1;cropX=0;cropY=0;$("avatar-crop-zoom").value=1;drawCrop();const modal=$("avatar-crop-modal");modal.classList.add("open");modal.setAttribute("aria-hidden","false")};cropImage.onerror=()=>{$("profile-save-message").textContent="Could not preview that image."};cropImage.src=data}
async function uploadImage(input,key){const file=input.files&&input.files[0];if(!file)return;if(!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type)){alert("Please choose a PNG, JPG, JPEG, WEBP, or GIF image.");input.value="";return}if(file.size>5*1024*1024){alert("That image is larger than 5 MB. Please choose a smaller image.");input.value="";return}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});if(key==="avatar"){openCrop(data)}else{openBannerCrop(data)}}catch(_){$("profile-save-message").textContent="Could not load that image. Please try a smaller file."}input.value=""}
document.querySelectorAll(".profile-tab").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll(".profile-tab").forEach(b=>b.classList.toggle("active",b===button));document.querySelectorAll(".profile-panel").forEach(p=>p.classList.toggle("active",p.id===button.dataset.tab+"-panel"))}));
$("avatar-picker").addEventListener("click",e=>{const b=e.target.closest("[data-avatar]");if(!b)return;profile.avatar=b.dataset.avatar;assets.avatar="";deleteAsset("avatar").catch(()=>{});render()});
document.getElementById("profile-theme-picker").addEventListener("click",e=>{const b=e.target.closest("[data-profile-theme]");if(!b)return;profile.theme=b.dataset.profileTheme;render()});
document.querySelector(".banner-picker").addEventListener("click",e=>{const b=e.target.closest("[data-banner]");if(!b)return;profile.banner=b.dataset.banner;assets.banner="";deleteAsset("banner").catch(()=>{});render()});
$("edit-avatar").addEventListener("click",()=>$("profile-avatar-file").click());$("avatar-zoom").addEventListener("input",e=>{profile.avatarZoom=Number(e.target.value);const img=$("profile-avatar").querySelector("img");if(img)img.style.transform="scale("+profile.avatarZoom+")";$("avatar-zoom-value").textContent=profile.avatarZoom.toFixed(1)+"×"});$("profile-avatar-file").addEventListener("change",e=>uploadImage(e.target,"avatar"));
$("profile-banner-file").addEventListener("change",e=>uploadImage(e.target,"banner"));
$("avatar-crop-zoom").addEventListener("input",e=>{cropZoom=Number(e.target.value);drawCrop()});
$("edit-banner").addEventListener("click",()=>{if(assets.banner)openBannerCrop(assets.banner);else $("profile-banner-file").click()});
$("banner-crop-zoom").addEventListener("input",e=>{bannerZoom=Number(e.target.value);drawBannerCrop()});
$("banner-crop-close").addEventListener("click",closeBannerCrop);$("banner-crop-cancel").addEventListener("click",closeBannerCrop);
$("banner-crop-modal").addEventListener("click",e=>{if(e.target===$("banner-crop-modal"))closeBannerCrop()});
const bannerCanvas=$("banner-crop-canvas");
bannerCanvas.addEventListener("pointerdown",e=>{bannerDragging=true;bannerLastX=e.clientX;bannerLastY=e.clientY;bannerCanvas.setPointerCapture(e.pointerId);bannerCanvas.style.cursor="grabbing"});
bannerCanvas.addEventListener("pointermove",e=>{if(!bannerDragging)return;const rect=bannerCanvas.getBoundingClientRect(),factor=1200/rect.width;bannerX+=(e.clientX-bannerLastX)*factor;bannerY+=(e.clientY-bannerLastY)*factor;bannerLastX=e.clientX;bannerLastY=e.clientY;drawBannerCrop()});
const stopBannerDrag=()=>{bannerDragging=false;bannerCanvas.style.cursor="grab"};bannerCanvas.addEventListener("pointerup",stopBannerDrag);bannerCanvas.addEventListener("pointercancel",stopBannerDrag);
$("banner-crop-save").addEventListener("click",async()=>{if(!bannerImage)return;try{const output=document.createElement("canvas");output.width=1200;output.height=360;const ctx=output.getContext("2d"),base=Math.max(1200/bannerImage.naturalWidth,360/bannerImage.naturalHeight),scale=base*bannerZoom,w=bannerImage.naturalWidth*scale,h=bannerImage.naturalHeight*scale;ctx.drawImage(bannerImage,(1200-w)/2+bannerX,(360-h)/2+bannerY,w,h);const data=output.toDataURL("image/png");await putAsset("banner",data);assets.banner=data;render();$("profile-save-message").textContent="Banner crop saved on this browser.";closeBannerCrop()}catch(_){$("profile-save-message").textContent="Could not save this banner crop."}});
$("avatar-crop-close").addEventListener("click",closeCrop);$("avatar-crop-cancel").addEventListener("click",closeCrop);
$("avatar-crop-modal").addEventListener("click",e=>{if(e.target===$("avatar-crop-modal"))closeCrop()});
const cropCanvas=$("avatar-crop-canvas");
cropCanvas.addEventListener("pointerdown",e=>{cropDragging=true;cropLastX=e.clientX;cropLastY=e.clientY;cropCanvas.setPointerCapture(e.pointerId);cropCanvas.style.cursor="grabbing"});
cropCanvas.addEventListener("pointermove",e=>{if(!cropDragging)return;const rect=cropCanvas.getBoundingClientRect(),factor=512/rect.width;cropX+=(e.clientX-cropLastX)*factor;cropY+=(e.clientY-cropLastY)*factor;cropLastX=e.clientX;cropLastY=e.clientY;drawCrop()});
const stopCropDrag=()=>{cropDragging=false;cropCanvas.style.cursor="grab"};cropCanvas.addEventListener("pointerup",stopCropDrag);cropCanvas.addEventListener("pointercancel",stopCropDrag);
$("avatar-crop-save").addEventListener("click",async()=>{if(!cropImage)return;try{const output=document.createElement("canvas");output.width=512;output.height=512;const ctx=output.getContext("2d");const base=Math.max(512/cropImage.naturalWidth,512/cropImage.naturalHeight),scale=base*cropZoom,w=cropImage.naturalWidth*scale,h=cropImage.naturalHeight*scale;ctx.save();ctx.beginPath();ctx.arc(256,256,256,0,Math.PI*2);ctx.clip();ctx.drawImage(cropImage,(512-w)/2+cropX,(512-h)/2+cropY,w,h);ctx.restore();const data=output.toDataURL("image/png");await putAsset("avatar",data);assets.avatar=data;profile.avatar="";profile.avatarZoom=1;render();$("profile-save-message").textContent="Profile picture saved on this browser.";closeCrop()}catch(_){$("profile-save-message").textContent="Could not save this crop. Try a smaller image."}});

$("remove-avatar").addEventListener("click",async()=>{assets.avatar="";await deleteAsset("avatar").catch(()=>{});profile.avatar="🐱";profile.avatarZoom=1;render()});
$("remove-banner").addEventListener("click",async()=>{assets.banner="";await deleteAsset("banner").catch(()=>{});profile.banner="sky";render()});
$("save-profile").addEventListener("click",save);
$("post-update").addEventListener("click",()=>{const text=$("profile-update").value.trim();if(!text)return;profile.updates=profile.updates||[];profile.updates.push({text,time:Date.now()});$("profile-update").value="";save()});
$("profile-logout").addEventListener("click",async()=>{const token=localStorage.getItem(TOKEN_KEY)||"";try{if(token)await fetch(API+"/api/account/logout",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"}})}catch(_){}try{localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(USER_KEY)}catch(_){}location.href="account.html"});
async function init(){const token=localStorage.getItem(TOKEN_KEY)||"";if(!token){location.href="account.html";return}try{const response=await fetch(API+"/api/account/me",{headers:{Authorization:"Bearer "+token}});const data=await response.json();if(!response.ok||!data.authenticated){location.href="account.html";return}user=data.user||{};let stored=read(USER_KEY,{});if(user.id===undefined&&stored)user.id=stored.id;$("setting-userid").textContent=user.id!==undefined?String(user.id):"Unavailable"}catch(_){$("setting-userid").textContent="Could not verify";$("setting-username").textContent="Connection error"}try{assets.avatar=await getAsset("avatar");assets.banner=await getAsset("banner")}catch(_){}const saved=read(PROFILE_KEY,{});profile={...profile,...saved};$("profile-bio").value=profile.bio||"";render()}

function openVisitorPreview(){
 const modal=$("visitor-preview-modal");modal.dataset.profileTheme=profile.theme==="classic"?"classic":"driggycloud";const banner=$("visitor-preview-banner"),avatar=$("visitor-preview-avatar");
 const name=user?.username||"AeroHost user",isOwner=name.toLowerCase()===OWNER_USERNAME;
 banner.dataset.banner=profile.banner||"sky";
 banner.style.backgroundImage=assets.banner?'url("'+assets.banner+'")':"";
 banner.style.backgroundSize="cover";banner.style.backgroundPosition="center";
 avatar.replaceChildren();
 if(assets.avatar){const img=document.createElement("img");img.src=assets.avatar;img.alt="Profile picture";avatar.append(img)}else avatar.textContent=profile.avatar||"🐱";
 $("visitor-preview-name").textContent=name;
 const ownerTitle=$("visitor-preview-owner-title");ownerTitle.hidden=!isOwner;ownerTitle.replaceChildren();
 if(isOwner){const icon=document.createElement("span");icon.className="owner-title-icon";icon.textContent="☁";icon.dataset.rank="Founder & Developer of AeroHost";icon.dataset.description="I created and develop AeroHost, working on its hosting system, account features, and tools to make publishing websites easier. This badge marks the person behind the project.";icon.title="Founder & Developer of AeroHost";icon.tabIndex=0;icon.setAttribute("role","img");icon.setAttribute("aria-label","Founder & Developer of AeroHost. I created and develop AeroHost, working on its hosting system, account features, and tools to make publishing websites easier. This badge marks the person behind the project.");const label=document.createElement("span");label.textContent="Founder & Developer";ownerTitle.append(icon,label)}
 $("visitor-preview-bio").textContent=profile.bio||"";
 const updates=$("visitor-preview-updates");updates.replaceChildren();
 (profile.updates||[]).slice().reverse().forEach(item=>{const p=document.createElement("p");p.className="visitor-preview-update";p.textContent=item.text;updates.append(p)});
 if(!updates.childNodes.length){const p=document.createElement("p");p.className="visitor-preview-muted";p.textContent="No updates yet.";updates.append(p)}
 const sites=$("visitor-preview-sites");sites.replaceChildren();
 const projects=read("aerohost_010_projects",[]),items=Array.isArray(projects)?projects.filter(p=>p&&(p.publishedUrl||p.publicUrl||p.url&&String(p.url).includes("/sites/"))):[];
 items.forEach(project=>{const a=document.createElement("a");a.href=project.publishedUrl||project.publicUrl||project.url;a.target="_blank";a.rel="noopener";a.textContent=project.name||project.title||"Published website";sites.append(a)});
 if(!sites.childNodes.length){const p=document.createElement("p");p.className="visitor-preview-muted";p.textContent="No published websites yet.";sites.append(p)}
 modal.classList.add("open");modal.setAttribute("aria-hidden","false");
}
function closeVisitorPreview(){const modal=$("visitor-preview-modal");modal.classList.remove("open");modal.setAttribute("aria-hidden","true")}
$("preview-as-visitor").addEventListener("click",openVisitorPreview);
$("visitor-preview-close").addEventListener("click",closeVisitorPreview);
$("visitor-preview-back").addEventListener("click",closeVisitorPreview);
$("visitor-preview-modal").addEventListener("click",e=>{if(e.target===$("visitor-preview-modal"))closeVisitorPreview()});

init();
})();