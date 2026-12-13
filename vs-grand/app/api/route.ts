import {authorize} from './auth'
import {seed} from '../menu'
import {env} from 'cloudflare:workers'
export async function POST(req:Request){
const db=(env as any).DB, b=await req.json() as any, reply=Response.json.bind(Response)
const get=async(k:string)=>JSON.parse((await db.prepare("SELECT val FROM records WHERE id=?").bind(k).first())?.val||'null')
const put=(k:string,v:any)=>db.prepare("INSERT OR REPLACE INTO records VALUES(?,?)").bind(k,JSON.stringify(v)).run()
if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
const auth=await authorize(req,b,env,db,get,put)
if(auth.response)return auth.response
const {admin,legacy}=auth
let config=await get('menu')||{items:seed,upi:'',phone:''}
if(b.action==='save'&&admin){config=auth.account==='owner'?b.config:{...config,items:b.config.items};await put('menu',config)}
if(b.action==='close'&&admin&&/^o-/.test(b.id)){
await db.prepare("UPDATE records SET val=json_set(val,'$.done',json('true'),'$.paidAt',?) WHERE id=? AND json_extract(val,'$.done') IS NULL").bind(Date.now(),b.id).run()}
if(admin&&b.action==='eta'&&/^o-/.test(b.id)&&Number.isInteger(b.minutes)&&b.minutes>=1&&b.minutes<=720){
await db.prepare("UPDATE records SET val=json_set(val,'$.eta',?) WHERE id=? AND json_extract(val,'$.call')=0").bind(Date.now()+60000*b.minutes,b.id).run()}
let id=b.order
if(b.action==='call'||b.action==='order'){
id='o-'+crypto.randomUUID()
let lines=config.items.filter((i:any)=>!i.hide&&Number.isInteger(b.cart?.[i.id])&&b.cart[i.id]>0&&b.cart[i.id]<=99).map((i:any)=>({...i,q:b.cart[i.id]}))
if(b.action==='order'&&!lines.length)return reply({error:true})
await put(id,{id,time:Date.now(),table:Number(b.table)||1,call:b.action==='call',mode:b.mode,pay:b.pay,lines,total:lines.reduce((s:number,i:any)=>s+i.price*i.q,0)})
}
const sales=admin?(await db.prepare(`
SELECT date(coalesce(json_extract(val,'$.paidAt'),json_extract(val,'$.time'))/1000,'unixepoch','+330 minutes') AS day,
count(*) AS bills,sum(json_extract(val,'$.total')) AS amount
FROM records WHERE id LIKE 'o-%' AND json_extract(val,'$.done')=1 AND json_extract(val,'$.call')=0
GROUP BY day ORDER BY day DESC`).all()).results:[]
return reply({account:auth.account,sales,serverTime:Date.now(),config,admin,legacy,order:typeof id==='string'&&id.startsWith('o-')?await get(id):null,events:admin?(await db.prepare("SELECT val FROM records WHERE id LIKE 'o-%' ORDER BY coalesce(json_extract(val,'$.done'),0), rowid DESC LIMIT 200").all()).results.map((r:any)=>JSON.parse(r.val)):[]},{headers:auth.clear?{"Set-Cookie":auth.clear}:{}})
}
