const enc=new TextEncoder();
export const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
export const un64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
export function request(hash,now=Date.now()){
 const p=new URLSearchParams(hash.replace(/^#/,'')),state=p.get('state'),expires=Number(p.get('expires')),pub=p.get('pub');
 if(!state||!/^[A-Za-z0-9_-]{43}$/.test(state)||!pub||pub.length>256||!Number.isSafeInteger(expires)||expires<now||expires>now+600000)throw Error('앱에서 연결을 다시 시작해 주세요. 요청이 만료됐거나 올바르지 않습니다.');
 return{state,expires,pub};
}
export async function seal(r,session){
 if(r.expires<Date.now())throw Error('연결 요청이 만료됐습니다. 앱에서 다시 시작해 주세요.');
 const ephemeral=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const peer=await crypto.subtle.importKey('spki',un64(r.pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
 const shared=await crypto.subtle.deriveBits({name:'ECDH',public:peer},ephemeral.privateKey,256);
 const material=await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:un64(r.state),info:enc.encode('UnifiedIoT CHome link v1')},material,{name:'AES-GCM',length:256},false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(`v1|${r.state}|${r.expires}`)},key,enc.encode(JSON.stringify(session)));
 const q=new URLSearchParams({state:r.state,pub:b64(await crypto.subtle.exportKey('spki',ephemeral.publicKey)),iv:b64(iv),data:b64(data)});
 return 'unifiediot://chome-link#'+q;
}
