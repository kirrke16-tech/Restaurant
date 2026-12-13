// @ts-nocheck
'use client'
import {useState as S,useEffect as E,useRef} from 'react'
import {BellRing,ShoppingBag,Utensils,Search,Clock3,ConciergeBell,Armchair,Settings,Plus,Minus,X,Check,Leaf} from 'lucide-react'
import OwnerLogin,{SettingsPanel} from './OwnerLogin'
import QR from 'qrcode'
import {seed} from './menu'
function Code({url}){let [src,set]=S('');E(()=>{QR.toDataURL(url,{width:400}).then(set)},[url]);return src?<img width="200" src={src} alt="Scan QR"/>:null}
const time=t=>new Date(t).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
function Estimate({a,stamp,edit,api,busy}){
if(a.call)return null
const left=Math.ceil((a.eta-stamp)/60000)
return <div className="estimate"><strong><Clock3/> {a.eta?'Estimated ready at '+time(a.eta):'Preparation time'}</strong>
<p>{a.eta?(left>0?left+' min remaining':'Estimated time reached · Check with staff'):a.done?'No estimate provided':'Waiting for the kitchen estimate'}</p>
{edit&&<form onSubmit={e=>{e.preventDefault();api('eta',{id:a.id,minutes:Number(e.currentTarget.elements.minutes.value)})}}>
<input name="minutes" type="number" min="1" max="720" required placeholder="Minutes from now" aria-label="Minutes from now"/><button disabled={busy}>{a.eta?'Update time':'Set time'}</button></form>}</div>
}
function Earnings({rows,stamp}){
const today=new Date(stamp+19800000).toISOString().slice(0,10)
const money=n=>'₹'+n.toLocaleString('en-IN')
return <section className="sales"><div>Today<strong>{money(rows.find(r=>r.day===today)?.amount||0)}</strong></div>
<div>Total earnings<strong>{money(rows.reduce((s,r)=>s+r.amount,0))}</strong></div>
<details><summary>Day-wise earnings</summary><p>Confirmed payments · Indian Standard Time</p>
{rows.length?<table><thead><tr><th>Date</th><th>Bills</th><th>Amount</th></tr></thead><tbody>{rows.map(r=><tr key={r.day}><td>{r.day.split('-').reverse().join('/')}</td><td>{r.bills}</td><td>{money(r.amount)}</td></tr>)}</tbody></table>:<p>No paid bills yet.</p>}</details></section>
}
export default function Page(){
const [d,D]=S({config:{items:seed},events:[]}),[tab,T]=S(1),[now,N]=S(''),[panel,P]=S(''),[cart,C]=S({}),[mode,M]=S('Dining'),[cat,K]=S('All'),[q,Q]=S(''),[veg,V]=S(false),[num,U]=S(''),[qr,R]=S(1),[busy,B]=S(false),[err,H]=S('')
const seq=useRef(0)
async function api(action='',extra={}){
let n=++seq.current
if(action)B(true)
try{
let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:localStorage.vsorder,action,...extra})})
let data=await r.json()
if(data.error)throw Error()
if(action==='order'){localStorage.vsorder=data.order.id;C({});P('Bill')}
if(action==='call'){P('Waiter requested');data.order=d.order}
if(n===seq.current||action)D(data)
H('')
}catch{H('Could not sync. Check your connection and try again.')}finally{if(action)B(false)}
}
E(()=>{T(Math.min(999,Math.max(1,parseInt(new URLSearchParams(location.search).get('table'))||1)));api();N(time(Date.now()));let i=setInterval(()=>{N(time(Date.now()));api()},6000);return()=>clearInterval(i)},[])
let {config:f,order:o}=d,items=f.items.filter(i=>!i.hide),lines=items.filter(i=>cart[i.id]),total=lines.reduce((s,i)=>s+i.price*cart[i.id],0),count=lines.reduce((s,i)=>s+cart[i.id],0)
function qty(i){let a=cart[i.id]||0,add=v=>C({...cart,[i.id]:Math.min(99,a+v)});return a?<div className="step"><button onClick={()=>add(-1)}><Minus/></button>{a}<button onClick={()=>add(1)}><Plus/></button></div>:<button className="add" onClick={()=>add(1)}>Add <Plus/></button>}
function save(changes){api('save',{config:{...f,...changes}})}
const payurl=o&&f.upi?'upi://pay?pa='+encodeURIComponent(f.upi)+'&pn=VS%20Grand&am='+o.total+'&cu=INR&tn=VS%20Grand%20'+o.id.slice(2,10):''
const receipt=a=>'VS Grand • '+a.id.slice(2,10)+'\n'+new Date(a.time).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' • Table '+a.table+' • '+a.mode+'\n'+a.lines.map(i=>i.q+' × '+i.name+'  ₹'+i.price*i.q).join('\n')+'\nTotal ₹'+a.total+' • '+a.pay+(a.done?' • Paid':' • Pending')
let filtered=items.filter(i=>(cat==='All'||i.cat===cat)&&(!veg||i.veg)&&i.name.toLowerCase().includes(q.trim().toLowerCase()))
return <><header><nav><div className="brand"><ConciergeBell/>VS Grand</div><span className="clock"><Clock3/>{now}</span><button className="wait" disabled={busy} onClick={()=>api('call',{table:tab})}><BellRing/>Call waiter</button><button className="dark" onClick={()=>P(o?'Bill':'Your order')}><ShoppingBag/><span className="label">Order</span>{o?'1':count}</button></nav></header>
<main><section><div><small><Armchair/> TABLE {String(tab).padStart(2,'0')}</small><h1>Our Menu</h1></div><div className="switch">{['Dining','Packing'].map((m,j)=><button key={m} className={mode===m?'active':''} onClick={()=>M(m)}>{j?<ShoppingBag/>:<Utensils/>}{m}</button>)}</div></section>
<div className="filters"><label><Search/><input placeholder="Search dishes..." value={q} onChange={e=>Q(e.target.value)}/></label><button onClick={()=>V(!veg)} aria-pressed={veg}><Leaf/>Veg only <i className={veg?'on':''}/></button></div>
<div className="cats">{['All',...new Set(items.map(i=>i.cat))].map(c=><button key={c} className={c===cat?'dark':''} onClick={()=>K(c)}>{c}</button>)}</div>
{err&&<p>{err}</p>}
<div className="grid">{filtered.map(i=><article key={i.id}>{i.id<9?<img src={'/'+i.id+'.webp'} alt={i.name}/>:<div className="blank"><ConciergeBell/></div>}<div className="body"><div><b className={i.veg?'green':'red'} title={i.veg?'Veg':'Non-veg'}>●</b>{i.id===0&&<em>★ Bestseller</em>}</div><h3>{i.name}</h3><p>{i.desc}</p><footer><strong>₹{i.price}</strong>{qty(i)}</footer></div></article>)}</div>
{!filtered.length&&<p>No dishes found. Try another search or category.</p>}
<button className="owner" onClick={()=>P('Owner dashboard')}><Settings/>Owner dashboard</button>
{(count>0||o)&&<button className="bar dark" onClick={()=>P(o?'Bill':'Your order')}><ShoppingBag/>{o?(o.done?'Paid · View bill':'View current order'):count+' items · View order'} <strong>₹{o?.total??total}</strong></button>}</main>
{panel&&<aside onClick={()=>P('')}><div className="sheet" onClick={e=>e.stopPropagation()}><footer><h2>{panel}</h2><button onClick={()=>P('')}><X/></button></footer>{err&&<p>{err}</p>}
{panel==='Waiter requested'&&<p>Table {tab} · Your request has been sent to the staff.</p>}
{panel==='Your order'&&<>{mode} · Table {tab}{lines.map(i=><footer key={i.id}>{i.name} · ₹{i.price*cart[i.id]}{qty(i)}</footer>)}{count?<><h3>Total ₹{total}</h3><p>Choose payment to place your order</p>{['UPI','Cash'].map(pay=><button className="full dark" key={pay} disabled={busy||pay==='UPI'&&!f.upi} onClick={()=>api('order',{cart,table:tab,mode,pay})}>{pay}{pay==='UPI'&&!f.upi?' · Not configured':''}</button>)}</>:<p>Your order is empty.</p>}</>}
{panel==='Bill'&&o&&<><Estimate a={o} stamp={d.serverTime}/><pre>{receipt(o)}</pre>{o.done?<><h3>WhatsApp receipt</h3><input type="tel" placeholder="10-digit WhatsApp number" value={num} onChange={e=>U(e.target.value)}/>{/^[6-9]\d{9}$/.test(num)&&<a className="dark" href={'https://wa.me/91'+num+'?text='+encodeURIComponent(receipt(o))} target="_blank">Open WhatsApp & press Send</a>}<button onClick={()=>{localStorage.removeItem('vsorder');D({...d,order:null});P('')}}>Start new order</button></>:<>{o.pay==='UPI'&&payurl?<><a className="dark" href={payurl}>Pay ₹{o.total} with UPI</a><Code url={payurl}/><p>VS Grand · {f.upi} {f.phone}</p></>:<p>Please pay the staff at your table.</p>}Waiting for staff to confirm payment.</>}</>}
{panel==='Owner dashboard'&&(!d.admin?<OwnerLogin data={d} refresh={()=>api()}/>:<>
<button onClick={()=>{api('logout');P('')}}>Sign out</button><SettingsPanel data={d} refresh={()=>api()}/><Earnings rows={d.sales} stamp={d.serverTime}/><h3>Orders & waiter calls · {now}</h3>{!d.events.some(a=>!a.done)&&<p>No pending requests</p>}
{d.events.filter(a=>!a.done).map(a=><div className="box" key={a.id}><pre>{a.call?'Waiter · Table '+a.table+' · '+time(a.time):receipt(a)}</pre><Estimate a={a} stamp={d.serverTime} edit api={api} busy={busy}/><button className="dark" disabled={busy} onClick={()=>{if(a.call||confirm('Received ₹'+a.total+' via '+a.pay+'?'))api('close',{id:a.id})}}>{a.call?'Handled':'Confirm payment'}</button></div>)}
{d.account==='owner'&&<details><summary>UPI settings</summary><form onSubmit={e=>{e.preventDefault();save(Object.fromEntries(new FormData(e.target)))}}><input name="upi" pattern="[^ @]+@[^ @]+" placeholder="UPI ID" defaultValue={f.upi}/><input name="phone" pattern="[0-9]{10}" placeholder="Linked mobile number" defaultValue={f.phone}/><button disabled={busy}>Save details</button><p>Payments use the UPI ID. {f.upi||'UPI is off.'}</p></form></details>}
<details><summary>Manage menu</summary><form onSubmit={e=>{e.preventDefault();let a=Object.fromEntries(new FormData(e.target));save({items:[{...a,id:Date.now(),price:Number(a.price),veg:!!a.veg},...f.items]});e.target.reset();K('All')}}>{['name','price','cat','desc'].map((x,j)=><input key={x} name={x} type={j===1?'number':'text'} min="1" required={j!==3} placeholder={['Dish name','Price ₹','Category','Description'][j]}/>)}<label><input type="checkbox" name="veg"/> Vegetarian</label><button disabled={busy} className="dark">Add dish</button></form>{f.items.map(i=><footer key={i.id}>{i.name} ₹{i.price}<button disabled={busy} onClick={()=>save({items:f.items.map(a=>a.id===i.id?{...i,hide:!i.hide}:a)})}>{i.hide?'Show':'Hide'}</button></footer>)}</details>
<details><summary>Table QR codes</summary>Table number<input type="number" min="1" max="999" value={qr} onChange={e=>R(e.target.value)}/>{qr>=1&&qr<=999&&<div className="print"><h2>VS Grand</h2><Code url={location.origin+'/?table='+qr}/><h3>Table {qr} · Scan to order</h3></div>}<button onClick={()=>window.print()}>Print QR</button></details>
<details><summary>Paid bills</summary>{d.events.filter(a=>a.done&&!a.call).map(a=><div key={a.id}><pre>{receipt(a)}</pre><Estimate a={a} stamp={d.serverTime} edit api={api} busy={busy}/></div>)}</details></>)}</div></aside>}</>}
