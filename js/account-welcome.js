(()=>{"use strict";
const API="https://aerohost-api.dirgcel26.workers.dev";
const TOKEN_KEY="aerohost_account_token";
async function welcome(){
  let token="";
  try{token=localStorage.getItem(TOKEN_KEY)||""}catch(_){}
  if(!token)return;
  try{
    const response=await fetch(API+"/api/account/me",{headers:{Authorization:"Bearer "+token}});
    if(!response.ok)return;
    const data=await response.json();
    if(!data.authenticated||!data.user||!data.user.username)return;
    const welcomeRow=document.querySelector(".welcome-row");
    if(!welcomeRow||document.getElementById("account-welcome"))return;
    const panel=document.createElement("section");
    panel.id="account-welcome";
    panel.className="account-welcome";
    const copy=document.createElement("div");
    copy.className="account-welcome-copy";
    const eyebrow=document.createElement("div");
    eyebrow.className="eyebrow";
    eyebrow.textContent="SIGNED IN · AEROHOST WORKSPACE";
    const heading=document.createElement("h2");
    heading.textContent="Welcome back, "+data.user.username+"!";
    const note=document.createElement("p");
    note.textContent="Your workspace is ready. Let's make something brilliant.";
    copy.append(eyebrow,heading,note);
    const meme=document.createElement("div");
    meme.className="account-welcome-meme";
    const img=document.createElement("img");
    img.src="/aerohost-dashboard/media/cat-at-work.gif";
    img.alt="A cat hard at work";
    img.loading="lazy";
    img.onerror=()=>{img.remove();const fallback=document.createElement("span");fallback.textContent="🐈‍⬛";fallback.setAttribute("aria-label","Cat");meme.append(fallback)};
    const caption=document.createElement("small");
    caption.textContent="Your assistant is supervising. Probably.";
    meme.append(img,caption);
    panel.append(copy,meme);
    welcomeRow.insertAdjacentElement("afterend",panel);
  }catch(_){}
}
welcome();
})();