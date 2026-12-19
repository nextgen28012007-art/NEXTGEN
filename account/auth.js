// Load the pinned official UMD build before this module (see auth.html).
// Avoid runtime ESM imports: browser/CDN module resolution was the shared auth boot failure point.
const createClient = window.supabase?.createClient;
const sdkLoadError = window.__NEXTGEN_SUPABASE_SDK_ERROR || null;
const $=id=>document.getElementById(id), cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const message=$("auth-message");let sb=null,pendingEmail="";
function say(text,isError=false){message.textContent=text;message.classList.toggle("error",isError);message.classList.toggle("success",!isError)}
function panel(name){for(const key of ["register","login","forgot","verify","new-password"])$(key+"-panel").hidden=key!==name;$("auth-tabs").hidden=["forgot","verify","new-password"].includes(name);$("auth-footnote").hidden=["forgot","verify","new-password"].includes(name);$("register-tab").setAttribute("aria-selected",String(name==="register"));$("login-tab").setAttribute("aria-selected",String(name==="login"));const t={register:["Create your account","Join NEXTGEN with one secure account."],login:["Welcome back","Sign in to continue to your workspace."],forgot:["Reset your password","Request a secure password reset."],verify:["Verify your email","Check your inbox for a confirmation link."],"new-password":["Choose a new password","Set a new password for your NEXTGEN account."]};$("form-title").textContent=t[name][0];$("form-subtitle").textContent=t[name][1]}
function ready(){return typeof createClient==="function"&&cfg.url&&cfg.publishableKey&&!cfg.publishableKey.includes("PASTE_")}
function busy(button,on,label){if(!button)return;if(on){button.disabled=true;button.dataset.old=button.textContent;button.textContent=label||"Please wait…"}else{button.disabled=false;if(button.dataset.old){button.textContent=button.dataset.old;delete button.dataset.old}}}
if(!ready()){
 document.documentElement.dataset.authBoot="error";
 const detail=sdkLoadError?.message||"Supabase public configuration is missing.";
 say("Authentication could not initialize. "+detail+" Check the network/CDN and admin/config.js.",true);
}else{
 try{
  sb=createClient(cfg.url,cfg.publishableKey,{
   auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
   global:{fetch:async(input,init={})=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{return await fetch(input,{...init,signal:controller.signal})}
    catch(error){if(controller.signal.aborted)throw new Error("Supabase network request timed out after 12 seconds. Check the browser connection and Supabase project availability.");throw error}
    finally{clearTimeout(timeout)}
   }}
  });
  document.documentElement.dataset.authBoot="ready";
 const redirect=()=>location.origin+location.pathname;
 const nextTarget=new URLSearchParams(location.search).get("next");
 const afterAuth=nextTarget==="business"?"../business/index.html":nextTarget==="ai"?"../ai/chat.html":nextTarget==="payments"?"../payments/":"index.html";
 sb.auth.onAuthStateChange(async(event,session)=>{if(event==="PASSWORD_RECOVERY"){panel("new-password");say("Recovery link verified. Choose a new password.");return}if(event==="SIGNED_IN"&&session?.user){location.href=afterAuth}});
 (async()=>{const {data:{session}}=await sb.auth.getSession();if(session){location.href=afterAuth;return}const params=new URLSearchParams(location.hash.slice(1));if(params.get("type")==="recovery"){panel("new-password");say("Recovery link received. Choose a new password.")}else if(params.get("error_description"))say(params.get("error_description"),true)})();
 $("register-tab").onclick=()=>panel("register");$("login-tab").onclick=()=>panel("login");$("switch-login").onclick=()=>panel("login");$("forgot-link").onclick=()=>{panel("forgot");$("forgot-email").value=$("login-email").value};
 $("back-login").onclick=()=>panel("login");$("verify-back-login").onclick=()=>panel("login");
 $("register-form").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(!$("register-form").reportValidity())return;const password=$("register-password").value;if(password!==$("confirm-password").value){say("Passwords do not match.",true);return}pendingEmail=$("register-email").value.trim().toLowerCase();busy(b,true,"Creating account…");const {data,error}=await sb.auth.signUp({email:pendingEmail,password,options:{emailRedirectTo:redirect(),data:{display_name:$("full-name").value.trim()}}});busy(b,false);if(error){say(error.message,true);return}if(data.session){say("Account created and signed in. Opening your User Panel…");location.href=afterAuth;return}if(data.user){$("verify-email-label").textContent=pendingEmail;panel("verify");say("Account request accepted. Open the confirmation email to finish registration.");return}say("Registration request submitted. Check your email.",false)};
 $("resend-verification").onclick=async()=>{if(!pendingEmail){say("Enter your email again by returning to registration.",true);return}const {error}=await sb.auth.resend({type:"signup",email:pendingEmail,options:{emailRedirectTo:redirect()}});say(error?error.message:"If the account is pending confirmation, a new email has been requested.",!!error)};
 $("login-form").onsubmit=async e=>{e.preventDefault();const b=e.submitter||$("login-form").querySelector('button[type="submit"]');if(!$("login-form").reportValidity())return;busy(b,true,"Signing in…");try{const {error}=await sb.auth.signInWithPassword({email:$("login-email").value.trim().toLowerCase(),password:$("login-password").value});if(error){say(error.message,true);return}const{data:{user},error:userError}=await sb.auth.getUser();if(userError)throw userError;if(user){const activity=await sb.from("account_activity").insert({user_id:user.id,action_code:"account.signin",details:{source:"user_panel"}});if(activity.error)console.warn("Account activity logging failed:",activity.error.message)}location.href=afterAuth}catch(error){say(error?.message||"Sign-in failed because the authentication request could not complete.",true)}finally{busy(b,false)}};
 $("forgot-form").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(!$("forgot-form").reportValidity())return;busy(b,true,"Sending…");const {error}=await sb.auth.resetPasswordForEmail($("forgot-email").value.trim().toLowerCase(),{redirectTo:redirect()});busy(b,false);if(error){say(error.message,true);return}say("If that email belongs to an account, a password recovery link has been requested.")};
 $("new-password-form").onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(!$("new-password-form").reportValidity())return;const p=$("new-password").value;if(p!==$("new-password-confirm").value){say("Passwords do not match.",true);return}busy(b,true,"Updating…");const {error}=await sb.auth.updateUser({password:p});busy(b,false);if(error){say(error.message,true);return}await sb.auth.signOut();history.replaceState(null,"",location.pathname);panel("login");say("Password updated. Sign in with your new password.")};
 }catch(error){
  document.documentElement.dataset.authBoot="error";
  say("Authentication initialization failed: "+(error?.message||String(error)),true);
 }
}
