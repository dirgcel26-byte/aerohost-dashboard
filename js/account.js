(()=>{"use strict";
const API="https://aerohost-api.dirgcel26.workers.dev";
const TOKEN_KEY="aerohost_account_token";
const USER_KEY="aerohost_account_user";
const form=document.getElementById("account-form");
const username=document.getElementById("account-username");
const password=document.getElementById("account-password");
const submit=document.getElementById("account-submit");
const message=document.getElementById("account-message");
const hint=document.getElementById("password-hint");
const loginTab=document.getElementById("show-login");
const registerTab=document.getElementById("show-register");
const session=document.getElementById("account-session");
let mode="login";
function token(){try{return localStorage.getItem(TOKEN_KEY)||""}catch(_){return""}}
function setMessage(text,error=false){message.textContent=text;message.className="account-message"+(error?" error":"")}
function setMode(next){mode=next;const registering=mode==="register";loginTab.classList.toggle("active",!registering);registerTab.classList.toggle("active",registering);loginTab.setAttribute("aria-selected",String(!registering));registerTab.setAttribute("aria-selected",String(registering));submit.textContent=registering?"Create account":"Log in";password.autocomplete=registering?"new-password":"current-password";hint.textContent=registering?"Use 3-20 letters, numbers, or underscores for your username. Passwords must be at least 8 characters.":"Use your AeroHost username and password.";setMessage("")}
function saveAccount(data){try{localStorage.setItem(TOKEN_KEY,data.token);localStorage.setItem(USER_KEY,JSON.stringify(data.user))}catch(_){throw new Error("This browser could not save your login. Check its storage settings.")}}
function clearAccount(){try{localStorage.removeItem(TOKEN_KEY);localStorage.removeItem(USER_KEY)}catch(_){}}
function showSession(user){if(!user)return;session.hidden=false;form.hidden=true;document.querySelector(".account-tabs").hidden=true;document.getElementById("session-username").textContent=user.username;document.getElementById("session-avatar").textContent=(user.username||"A").slice(0,1).toUpperCase();setMessage("You're signed in.")}
async function request(path,options={}){let response;try{response=await fetch(API+path,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}})}catch(_){throw new Error("Could not reach AeroHost. Check your internet connection and try again.")}let raw="";try{raw=await response.text()}catch(_){}let data={};try{data=raw?JSON.parse(raw):{}}catch(_){}if(!response.ok)throw new Error(data.error||data.message||("AeroHost returned HTTP "+response.status+(raw?": "+raw.slice(0,180):". Please try again.")));return data}
async function checkSession(){const t=token();if(!t)return;try{const data=await request("/api/account/me",{headers:{Authorization:"Bearer "+t}});if(data.authenticated)showSession(data.user);else clearAccount()}catch(_){setMessage("Couldn't verify your saved session. You can try logging in again.",true)}}
loginTab.addEventListener("click",()=>setMode("login"));registerTab.addEventListener("click",()=>setMode("register"));
form.addEventListener("submit",async event=>{event.preventDefault();const name=username.value.trim();const pass=password.value;if(!/^[A-Za-z0-9_]{3,20}$/.test(name)){setMessage("Username must be 3-20 letters, numbers, or underscores.",true);return}if(pass.length<8||pass.length>128){setMessage("Password must be between 8 and 128 characters.",true);return}submit.disabled=true;submit.textContent=mode==="register"?"Creating...":"Logging in...";setMessage("Connecting securely to AeroHost...");try{const data=await request("/api/account/"+mode,{method:"POST",body:JSON.stringify({username:name,password:pass})});saveAccount(data);password.value="";if(mode==="register"){window.location.href="https://dirgcel26-byte.github.io/aerohost-dashboard/";return}showSession(data.user)}catch(error){setMessage(error.message,true)}finally{submit.disabled=false;submit.textContent=mode==="register"?"Create account":"Log in"}});
document.getElementById("account-logout").addEventListener("click",async()=>{const t=token();try{if(t)await request("/api/account/logout",{method:"POST",headers:{Authorization:"Bearer "+t}})}catch(_){}clearAccount();session.hidden=true;form.hidden=false;document.querySelector(".account-tabs").hidden=false;setMode("login");setMessage("You have been logged out.")});
checkSession();
})();