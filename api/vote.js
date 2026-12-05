const {createClient}=require('@supabase/supabase-js');
const hits=new Map();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).end();
 const ip=(req.headers['x-forwarded-for']||'x').split(',')[0],now=Date.now();
 const h=(hits.get(ip)||[]).filter(t=>now-t<600000);
 if(h.length>=200)return res.status(429).json({error:'Too many votes from this connection. Please try again in a few minutes.'});
 hits.set(ip,h.concat(now));
 const {device,nominee_id}=req.body||{};
 if(!UUID.test(String(nominee_id))||!/^[A-Za-z0-9-]{16,64}$/.test(String(device)))return res.status(400).json({error:'Invalid request.'});
 const s=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
 const {data,error}=await s.rpc('cast_free_vote',{p_device:device,p_nominee:nominee_id});
 if(error)return res.status(500).json({error:'Something went wrong. Please try again.'});
 if(data==='ok')return res.json({ok:true});
 if(data.startsWith('already:'))return res.json({already:true,nominee_id:data.slice(8)});
 res.status(400).json({error:{closed:'Voting is closed.',bad_nominee:'That nominee is not available.'}[data]||'Failed.'});
};
