async function encode(pin:string,salt=crypto.randomUUID()){
 const bytes=new TextEncoder()
 const secret=await crypto.subtle.importKey('raw',bytes.encode(pin),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes.encode(salt),iterations:100000,hash:'SHA-256'},secret,256)
 return {salt,hash:btoa(String.fromCharCode(...new Uint8Array(bits)))}
}
async function matches(pin:string,key:any){
 if(!key||typeof pin!=='string'||!/^\d{6,12}$/.test(pin))return false
 if(typeof key==='string')return key===pin
 return !!key.hash&&key.hash===(await encode(pin,key.salt)).hash
}
export async function authorize(req:Request,b:any,e:any,db:any,get:any,put:any){
 const raw=req.headers.get('cookie')?.match(/(?:^|; *)__Host-vsowner=([a-z0-9_]{3,24})\.([a-f0-9-]{36})/)
 const account=raw?.[1]||'owner',token=raw?.[2]
 const session=token?await get('session:'+account):null
 const admin=!!(session&&token===session.token&&session.until>Date.now())
 const mobile=String(b.mobile||'').replace(/[\s()-]/g,'').replace(/^(?:\+91|91)(?=\d{10}$)/,'')
 const invalid='Check your mobile number and PIN. For first-time access, use Link mobile.'
 const fail=(message:string)=>({response:Response.json({message})})
 const lookup="SELECT id FROM records WHERE (id='key' OR id LIKE 'member:%') AND json_extract(val,'$.mobile')=?"
 const unique=" NOT EXISTS ("+lookup+")"
 if(['mobile','link','create'].includes(b.action)&&! /^[6-9]\d{9}$/.test(mobile))return fail('Enter a valid 10-digit Indian mobile number.')
 let requested=b.action==='change'?account:String(b.username||'owner').trim().toLowerCase()
 if(b.action==='mobile'){
 const match=await db.prepare(lookup).bind(mobile).first()
 if(!match)return fail(invalid)
 requested=match.id==='key'?'owner':match.id.slice(7)
 }
 const name=['mobile','link','create','change'].includes(b.action)?requested:'owner'
 if(!/^[a-z0-9_]{3,24}$/.test(name))return {response:Response.json({message:'Check the username.'})}
 const keyId=name==='owner'?'key':'member:'+name
 const key=await get(keyId)
 const legacy=!!key
 const cookie=(id:string,seconds:number)=>'__Host-vsowner='+id+'; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age='+seconds
 if(b.action==='logout'){
 if(admin)await db.prepare("DELETE FROM records WHERE id=? AND json_extract(val,'$.token')=?").bind('session:'+account,token).run()
 return {admin:false,legacy,clear:cookie('',0)}
 }
 if(!['mobile','link','create','change','invite','remove'].includes(b.action))return {admin,legacy,account:admin?account:null}

 const limit=async(name:string,ms:number,max:number)=>{
 const bucket=Math.floor(Date.now()/ms)
 const result=await db.prepare("INSERT INTO records(id,val) VALUES(?,json_array(?,1)) ON CONFLICT(id) DO UPDATE SET val=json_array(?,CASE WHEN json_extract(val,'$[0]')=? THEN json_extract(val,'$[1]')+1 ELSE 1 END) RETURNING val").bind(name,bucket,bucket,bucket).first()
 return JSON.parse(result.val)[1]<=max
 }
 const ok=(extra={})=>({response:Response.json({ok:true,...extra},{headers:{'Cache-Control':'no-store'}})})
 if(b.action==='invite'||b.action==='remove'){
 if(!admin||account!=='owner'||!key)return fail('Owner sign-in required.')
 const name=String(b.name||'').trim().toLowerCase()
 if(!/^[a-z0-9_]{3,24}$/.test(name)||name==='owner')return fail('Choose a different username, 3–24 letters, numbers or underscores.')
 const target='member:'+name
 if(b.action==='remove'){
 await db.prepare('DELETE FROM records WHERE id IN (?,?)').bind(target,'session:'+name).run()
 return ok()
 }
 const invite=crypto.randomUUID().replaceAll('-','').slice(0,16)
 const row=await db.prepare("INSERT INTO records VALUES(?,?) ON CONFLICT(id) DO UPDATE SET val=excluded.val WHERE json_extract(val,'$.invite') IS NOT NULL RETURNING id").bind(target,JSON.stringify({invite,expires:Date.now()+1800000})).first()
 return row?ok({invite}):fail('Username already registered.')
 }
 if(['create','change','link','mobile'].includes(b.action)){
 if(!key&&b.action!=='create')return fail(invalid)
 if(!key&&name!=='owner')return fail('Check your invitation.')
 if(!await limit('pin-attempt:'+name,300000,8))return fail('Too many attempts. Try again in five minutes.')
 const valid=typeof b.next==='string'&&/^\d{6,12}$/.test(b.next)&&b.next===b.confirm
 if(b.action==='create'){
 if(!valid)return fail('Enter matching PINs of 6–12 digits.')
 const first=name==='owner'
 if(first?(key||!e.OWNER_SETUP_CODE||b.invite!==e.OWNER_SETUP_CODE):(!key?.invite||key.invite!==b.invite||key.expires<Date.now()))return fail('Check the username and setup or invitation code.')
 const value=JSON.stringify({...await encode(b.next),mobile})
 const row=first?await db.prepare("INSERT OR IGNORE INTO records SELECT 'key',? WHERE "+unique+' RETURNING id').bind(value,mobile).first():await db.prepare('UPDATE records SET val=? WHERE id=? AND val=? AND '+unique+' RETURNING id').bind(value,keyId,JSON.stringify(key),mobile).first()
 if(!row)return fail('Mobile number or code already used. Try signing in.')
 }else{
 if(!await matches(b.code,key))return fail(b.action==='link'?'Check your username and existing PIN.':invalid)
 if(b.action==='mobile'&&key.mobile!==mobile)return fail(invalid)
 if(b.action==='change'){
 if(!admin||account!==name)return fail('Please sign in again.')
 if(!valid||b.code===b.next)return fail('Choose a different PIN and enter it twice.')
 const row=await db.prepare('UPDATE records SET val=? WHERE id=? AND val=? RETURNING id').bind(JSON.stringify({...await encode(b.next),mobile:key.mobile}),keyId,JSON.stringify(key)).first()
 if(!row)return fail('Please sign in again.')
 }else if(b.action==='link'){
 if(key.mobile)return fail('Already linked. Sign in with your registered mobile number.')
 const value=JSON.stringify({...await encode(b.code),mobile})
 const updated=await db.prepare('UPDATE records SET val=? WHERE id=? AND val=? AND '+unique+' RETURNING id').bind(value,keyId,JSON.stringify(key),mobile).first()
 if(!updated)return fail('Unable to link this number. Check whether it is already registered.')
 }
 }
 }else return fail(invalid)
 const id=crypto.randomUUID()
 await put('session:'+name,{token:id,until:Date.now()+28800000})
 return {response:Response.json({ok:true},{headers:{'Set-Cookie':cookie(name+'.'+id,28800)}})}
}
