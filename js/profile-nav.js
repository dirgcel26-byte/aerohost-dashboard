(()=>{"use strict";
try{
 const saved=JSON.parse(localStorage.getItem("aerohost_profile_v1")||"{}");
 const avatar=document.querySelector(".profile-nav-avatar");
 if(avatar) avatar.textContent=saved.avatar||"🐱";
}catch(_){}
})();