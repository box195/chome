import{request,seal}from'./widget-crypto.mjs';
import{initializeApp}from'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import{getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged}from'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const $=id=>document.getElementById(id);let r,user,busy=false,used=false;
try{r=request(location.hash);}catch(e){$('message').textContent=e.message;$('account').textContent='앱에서 연결을 시작하세요';}
const app=initializeApp({apiKey:'AIzaSyBeA0nsSOJ9HbV7ZLt4XAcgYX6uWfP7ANo',authDomain:'chome-a8970.firebaseapp.com',databaseURL:'https://chome-a8970-default-rtdb.firebaseio.com',projectId:'chome-a8970',appId:'1:280390101020:web:9b34e433a1ab2f4a0797d9'}),auth=getAuth(app);
function redraw(){const valid=r&&r.expires>Date.now()&&!used;$('login').disabled=!valid||busy;$('link').disabled=!valid||busy||!user;$('account').textContent=user?(user.email||'Google 계정 연결됨'):'CHome 소유자 계정으로 로그인하세요';if(r&&!valid&&!used)$('message').textContent='요청이 만료됐습니다. 앱에서 다시 시작하세요.';}
onAuthStateChanged(auth,u=>{user=u;redraw();});setInterval(redraw,1000);
$('login').onclick=async()=>{busy=true;redraw();try{const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,provider);$('message').textContent='계정을 확인하고 아래 연결 버튼을 눌러주세요.';}catch(e){$('message').textContent='Google 로그인을 완료하지 못했습니다. 브라우저의 팝업 허용을 확인하세요.';}finally{busy=false;redraw();}};
$('link').onclick=async()=>{if(!r||!user||busy||used)return;const owner=user;busy=true;redraw();try{
 if(!owner.providerData.some(p=>p.providerId==='google.com'))throw Error('Google 계정으로 로그인해 주세요.');
 // Verify existing owner rules before handing off a session. Never write to RTDB.
 const token=await owner.getIdToken(true),response=await fetch('https://chome-a8970-default-rtdb.firebaseio.com/clients/'+encodeURIComponent(owner.uid)+'/status.json?auth='+encodeURIComponent(token),{cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error('CHome 상태 조회 권한이 없습니다. PC 소유자 계정인지 확인하세요.');if(!await response.json())throw Error('이 계정에 연결된 PC 상태가 없습니다. PC에서 연결한 소유자 계정을 선택하세요.');
 if(auth.currentUser?.uid!==owner.uid)throw Error('계정이 변경됐습니다. 다시 연결해 주세요.');const target=await seal(r,{uid:owner.uid,refresh_token:owner.refreshToken});used=true;
 $('return').href=target;$('return').hidden=false;$('message').textContent='연결 준비 완료. 아래 버튼을 눌러 내 IoT로 돌아가세요.';
 }catch(e){$('message').textContent=e.code?'CHome 상태를 읽지 못했습니다. PC 소유자 계정인지 확인하세요.':e.message;}finally{busy=false;redraw();}};
