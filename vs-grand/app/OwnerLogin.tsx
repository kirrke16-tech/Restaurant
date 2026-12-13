'use client'
import {useState} from 'react'
import {KeyRound} from 'lucide-react'
function PinForm({mode,data,refresh}:any){
 const [message,M]=useState(''),[busy,B]=useState(false)
 const link=mode==='link',create=mode==='create',change=mode==='change',invite=mode==='invite'
 const field=(name:string,label:string)=><label>{label}<input name={name} type="password" inputMode="numeric" required pattern="[0-9]{6,12}" maxLength={12} autoComplete={name==='code'?'current-password':'new-password'} placeholder="6–12 digits"/></label>
 async function submit(e:any){
 e.preventDefault()
 const form=e.currentTarget,values=Object.fromEntries(new FormData(form))
 const action=e.nativeEvent.submitter?.value==='remove'?'remove':mode
 if(action==='remove'&&!confirm('Remove dashboard access for '+values.name+'?'))return
 if((create||change)&&values.next!==values.confirm)return M('The PINs do not match.')
 B(true);M('')
 try{
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values,action})})
 const result=await r.json()
 if(!result.ok)return M(result.message||'Please try again.')
 form.reset()
 if(invite)return M(result.invite?'Share privately with '+values.name+' · '+result.invite+' · Valid for 30 minutes.':'Access removed.')
 if(change)M('PIN changed successfully.')
 await refresh()
 }catch{M('Connection failed. Try again.')}finally{B(false)}
 }
 return <form className="ownerLogin" onSubmit={submit}>
 <h3><KeyRound/>{invite?'Manage team access':change?'Change PIN':create?'Create PIN':link?'Link mobile number':'Mobile + PIN'}</h3>
 <p>{invite?'Invite a trusted person to manage orders, payments, sales and menu items. Use the same username to remove access.':change?'Signed in as '+data.account:create?'First owner setup uses the username owner and a private setup code. Team members need an invitation.':link?'Enter your existing username and PIN to link your number once.':'Use your linked number. If you previously signed in with a username, choose Link mobile first.'}</p>
 {(invite||create||link)&&<label>Username<input name={invite?'name':'username'} required pattern="[a-zA-Z0-9_]{3,24}" defaultValue={!invite&&(!create||!data.legacy)?'owner':''} autoCapitalize="none" autoComplete="username"/></label>}
 {!change&&!invite&&<label>Mobile number<div className="mobileField"><span>+91</span><input type="tel" inputMode="tel" required name="mobile" autoComplete="tel-national" placeholder="10-digit mobile number" maxLength={18}/></div></label>}
 {create&&<label>Setup or invitation code<input name="invite" required autoComplete="off" autoCapitalize="none" spellCheck={false}/></label>}
 {!invite&&!create&&field('code',change?'Current PIN':'PIN')}
 {(create||change)&&<>{field('next','New PIN')}{field('confirm','Confirm new PIN')}</>}
 <div role="status" aria-live="polite">{message}</div>
 <button disabled={busy} className="dark full">{busy?'Please wait…':invite?'Generate invitation':change?'Change PIN':create?'Create PIN':link?'Link and sign in':'Sign in'}</button>
 {invite&&<button value="remove" disabled={busy}>Remove access</button>}
 </form>
}
export function SettingsPanel({data,refresh}:any){
 return <><details><summary>Change PIN</summary><PinForm mode="change" data={data} refresh={refresh}/></details>
 {data.account==='owner'&&<details><summary>Invite or remove a person</summary><PinForm mode="invite" data={data} refresh={refresh}/></details>}</>
}
export default function OwnerLogin({data,refresh}:any){
 const [mode,set]=useState('')
 const active=mode||(data.legacy?'mobile':'create')
 return <><div className="pinTabs">{[['mobile','Sign in'],['link','Link mobile'],['create','Create PIN']].map(([id,text])=><button key={id} className={active===id?'dark':''} onClick={()=>set(id)}>{text}</button>)}</div>
 {<PinForm key={active} mode={active} data={data} refresh={refresh}/>}</>
}
