(async function(){
var $=function(s){return document.querySelector(s);};
var esc=function(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
if(typeof SUPABASE_URL==='undefined'||SUPABASE_URL.indexOf('YOUR_PROJECT')>-1){location.replace('index.html');return;}
var sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
var ses=(await sb.auth.getSession()).data.session; if(!ses){location.replace('index.html');return;}
if(!(await sb.rpc('is_admin')).data){await sb.auth.signOut();location.replace('index.html?denied=1');return;}
sb.auth.onAuthStateChange(function(ev){ if(ev==='SIGNED_OUT') location.replace('index.html'); });
$('#out').onclick=function(){ sb.auth.signOut(); };
$('#who').textContent=ses.user.email;

var STATUS=['new','read','replied','done','archived'];
var T={
 projects:{label:'Projects',order:'sort',asc:1,cols:['title','category','featured','published'],fields:[
  ['title','text','req'],['slug','text','req','Unique, lowercase, e.g. my-project'],['category','select',['data','web','uiux','branding']],['tag','text'],['client','text','','Client or company'],['duration','text','','e.g. Jan 2025 – Mar 2025'],['role','text','','Your role on the project'],
  ['summary','textarea','','Plain text shown on the project card'],['overview','rich','','Keeps your bullets, numbering and formatting'],['request','rich'],['challenge','rich'],['solution','rich'],['results','rich'],
  ['tools','text','','Comma-separated'],['project_url','text','','Main link, shown as a “Visit project” button'],['media','media','','Images, videos, documents and links'],
  ['icon','text','','An emoji, used when there is no image'],['image_url','text','','Optional card thumbnail (defaults to the first image)'],['featured','bool','','Show on home page (first 3 featured)'],['published','bool'],['sort','number']]},
 services:{label:'Services',order:'sort',asc:1,cols:['icon','title','published'],fields:[
  ['title','text','req'],['description','textarea'],['icon','text','','Emoji. Used when no image is set'],['image_url','text','','Optional image. Overrides the icon'],['color','select',['blue','violet','magenta','teal','orange']],['includes','textarea','','Comma-separated list'],['published','bool'],['sort','number']]},
 reviews:{label:'Reviews',cols:['name','rating','message','approved'],fields:[
  ['name','text','req'],['role','text'],['rating','number','req','1 to 5'],['message','textarea','req'],['approved','bool','','Untick to hide from the public site']]},
 bookings:{label:'Bookings',cols:['name','email','preferred_time','status'],fields:[
  ['name','text','req'],['email','text','req'],['preferred_time','text'],['message','textarea'],['status','select',STATUS],['notes','textarea','','Private notes']]},
 quiz_leads:{label:'Project leads',cols:['name','email','budget','status'],fields:[
  ['name','text','req'],['email','text','req'],['phone','text'],['budget','text'],['timeline','text'],['services','json'],['features','json'],['details','textarea'],['status','select',STATUS],['notes','textarea','','Private notes']]},
 contact_messages:{label:'Messages',cols:['name','email','message','status'],fields:[
  ['name','text','req'],['email','text','req'],['message','textarea','req'],['status','select',STATUS],['notes','textarea','','Private notes']]},
 plugins:{label:'Plugins',pk:'key',order:'key',asc:1,cols:['name','key','enabled'],note:'Switch on tools for the public site. <b>config</b>: Google Analytics = measurement ID (G-XXXX); Meta Pixel = pixel ID; Tawk.to = propertyId/widgetId; Custom CSS / JavaScript = the code itself.',fields:[['key','text','req'],['name','text','req'],['enabled','bool'],['config','textarea']]},
 webhooks:{label:'Webhooks',order:'created_at',cols:['name','url','events','active'],note:'Events: <b>booking.created, message.created, lead.created, review.created, post.publish, reminder.due, task.due, ticket.created</b>. Leave events empty to receive all. Works with Zapier, Make, n8n, Discord and similar. The secret is sent in the <b>X-Webhook-Secret</b> header.',fields:[['name','text','req'],['url','text','req','https://…'],['events','text','','Comma-separated'],['secret','text'],['active','bool']]},
 social_posts:{label:'Social posts',cols:['content','platforms','status'],note:'Set status to <b>queued</b> and save: the post is sent to your webhooks (event <b>post.publish</b>) so Zapier/Make/n8n can publish it to each platform. The share buttons open each network pre-filled so you can post manually.',fields:[['content','textarea','req'],['image_url','text','','Paste a URL from Media'],['link_url','text'],['platforms','text','','Comma-separated: x, facebook, linkedin, instagram, telegram, whatsapp'],['status','select',['draft','queued','sent']]]},
 faqs:{label:'Support FAQs',order:'sort',asc:1,cols:['question','published','sort'],note:'Shown in the Help tab of the support chat on every page.',fields:[['question','text','req'],['answer','textarea','req'],['sort','number'],['published','bool']]},
 support_tickets:{label:'Support tickets',order:'created_at',cols:['created_at','name','email','status','priority'],note:'Messages sent from the support chat. Reply to the customer by email, then set the status. Add your reply text in <b>reply</b> to keep a record.',fields:[['name','text','req'],['email','text','req'],['subject','text'],['message','textarea','req'],['page','text'],['status','select',['new','open','waiting','resolved','closed']],['priority','select',['low','med','high']],['reply','textarea','','Your reply (for your records)'],['notes','textarea','','Private notes']]},
 site_pages:{label:'Custom pages',order:'sort',asc:1,cols:['title','slug','show_in_nav','published'],note:'Create a new page. It opens at <b>page.html?p=your-slug</b> and can appear in the menu. Then add its content under <b>Custom sections</b> using the slug as the page.',fields:[['title','text','req'],['slug','text','req','Lowercase letters, numbers, hyphens'],['intro','textarea','','Shown under the title'],['nav_label','text','','Menu text (defaults to the title)'],['show_in_nav','bool'],['published','bool'],['sort','number']]},
 page_sections:{label:'Custom sections',order:'sort',asc:1,cols:['page','heading','layout','placement','published'],note:'Add a new section to any page. <b>Page</b> = home, about, ventures, services, projects, credentials, reviews, contact, or a custom page slug. Body supports blank lines for paragraphs, **bold** and [link text](https://…).',fields:[['page','text','req','e.g. home, about, or a custom slug'],['placement','select',['bottom','top']],['layout','select',['text','image-left','image-right','cta']],['eyebrow','text'],['heading','text','req'],['body','textarea'],['image_url','text','','Optional image'],['button_text','text'],['button_url','text','','https://… or contact.html'],['style','select',['default','alt','accent']],['sort','number'],['published','bool']]},
 credentials:{label:'Credentials',order:'sort',asc:1,cols:['title','type','issuer','year','published'],note:'Shown on the Credentials page and previewed on About. Type decides the section (qualification or certification).',fields:[['type','select',['qualification','certification']],['title','text','req'],['issuer','text','','School or awarding body'],['year','text','','e.g. 2023 or 2021–2024'],['description','textarea'],['credential_url','text','','Link to verify or view'],['image_url','text','','Optional logo/badge URL'],['icon','text','','Emoji if no image'],['sort','number'],['published','bool']]},
 recommendations:{label:'Recommendations',order:'created_at',cols:['name','role','rating','message','approved'],note:'New public submissions arrive <b>unapproved</b>. Tick “approved” to show one on the Credentials page.',fields:[['name','text','req'],['role','text'],['rating','number','','1 to 5'],['message','textarea','req'],['approved','bool']]},
 activity_log:{label:'Activity log',ro:1,order:'created_at',cols:['created_at','kind','message','actor'],note:'Everything that happens: public submissions, your own admin actions, reminders and tasks. Newest first.'},
 page_views:{label:'Page views',ro:1,order:'created_at',cols:['created_at','path','referrer']},
 tasks:{label:'Tasks',qdone:1,order:'due_at',asc:1,cols:['title','due_at','priority','done','source'],fields:[['title','text','req'],['details','textarea'],['due_at','datetime'],['priority','select',['low','med','high']],['done','bool']]},
 reminders:{label:'Reminders',qdone:1,order:'remind_at',asc:1,cols:['title','remind_at','kind','done'],note:'Due reminders show on the bell icon. If pg_cron is enabled, they are also sent to your webhooks (event <b>reminder.due</b>) every 5 minutes.',fields:[['title','text','req'],['remind_at','datetime','req'],['kind','select',['general','booking','lead','task']],['ref','text','','Optional related ID'],['done','bool']]},
 event_handlers:{label:'Event handlers',order:'created_at',cols:['name','event','action','offset_hours','active'],note:'When an event happens, run an action automatically. Use <b>{name}</b> in the title for the person’s name. Offset = hours from the event.',fields:[['name','text','req'],['event','select',['booking.created','lead.created','message.created','review.created','ticket.created','recommendation.created']],['action','select',['create_task','create_reminder']],['title','text','req','e.g. Reply to {name}'],['offset_hours','number'],['active','bool']]},
 settings:{label:'Site settings',pk:'key',order:'key',asc:1,cols:['key','value'],note:'Keys the site uses: <b>footer_text</b>, <b>footer_tagline</b>, <b>hero_lead</b>, <b>cv_url</b> (link to your CV PDF, e.g. copied from Media). Leave a key out to keep the built-in text.',fields:[['key','text','req'],['value','textarea']]},
 admins:{label:'Admins',pk:'email',order:'email',asc:1,cols:['email'],note:'Emails allowed into this panel. The person must also have a user in Supabase Authentication. Never delete your own row.',fields:[['email','text','req']]}
};
var cur,rows=[];
var NAV=[['Dashboard',[['overview','📊','Dashboard'],['reports','📈','Reports'],['activity_log','🕒','Activity log'],['page_views','👁','Page views']]],['Inbox',[['bookings','📅','Bookings'],['quiz_leads','🎯','Project leads'],['contact_messages','✉️','Messages'],['support_tickets','🛟','Support tickets'],['reviews','⭐','Reviews'],['recommendations','💬','Recommendations']]],['Content',[['projects','🗂','Projects'],['credentials','🎓','Credentials'],['services','🛠','Services'],['media','🖼','Media'],['appearance','🎨','Appearance'],['social_posts','📣','Social posts'],['faqs','❓','Support FAQs']]],['Automation',[['advisor','💡','Task advisor'],['tasks','✅','Tasks'],['reminders','⏰','Reminders'],['event_handlers','⚡','Event handlers'],['webhooks','🔗','Webhooks'],['plugins','🧩','Plugins']]],['Pages',[['content','📝','Edit page text'],['page_sections','🧱','Custom sections'],['site_pages','📄','Custom pages']]],['System',[['settings','⚙️','Site settings'],['admins','🔐','Admins']]]];
$('#nav').innerHTML=NAV.map(function(g){return '<h4>'+g[0]+'</h4>'+g[1].map(function(x){return '<button data-t="'+x[0]+'"><span>'+x[1]+'</span>'+x[2]+'</button>';}).join('');}).join('');
$('#nav').onclick=function(e){ var b=e.target.closest('button'); if(b) show(b.dataset.t); };
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show');},2400);}
function mark(t){ document.querySelectorAll('#nav button').forEach(function(b){b.classList.toggle('on',b.dataset.t===t);}); var l=''; NAV.forEach(function(g){g[1].forEach(function(x){if(x[0]===t) l=x[2];});}); $('#ttl').textContent=l||'Dashboard'; document.body.classList.remove('nav-open'); }

async function show(t){
  cur=t; mark(t); killCharts(); location.hash=t; var m=$('#main');
  if(t==='content') return contentEditor(); if(t==='reports') return reports(); if(t==='advisor') return advisorPage(); if(t==='appearance') return appearance(); if(t==='media') return media(); if(t==='overview'||!T[t]) return overview();
  var c=T[t]; m.innerHTML='<div class="bar"><h2>'+c.label+'</h2><input id="q" placeholder="Search…">'+(c.ro?'':'<button class="btn" id="new">+ New</button>')+'</div>'+(c.note?'<div class="note">'+c.note+'</div>':'')+'<div class="tbl'+(c.ro?' ro':'')+'" id="tbl"><p class="muted" style="padding:16px">Loading…</p></div>';
  if($('#new')) $('#new').onclick=function(){ form(null); }; $('#q').oninput=draw;
  var r=await sb.from(t).select('*').order(c.order||'created_at',{ascending:!!c.asc});
  if(r.error){ $('#tbl').innerHTML='<p class="muted" style="padding:16px">'+esc(r.error.message)+' (did you run supabase-admin.sql?)</p>'; return; }
  rows=r.data||[]; draw();
}
function cell(v,k){ if(k&&/_at$/.test(k)&&v) return esc(new Date(v).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})); if(v===true) return '<span class="pill y">yes</span>'; if(v===false) return '<span class="pill n">no</span>'; if(v&&typeof v==='object') v=JSON.stringify(v); return esc(String(v==null?'':v).slice(0,90)); }
function draw(){
  var c=T[cur], q=($('#q').value||'').toLowerCase();
  var list=rows.filter(function(r){return !q||JSON.stringify(r).toLowerCase().indexOf(q)>-1;});
  $('#tbl').innerHTML=list.length?'<table><thead><tr>'+c.cols.map(function(k){return '<th>'+k.replace(/_/g,' ')+'</th>';}).join('')+'<th></th></tr></thead><tbody>'+
   list.map(function(r){return '<tr>'+c.cols.map(function(k){return '<td>'+cell(r[k],k)+'</td>';}).join('')+'<td class="act">'+(T[cur].qdone?'<button class="btn ghost sm" data-k="'+rows.indexOf(r)+'">'+(r.done?'↺ Reopen':'✓ Done')+'</button>':'')+(cur==='social_posts'?shareBtns(r):'')+'<button class="btn ghost sm" data-e="'+rows.indexOf(r)+'">Edit</button><button class="btn danger sm" data-d="'+rows.indexOf(r)+'">Delete</button></td></tr>';}).join('')+'</tbody></table>':'<p class="muted" style="padding:16px">Nothing here yet.</p>';
  $('#tbl').onclick=function(e){ var b=e.target.closest('button'); if(!b) return; if(b.dataset.e!=null) form(rows[b.dataset.e]); if(b.dataset.d!=null) del(rows[b.dataset.d]); if(b.dataset.k!=null){ var rw=rows[b.dataset.k]; sb.from(cur).update({done:!rw.done}).eq('id',rw.id).then(function(){ log((rw.done?'Reopened ':'Completed ')+T[cur].label.toLowerCase()+': '+(rw.title||'')); show(cur); }); } };
}
function form(row){
  var c=T[cur], pk=c.pk||'id', md=$('#modal');
  md.innerHTML='<form class="dlg"><h3>'+(row?'Edit':'New')+' · '+c.label+'</h3>'+c.fields.map(function(f){
    var n=f[0],ty=f[1],v=row?row[n]:undefined,h=f[3]?' <small>('+f[3]+')</small>':'',rq=f[2]==='req'?' required':'';
    if(ty==='bool') return '<label class="chk"><input type="checkbox" name="'+n+'"'+((row?v:true)?' checked':'')+'> '+n.replace(/_/g,' ')+h+'</label>';
    if(ty==='rich') return '<div class="fld"><span class="lbl">'+n.replace(/_/g,' ')+h+'</span><textarea name="'+n+'" data-rich data-ph="Start typing. Use the toolbar, press Tab to indent a list item, or type “- ” or “1. ” to start a list.">'+esc(v)+'</textarea></div>';
    if(ty==='media') return '<div class="fld"><span class="lbl">'+n.replace(/_/g,' ')+h+'</span><textarea name="'+n+'" data-media hidden>'+esc(JSON.stringify(Array.isArray(v)?v:[]))+'</textarea></div>';
    var inp;
    if(ty==='textarea'||ty==='json') inp='<textarea name="'+n+'"'+rq+'>'+esc(ty==='json'&&v!=null?JSON.stringify(v):v)+'</textarea>';
    else if(ty==='select') inp='<select name="'+n+'">'+f[2].map(function(o){return '<option'+(o===v?' selected':'')+'>'+o+'</option>';}).join('')+'</select>';
    else inp=(n==='image_url'?'<span class="up-row"><small class="muted">Upload an image to fill the URL automatically</small><input type="file" accept="image/*" data-up="'+n+'"></span>':'')+'<input name="'+n+'" type="'+(ty==='number'?'number':ty==='datetime'?'datetime-local':'text')+'" value="'+esc(v==null?'':(ty==='datetime'?dtl(v):v))+'"'+rq+((row&&n===pk)?' readonly':'')+'>';
    return '<label>'+n.replace(/_/g,' ')+h+inp+'</label>';
  }).join('')+'<div class="foot"><button type="button" class="btn ghost" id="x">Cancel</button><button class="btn">Save</button></div></form>';
  md.hidden=false; $('#x').onclick=function(){md.hidden=true;}; wireUploads(md); if(window.ProjectEditor) ProjectEditor.mount(md,sb,toast);
  md.querySelector('form').onsubmit=async function(e){
    e.preventDefault(); var fd=new FormData(e.target), o={};
    try{ c.fields.forEach(function(f){ var n=f[0],ty=f[1],v=fd.get(n);
      if(ty==='bool') o[n]=!!e.target.elements[n].checked;
      else if(ty==='datetime') o[n]=v?new Date(v).toISOString():null;
      else if(ty==='number') o[n]=v===''?null:Number(v);
      else if(ty==='json'||ty==='media') o[n]=v.trim()?JSON.parse(v):(ty==='media'?[]:null);
      else o[n]=(v===''&&f[2]!=='req')?null:v; }); }catch(x){ toast('Invalid JSON in a field'); return; }
    var r=row?await sb.from(cur).update(o).eq(pk,row[pk]):await sb.from(cur).insert(o);
    if(r.error){ toast(r.error.message+(cur==='projects'&&/media|role|project_url/.test(r.error.message)?' — run supabase-project-upgrade.sql in the Supabase SQL Editor first':'')); return; }
    md.hidden=true; toast('Saved'); log((row?'Updated ':'Created ')+c.label.toLowerCase()+(o.title||o.name?': '+(o.title||o.name):'')); show(cur);
  };
}
async function del(row){
  var c=T[cur], pk=c.pk||'id';
  if(!confirm('Delete this item? This cannot be undone.')) return;
  var r=await sb.from(cur).delete().eq(pk,row[pk]); if(r.error){ toast(r.error.message); return; }
  toast('Deleted'); log('Deleted '+c.label.toLowerCase()+(row.title||row.name?': '+(row.title||row.name):'')); show(cur);
}

var DAYS=30, charts=[];
function log(m){ try{ sb.from('activity_log').insert({kind:'admin',message:m,actor:ses.user.email}).then(function(){}); }catch(e){} }
function dtl(v){ var d=new Date(v); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,16); }
function killCharts(){ charts.forEach(function(c){c.destroy();}); charts=[]; }
function mk(id,cfg){ var el=document.getElementById(id); if(el&&window.Chart) charts.push(new Chart(el,cfg)); }
function inP(rows,i){ var a=Date.now()-DAYS*(i+1)*864e5, b=Date.now()-DAYS*i*864e5; return rows.filter(function(r){var t=new Date(r.created_at).getTime();return t>=a&&t<b;}); }
function delta(c,p){ if(!p) return c?'new':'–'; var d=Math.round((c-p)/p*100); return (d>0?'+':'')+d+'%'; }
function series(rows){ var step=DAYS>30?7:1,n=Math.ceil(DAYS/step),st=Date.now()-DAYS*864e5,o=new Array(n).fill(0); rows.forEach(function(r){var i=Math.floor((new Date(r.created_at).getTime()-st)/(step*864e5)); if(i>=0&&i<n) o[i]++;}); return o; }
function labels(){ var step=DAYS>30?7:1,n=Math.ceil(DAYS/step),st=Date.now()-DAYS*864e5; return Array.from({length:n},function(_,i){return new Date(st+i*step*864e5).toLocaleDateString(undefined,{month:'short',day:'numeric'});}); }
async function load(){
  var since=new Date(Date.now()-DAYS*2*864e5).toISOString(), R=function(x){return (x&&x.data)||[];};
  var w=function(t,c){return sb.from(t).select(c).gte('created_at',since).order('created_at',{ascending:false}).limit(5000);};
  var np=function(t){return sb.from(t).select('created_at').eq('status','new');};
  var q=await Promise.all([w('page_views','path,created_at'),w('bookings','status,created_at'),w('quiz_leads','status,created_at'),w('contact_messages','status,created_at'),w('reviews','rating,approved,created_at'),
    sb.from('projects').select('title,published,featured,image_url'),sb.from('services').select('published'),sb.from('tasks').select('*'),sb.from('reminders').select('*'),sb.from('social_posts').select('status,created_at'),
    sb.from('webhooks').select('active'),sb.from('plugins').select('key,enabled'),sb.from('activity_log').select('*').order('created_at',{ascending:false}).limit(8),np('bookings'),np('quiz_leads'),np('contact_messages'),np('support_tickets')]);
  var k=['pv','bk','ld','ms','rv','pj','sv','tk','rm','sp','wh','pl','act','pbk','pld','pms','pst'], D={}; k.forEach(function(n,i){D[n]=R(q[i]);}); D.err=q.slice(0,13).some(function(x){return x.error;}); return D;
}
function advise(D){
  var A=[],now=Date.now(),add=function(l,m,go){A.push({l:l,m:m,go:go});}, old=function(r,h){return r.filter(function(x){return now-new Date(x.created_at)>h*36e5;}).length;}, n;
  if(n=old(D.pbk,24)) add('high',n+' booking'+(n>1?'s are':' is')+' still waiting for a reply after 24+ hours.','bookings');
  if(n=old(D.pld,48)) add('high',n+' project lead'+(n>1?'s have':' has')+' not been followed up in 48+ hours.','quiz_leads');
  if(n=old(D.pms,24)) add('med',n+' contact message'+(n>1?'s are':' is')+' unanswered after 24+ hours.','contact_messages');
  if(n=old(D.pst,24)) add('high',n+' support ticket'+(n>1?'s are':' is')+' still unanswered after 24+ hours.','support_tickets');
  if(n=D.tk.filter(function(t){return !t.done&&t.due_at&&new Date(t.due_at)<now;}).length) add('high',n+' task'+(n>1?'s are':' is')+' overdue.','tasks');
  if(n=D.rm.filter(function(r){return !r.done&&new Date(r.remind_at)<=now;}).length) add('med',n+' reminder'+(n>1?'s are':' is')+' due now.','reminders');
  var c=inP(D.pv,0).length,p=inP(D.pv,1).length; if(p>=20&&c<p*.7) add('med','Traffic is down '+Math.round((1-c/p)*100)+'% compared with the previous period.','reports');
  if(c>=50&&inP(D.bk,0).length+inP(D.ld,0).length+inP(D.ms,0).length===0) add('med','Visitors are arriving but nobody enquired this period. Check your contact page and calls to action.','reports');
  if(!D.sp.some(function(x){return now-new Date(x.created_at)<14*864e5;})) add('low','No social post in the last 14 days. Share a project or a review.','social_posts');
  if(!D.wh.some(function(x){return x.active;})) add('low','No active webhooks. Connect one to get alerts and enable cross-posting.','webhooks');
  if(n=D.pj.filter(function(x){return x.published&&!x.image_url;}).length) add('low',n+' published project'+(n>1?'s have':' has')+' no image URL. Visuals lift engagement.','projects');
  if(n=D.pj.filter(function(x){return !x.published;}).length) add('low',n+' project'+(n>1?'s are':' is')+' unpublished drafts.','projects');
  if(n=D.rv.filter(function(x){return !x.approved;}).length) add('low',n+' review'+(n>1?'s are':' is')+' hidden from the public site.','reviews');
  if(!D.pl.some(function(x){return x.key==='google_analytics'&&x.enabled;})) add('low','Google Analytics is off. Enable it under Plugins for deeper reporting.','plugins');
  if(!A.length) add('ok','All clear. Nothing needs attention right now.','overview');
  return A;
}
function adviceHtml(A,lim){ return A.slice(0,lim||99).map(function(x,i){return '<div class="li"><span class="tag '+x.l+'">'+({high:'URGENT',med:'SOON',low:'TIP',ok:'OK'})[x.l]+'</span><div class="m">'+esc(x.m)+'</div><div class="acts"><button class="btn ghost sm" data-go="'+x.go+'">Open</button>'+(x.l==='ok'?'':'<button class="btn ghost sm" data-ta="'+i+'">+ Task</button>')+'</div></div>';}).join(''); }
function wireAdvice(el,A){ el.onclick=async function(e){ var b=e.target.closest('button'); if(!b) return; if(b.dataset.go) show(b.dataset.go);
  if(b.dataset.ta){ var x=A[b.dataset.ta], r=await sb.from('tasks').insert({title:x.m.replace(/\.$/,''),due_at:new Date(Date.now()+864e5).toISOString(),priority:x.l==='high'?'high':'med',source:'advisor'}); toast(r.error?r.error.message:'Task added'); if(!r.error) log('Task created from advisor'); } }; }
async function overview(){
  var m=$('#main'); m.innerHTML='<p class="muted">Loading analytics…</p>'; var D=await load();
  var cnt=function(r){return [inP(r,0).length,inP(r,1).length];}, pv=cnt(D.pv), bk=cnt(D.bk), ld=cnt(D.ld), ms=cnt(D.ms);
  var inq=[bk[0]+ld[0]+ms[0],bk[1]+ld[1]+ms[1]], cr=function(i){return inq[i]&&0||0;};
  var rt=function(i){var r=inP(D.rv,i).filter(function(x){return x.rating;}); return r.length?r.reduce(function(s,x){return s+x.rating;},0)/r.length:0;};
  var conv=pv[0]?inq[0]/pv[0]*100:0, convP=pv[1]?inq[1]/pv[1]*100:0, open=D.tk.filter(function(t){return !t.done;}).length, due=D.rm.filter(function(r){return !r.done&&new Date(r.remind_at)<=Date.now();}).length;
  var K=[['👁','Page views',pv[0],delta(pv[0],pv[1]),'page_views'],['📅','Bookings',bk[0],delta(bk[0],bk[1]),'bookings'],['🎯','Project leads',ld[0],delta(ld[0],ld[1]),'quiz_leads'],['✉️','Messages',ms[0],delta(ms[0],ms[1]),'contact_messages'],
   ['⭐','Avg rating',rt(0)?rt(0).toFixed(1):'–',rt(1)?(rt(0)-rt(1)>=0?'+':'')+(rt(0)-rt(1)).toFixed(1):'–','reviews'],['🔄','Conversion',conv.toFixed(1)+'%',conv||convP?(conv-convP>=0?'+':'')+(conv-convP).toFixed(1)+'pt':'–','reports'],
   ['✅','Open tasks',open,'','tasks'],['⏰','Reminders due',due,'','reminders']];
  var A=advise(D), up=D.rm.filter(function(r){return !r.done;}).sort(function(a,b){return new Date(a.remind_at)-new Date(b.remind_at);}).slice(0,5);
  m.innerHTML=(D.err?'<div class="note">Some analytics tables are missing. Run <b>supabase-dashboard.sql</b> in Supabase to enable all reports.</div>':'')+
   '<div class="bar"><h2>Overview</h2><select id="per"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div>'+
   '<div class="kpis">'+K.map(function(k){var cl=/^\+|^new/.test(k[3])?'up':/^-/.test(k[3])?'down':''; return '<div class="kpi" data-go="'+k[4]+'"><span class="ic">'+k[0]+'</span><div><small>'+k[1]+'</small><b>'+k[2]+'</b></div>'+(k[3]?'<em class="'+cl+'">'+k[3]+'</em>':'')+'</div>';}).join('')+'</div>'+
   '<div class="grid2"><div class="card"><h3>Traffic &amp; inquiries</h3><canvas id="c1"></canvas></div><div class="card"><h3>Inbox status</h3><canvas id="c2"></canvas></div></div>'+
   '<div class="grid2"><div class="card"><h3>Top pages</h3><canvas id="c3"></canvas></div><div class="card"><h3>Feature activity</h3><canvas id="c4"></canvas></div></div>'+
   '<div class="grid2"><div class="card"><h3>Task advisor <button class="btn ghost sm" data-go="advisor">All</button></h3><div id="adv">'+adviceHtml(A,5)+'</div></div>'+
   '<div class="card"><h3>Upcoming reminders <button class="btn ghost sm" data-go="reminders">All</button></h3>'+(up.map(function(r){return '<div class="li"><div class="m">'+esc(r.title)+'<small>'+new Date(r.remind_at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})+'</small></div></div>';}).join('')||'<p class="muted">No reminders scheduled.</p>')+
   '<h3 style="margin-top:16px">Recent activity <button class="btn ghost sm" data-go="activity_log">History</button></h3>'+(D.act.map(function(x){return '<div class="li"><div class="m">'+esc(x.message||x.kind)+'<small>'+esc(x.kind)+' · '+new Date(x.created_at).toLocaleString([],{dateStyle:'short',timeStyle:'short'})+'</small></div></div>';}).join('')||'<p class="muted">Nothing yet.</p>')+'</div></div>';
  $('#per').value=DAYS; $('#per').onchange=function(){ DAYS=+this.value; overview(); };
  m.onclick=function(e){ var g=e.target.closest('[data-go]'); if(g&&!e.target.closest('#adv')) show(g.dataset.go); }; wireAdvice($('#adv'),A);
  var lab=labels(), inqS=series(D.bk.concat(D.ld,D.ms).filter(function(r){return new Date(r.created_at)>Date.now()-DAYS*864e5;}));
  mk('c1',{type:'line',data:{labels:lab,datasets:[{label:'Page views',data:series(D.pv),borderColor:'#4c7fff',backgroundColor:'rgba(76,127,255,.15)',fill:true,tension:.35,yAxisID:'y'},{label:'Inquiries',data:inqS,borderColor:'#f5821f',tension:.35,yAxisID:'y1'}]},
    options:{interaction:{mode:'index',intersect:false},scales:{y:{beginAtZero:true,ticks:{precision:0}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},ticks:{precision:0}}}}});
  var st={}; D.bk.concat(D.ld,D.ms).filter(function(r){return new Date(r.created_at)>Date.now()-DAYS*864e5;}).forEach(function(r){var s=r.status||'new'; st[s]=(st[s]||0)+1;});
  mk('c2',{type:'doughnut',data:{labels:Object.keys(st).length?Object.keys(st):['No data'],datasets:[{data:Object.keys(st).length?Object.values(st):[1],backgroundColor:['#f5821f','#4c7fff','#4fd1c5','#8b5fe8','#6c79a8'],borderWidth:0}]},options:{cutout:'62%'}});
  var tp={}; inP(D.pv,0).forEach(function(r){tp[r.path||'/']=(tp[r.path||'/']||0)+1;}); var tk=Object.entries(tp).sort(function(a,b){return b[1]-a[1];}).slice(0,6);
  mk('c3',{type:'bar',data:{labels:tk.length?tk.map(function(x){return x[0];}):['No data'],datasets:[{label:'Views',data:tk.length?tk.map(function(x){return x[1];}):[0],backgroundColor:'#8b5fe8',borderRadius:6}]},options:{indexAxis:'y',plugins:{legend:{display:false}}}});
  mk('c4',{type:'bar',data:{labels:['Bookings','Leads','Messages','Reviews','Social posts'],datasets:[{label:'This period',data:[bk[0],ld[0],ms[0],inP(D.rv,0).length,inP(D.sp,0).length],backgroundColor:'#f5821f',borderRadius:6},{label:'Previous',data:[bk[1],ld[1],ms[1],inP(D.rv,1).length,inP(D.sp,1).length],backgroundColor:'rgba(155,167,209,.35)',borderRadius:6}]},options:{scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});
}
async function advisorPage(){
  var m=$('#main'); m.innerHTML='<p class="muted">Analysing…</p>'; var D=await load(), A=advise(D);
  m.innerHTML='<div class="bar"><h2>Task advisor</h2><button class="btn ghost" id="rf">Re-analyse</button></div><div class="note">Rules run on your live data each time you open this page: unanswered inquiries, overdue tasks, traffic changes, content gaps and setup tips. Use <b>+ Task</b> to turn any advice into a tracked task.</div><div class="card" id="adv">'+adviceHtml(A)+'</div>';
  $('#rf').onclick=advisorPage; wireAdvice($('#adv'),A);
}
async function reports(){
  var m=$('#main'); m.innerHTML='<p class="muted">Building report…</p>'; var D=await load(), c=function(r){return [inP(r,0).length,inP(r,1).length];};
  var rt=function(i){var r=inP(D.rv,i).filter(function(x){return x.rating;}); return r.length?(r.reduce(function(s,x){return s+x.rating;},0)/r.length).toFixed(2):'–';};
  var rows=[['Page views'].concat(c(D.pv)),['Bookings'].concat(c(D.bk)),['Project leads'].concat(c(D.ld)),['Contact messages'].concat(c(D.ms)),['Reviews received'].concat(c(D.rv)),['Social posts'].concat(c(D.sp))].map(function(r){return [r[0],r[1],r[2],delta(r[1],r[2])];});
  rows.push(['Average rating',rt(0),rt(1),'']);
  var inv=[['Projects',D.pj.length,D.pj.filter(function(x){return x.published;}).length+' published · '+D.pj.filter(function(x){return x.featured;}).length+' featured · '+D.pj.filter(function(x){return !x.image_url;}).length+' without image'],
   ['Services',D.sv.length,D.sv.filter(function(x){return x.published;}).length+' published'],['Tasks',D.tk.length,D.tk.filter(function(x){return x.done;}).length+' done · '+D.tk.filter(function(x){return !x.done;}).length+' open'],
   ['Reminders',D.rm.length,D.rm.filter(function(x){return !x.done;}).length+' pending'],['Webhooks',D.wh.length,D.wh.filter(function(x){return x.active;}).length+' active'],['Plugins',D.pl.length,D.pl.filter(function(x){return x.enabled;}).length+' enabled']];
  var tb=function(h,r){return '<div class="tbl" style="margin-bottom:18px"><table><thead><tr>'+h.map(function(x){return '<th>'+x+'</th>';}).join('')+'</tr></thead><tbody>'+r.map(function(x){return '<tr>'+x.map(function(y){return '<td>'+esc(y)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';};
  m.innerHTML='<div class="bar"><h2>Performance report</h2><select id="per"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><button class="btn ghost" id="csv">Export CSV</button><button class="btn" id="pr">Print / PDF</button></div>'+
   '<h3 style="margin-bottom:10px">Activity vs previous period</h3>'+tb(['Feature','This period','Previous','Change'],rows)+'<h3 style="margin-bottom:10px">Content &amp; automation inventory</h3>'+tb(['Feature','Total','Breakdown'],inv);
  $('#per').value=DAYS; $('#per').onchange=function(){ DAYS=+this.value; reports(); }; $('#pr').onclick=function(){ window.print(); };
  $('#csv').onclick=function(){ var all=[['Feature','This period','Previous','Change']].concat(rows,[[],['Feature','Total','Breakdown']],inv); var s=all.map(function(r){return r.map(function(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/csv'})); a.download='performance-report-'+DAYS+'d.csv'; a.click(); log('Exported performance report'); };
}
// reminder bell + browser notifications
var lastDue=0;
async function pollDue(){ var r=await sb.from('reminders').select('id',{count:'exact',head:true}).eq('done',false).lte('remind_at',new Date().toISOString()); var n=r.count||0, b=$('#bc'); b.hidden=!n; b.textContent=n;
  if(n>lastDue&&window.Notification&&Notification.permission==='granted') new Notification('Reminder due',{body:n+' reminder'+(n>1?'s':'')+' need attention'}); lastDue=n; }
$('#bell').onclick=function(){ if(window.Notification&&Notification.permission==='default') Notification.requestPermission(); show('reminders'); };
$('#burger').onclick=function(){ document.body.classList.toggle('nav-open'); }; $('#scrim').onclick=function(){ document.body.classList.remove('nav-open'); };
pollDue(); setInterval(pollDue,60000);
function wireUploads(root){
  root.querySelectorAll('[data-up]').forEach(function(f){ f.onchange=async function(){
    var file=f.files[0]; if(!file) return; toast('Uploading…');
    var nm=Date.now()+'-'+file.name.replace(/[^\w.-]+/g,'-'), r=await sb.storage.from('media').upload(nm,file,{cacheControl:'31536000'});
    if(r.error){ toast(r.error.message+' (run supabase-features.sql)'); return; }
    var tgt=root.querySelector('[name="'+f.dataset.up+'"]'); tgt.value=sb.storage.from('media').getPublicUrl(nm).data.publicUrl; toast('Uploaded'); }; });
}
var PGS=[['home','index.html','Home'],['about','about.html','About'],['ventures','ventures.html','Ventures'],['services','services.html','Services'],['projects','projects.html','Projects'],['credentials','credentials.html','Credentials'],['reviews','reviews.html','Reviews'],['contact','contact.html','Contact'],['bio','index.html','Bio card'],['nav','index.html','Menu labels']], curPg='home';
async function contentEditor(){
  var m=$('#main'); m.innerHTML='<p class="muted">Loading page…</p>';
  var pg=PGS.filter(function(p){return p[0]===curPg;})[0], res=await Promise.all([fetch('../'+pg[1],{cache:'no-store'}).then(function(r){return r.text();}),sb.from('page_content').select('*')]);
  var doc=new DOMParser().parseFromString(res[0],'text/html'), O={}; (res[1].data||[]).forEach(function(r){O[r.key]=r;});
  var pre=curPg+'.', els=[].slice.call(doc.querySelectorAll('[data-edit^="'+pre+'"]')), secs=[].slice.call(doc.querySelectorAll('[data-sec^="'+pre+'"]'));
  var kind=function(e){ if(e.tagName==='IMG') return 'img'; if(e.tagName==='A'&&!/data-(open|cv)/.test(e.outerHTML.split('>')[0])) return 'link'; return 'text'; };
  var dflt=function(e,k){ return k==='img'?e.getAttribute('src'):k==='link'?e.textContent.trim():e.innerHTML.replace(/\s+/g,' ').trim(); };
  var lab={H1:'Title',H2:'Heading',H3:'Subheading',H4:'Label',P:'Text',SPAN:'Label',A:'Button',BUTTON:'Button',IMG:'Image'};
  m.innerHTML='<div class="bar"><h2>Edit page text</h2><select id="pgsel">'+PGS.map(function(p){return '<option value="'+p[0]+'"'+(p[0]===curPg?' selected':'')+'>'+p[2]+'</option>';}).join('')+'</select></div>'+
   '<div class="note">Change any text, button or image on the selected page. <b>Reset</b> goes back to the original. To add or remove whole sections, use the visibility switches below or <b>Custom sections</b>. Shown text may include simple formatting.</div>'+
   (secs.length?'<div class="sec" style="margin-bottom:16px"><h3>Sections on this page</h3>'+secs.map(function(s){ var key=s.getAttribute('data-sec'), t=((s.querySelector('h1,h2,h3')||{}).textContent||s.id||s.className||key).trim().replace(/\s+/g,' ').slice(0,70);
     return '<label class="chk" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-hide="'+key+'"'+(O['hide.'+key]?'':' checked')+'> '+esc(t)+'</label>'; }).join('')+'</div>':'')+
   (els.length?els.map(function(e){ var k=e.getAttribute('data-edit'), kd=kind(e), o=O[k], d=dflt(e,kd), v=o&&o.value!=null?o.value:d;
     var f=kd==='img'?'<input name="v" value="'+esc(v)+'"><span class="up-row"><input type="file" accept="image/*" data-up="v"></span>':
       kd==='link'?'<input name="v" value="'+esc(v)+'" placeholder="Button text"><input name="h" value="'+esc((o&&o.href)||e.getAttribute('href')||'')+'" placeholder="Link URL" style="margin-top:6px">':
       '<textarea name="v" rows="'+Math.min(6,Math.max(2,Math.ceil(v.length/80)))+'">'+esc(v)+'</textarea>';
     return '<div class="sec blk" data-k="'+esc(k)+'" data-kind="'+kd+'" style="margin-bottom:12px"><h3 style="font-size:14px">'+(lab[e.tagName]||'Text')+(o?' <span class="pill y">edited</span>':'')+'</h3><label>'+f+'</label><div class="foot" style="justify-content:flex-start;margin:0"><button class="btn sm" data-s="1">Save</button><button class="btn ghost sm" data-r="1">Reset</button></div></div>'; }).join(''):'<p class="muted">No editable blocks found on this page.</p>');
  $('#pgsel').onchange=function(){ curPg=this.value; contentEditor(); };
  wireUploads(m);
  m.onchange=async function(e){ var h=e.target.getAttribute&&e.target.getAttribute('data-hide'); if(!h) return;
    var r=e.target.checked?await sb.from('page_content').delete().eq('key','hide.'+h):await sb.from('page_content').upsert({key:'hide.'+h,page:curPg,kind:'hide',value:'1'}); toast(r.error?r.error.message:'Saved'); if(!r.error) log((e.target.checked?'Showed':'Hid')+' section '+h); };
  m.onclick=async function(e){ var b=e.target.closest('button'); if(!b||!b.closest('.blk')) return; var bl=b.closest('.blk'), k=bl.dataset.k, kd=bl.dataset.kind, el=els.filter(function(x){return x.getAttribute('data-edit')===k;})[0];
    if(b.dataset.r){ var r=await sb.from('page_content').delete().eq('key',k); toast(r.error?r.error.message:'Reset'); if(!r.error){ log('Reset '+k); contentEditor(); } return; }
    if(b.dataset.s){ var v=bl.querySelector('[name=v]').value.trim(), h=bl.querySelector('[name=h]'), row={key:k,page:curPg,kind:kd,value:v,href:h?h.value.trim():null};
      var r=await sb.from('page_content').upsert(row); toast(r.error?r.error.message:'Saved'); if(!r.error){ log('Edited '+k); contentEditor(); } } };
}
function shareBtns(r){
  var t=encodeURIComponent(r.content||''), u=encodeURIComponent(r.link_url||location.origin.replace(/\/admin.*/,'')), L=function(n,h){return '<a class="btn ghost sm" target="_blank" rel="noopener" href="'+h+'">'+n+'</a>';};
  return L('X','https://twitter.com/intent/tweet?text='+t+'&url='+u)+L('FB','https://www.facebook.com/sharer/sharer.php?u='+u)+L('in','https://www.linkedin.com/sharing/share-offsite/?url='+u)+L('WA','https://wa.me/?text='+t+'%20'+u)+L('TG','https://t.me/share/url?url='+u+'&text='+t);
}
var FONTS=['Inter','Space Grotesk','Poppins','Montserrat','Playfair Display','Lora','Roboto','Open Sans','DM Sans','Raleway','Merriweather','Manrope','Sora','Nunito','Alice','Lato','Oswald','Rubik','Work Sans','Josefin Sans','Quicksand','Cormorant Garamond','Libre Baskerville','Bebas Neue','Pacifico'];
var SOC=['x','linkedin','instagram','facebook','youtube','github','tiktok','whatsapp','telegram'];
var COLS=[['color_accent','Accent (buttons, highlights)','#f5821f'],['color_blue','Gradient blue','#4c7fff'],['color_violet','Gradient violet','#8b5fe8'],['color_bg','Page background','#0a0e27'],['color_text','Text','#ffffff']];
var MC=[['site_title','Site title (header)','#ffffff','#141a3a'],['text','Body text','#ffffff','#141a3a'],['heading','Headings','#ffffff','#141a3a'],['nav','Nav links','#9ba7d1','#3a4470'],['nav_hover','Nav hover / active','#f5821f','#d96a0b'],['footer','Footer text & links','#9ba7d1','#3a4470'],['link_hover','Link hover','#f5821f','#d96a0b']];
function cpk(k,def,s){ return '<span class="cp"><input type="color" name="'+k+'" value="'+(s[k]||def)+'"><input type="checkbox" name="use_'+k+'"'+(s[k]?' checked':'')+' title="Use custom color"></span>'; }
function sel(k,l,o,s){ return '<label>'+l+'<select name="'+k+'">'+o.map(function(x){return '<option value="'+x[0]+'"'+((s[k]||'')===x[0]?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></label>'; }
function newSecs(s){
  return '<div class="sec"><h3>Text &amp; link colors</h3><p class="muted">Separate colors for dark and light mode. Tick the box to use your color; untick to keep the default.</p><div class="mc"><b></b><b>Dark mode</b><b>Light mode</b>'+
   MC.map(function(m){return '<span>'+m[1]+'</span>'+cpk('dk_'+m[0],m[2],s)+cpk('lt_'+m[0],m[3],s);}).join('')+'</div></div>'+
  '<div class="sec"><h3>Hover &amp; animation</h3>'+
   sel('anim_enabled','Animations',[['','On'],['off','Off (no motion at all)']],s)+sel('anim_hover','Card hover effect',[['','Lift + tilt'],['glow','Glow'],['zoom','Zoom'],['none','None']],s)+
   sel('anim_tilt','3D tilt on cards',[['','On'],['off','Off']],s)+sel('anim_speed','Animation speed',[['','Normal'],['fast','Fast'],['slow','Slow']],s)+
   sel('anim_reveal','Fade-in on scroll',[['','On'],['off','Off']],s)+sel('anim_button','Button shine on hover',[['','On'],['off','Off']],s)+
   '<label>Button hover color'+cpk('btn_hover','#ff9d4d',s)+'</label><label>Card hover border / glow color'+cpk('card_hover','#f5821f',s)+'</label></div>'+
  '<div class="sec"><h3>Logo &amp; theme switch</h3>'+sel('logo_shape','Logo corners',[['','Rounded (default)'],['circle','Circle'],['square','Square']],s)+
   '<label>Logo border color'+cpk('logo_border','#f5821f',s)+'</label>'+sel('theme_toggle','Light / dark switch for visitors',[['','Hidden'],['on','Show in header']],s)+'</div>';
}
function moreSecs0(s){
  var ta=function(k,l,ph,rows){ return '<label>'+l+'<textarea name="'+k+'" rows="'+(rows||3)+'" placeholder="'+ph+'">'+esc(s[k]||'')+'</textarea></label>'; };
  return '<div class="sec"><h3>Footer</h3><p class="muted">Edit the two footer lines and add links. Colors are under Text &amp; link colors.</p>'+
    ta('footer_text','Footer line 1','© 2026 Your Name · Your tagline',2)+ta('footer_tagline','Footer line 2','Data · Design · Development',2)+
    ta('footer_links','Footer links (one per line: Label | URL)','Privacy | privacy.html&#10;Instagram | https://instagram.com/you&#10;Email | mailto:you@example.com',4)+'</div>'+
  '<div class="sec"><h3>Hero section</h3><label>Hero intro text<textarea name="hero_lead" rows="3">'+esc(s.hero_lead||'')+'</textarea></label>'+
    '<label>Spinner center image (inside the rotating rings)<input name="hero_image" value="'+esc(s.hero_image||'')+'" placeholder="Image URL, or upload below"><span class="up-row"><input type="file" accept="image/*" data-up="hero_image"></span></label>'+
    '<label>Portfolio avatar (hero photo &amp; bio card)<input name="avatar_image" value="'+esc(s.avatar_image||'')+'" placeholder="Image URL, or upload below"><span class="up-row"><input type="file" accept="image/*" data-up="avatar_image"></span></label>'+
    sel('spin_speed','Ring spin speed',[['','Normal'],['slow','Slow'],['fast','Fast'],['off','Stopped']],s)+'</div>'+
  '<div class="sec"><h3>Resume / CV</h3><p class="muted">Upload a PDF. It powers the “Preview CV” and “Download PDF” buttons on the About page and bio card.</p>'+
    '<label>CV link<input name="cv_url" value="'+esc(s.cv_url||'')+'" placeholder="Upload a PDF below or paste a link"><span class="up-row"><input type="file" accept="application/pdf" data-up="cv_url"></span></label>'+
    (s.cv_url?'<a class="btn ghost sm" href="'+esc(s.cv_url)+'" target="_blank" rel="noopener" style="justify-self:start">Open current CV ↗</a>':'')+'</div>';
}
function moreSecs(s){
  var tx=function(k,l,ph){ return '<label>'+l+'<input name="'+k+'" value="'+esc(s[k]||'')+'" placeholder="'+ph+'"></label>'; };
  return moreSecs0(s)+'<div class="sec"><h3>Layout</h3><p class="muted">Services are a list on phones and a grid on larger screens.</p>'+sel('svc_cols','Services grid on desktop',[['','3 columns (default)'],['2','2 columns'],['4','4 columns'],['1','Single list']],s)+'</div>'+'<div class="sec"><h3>Customer support chat</h3><p class="muted">The support button appears on every page. FAQs are under <b>Support FAQs</b>; messages arrive under <b>Support tickets</b>.</p>'+
    sel('support_enabled','Support chat',[['','On'],['off','Off (hide it)']],s)+
    '<label>Greeting<textarea name="support_greeting" rows="2" placeholder="Hi 👋 How can we help you today?">'+esc(s.support_greeting||'')+'</textarea></label>'+
    tx('support_whatsapp','WhatsApp number','2349039454419 (digits, with country code)')+tx('support_email','Support email','you@example.com')+tx('support_phone','Phone','+234…')+tx('support_hours','Hours line','Mon–Fri, 9am–5pm')+'</div>';
}
function morePuts(f,put){ ['svc_cols','support_enabled','support_greeting','support_whatsapp','support_email','support_phone','support_hours'].forEach(function(k){ put(k,f[k].value.trim()); }); ['footer_text','footer_tagline','footer_links','hero_lead','hero_image','avatar_image','spin_speed','cv_url'].forEach(function(k){ put(k,f[k].value.trim()); }); }
function newPuts(f,put){
  MC.forEach(function(m){ ['dk_','lt_'].forEach(function(p){ var k=p+m[0]; put(k,f['use_'+k].checked?f[k].value:''); }); });
  ['anim_enabled','anim_hover','anim_tilt','anim_speed','anim_reveal','anim_button','logo_shape','theme_toggle'].forEach(function(k){ put(k,f[k].value); });
  ['btn_hover','card_hover','logo_border'].forEach(function(k){ put(k,f['use_'+k].checked?f[k].value:''); });
}
async function appearance(){
  var m=$('#main'); m.innerHTML='<p class="muted">Loading…</p>';
  var r=await sb.from('settings').select('*'), s={}; (r.data||[]).forEach(function(x){s[x.key]=x.value;});
  var fsel=function(k,l){return '<label>'+l+'<select name="'+k+'"><option value="">Default</option>'+FONTS.map(function(f){return '<option'+(s[k]===f?' selected':'')+'>'+f+'</option>';}).join('')+'</select></label>';};
  m.innerHTML='<div class="bar"><h2>Appearance &amp; social</h2></div><form id="ap" class="form-grid">'+
   '<div class="sec"><h3>Branding</h3><p class="muted">Logo and name appear in the header. Clicking either always returns to the homepage.</p>'+
   '<label>Site name<input name="site_name" value="'+esc(s.site_name||'')+'" placeholder="Uchenna Godswill .U."></label>'+
   '<label>Header shows<select name="brand_display"><option value="">Logo + name</option><option value="logo"'+(s.brand_display==='logo'?' selected':'')+'>Logo only</option><option value="name"'+(s.brand_display==='name'?' selected':'')+'>Name only</option></select></label>'+
   '<label>Logo URL<input name="site_logo" value="'+esc(s.site_logo||'')+'" placeholder="https://… or assets/logo.png"><span class="up-row"><input type="file" accept="image/*" data-up="site_logo"></span></label>'+
   '<label>Site icon (favicon) URL<input name="site_favicon" value="'+esc(s.site_favicon||'')+'" placeholder="Square PNG, 64x64 or larger"><span class="up-row"><input type="file" accept="image/*" data-up="site_favicon"></span></label></div>'+
   '<div class="sec"><h3>Theme</h3><label>Mode<select name="theme_mode"><option value="">Dark (default)</option><option value="light"'+(s.theme_mode==='light'?' selected':'')+'>Light</option></select></label></div>'+
   '<div class="sec"><h3>Colors</h3><p class="muted">Tick “use” to override a color; untick to go back to the default.</p>'+COLS.map(function(c){return '<label>'+c[1]+'<span class="cp"><input type="color" name="'+c[0]+'" value="'+(s[c[0]]||c[2])+'"><input type="checkbox" name="use_'+c[0]+'"'+(s[c[0]]?' checked':'')+'> use</span></label>';}).join('')+'</div>'+
   '<div class="sec"><h3>Fonts</h3>'+fsel('font_heading','Headings')+fsel('font_body','Body text')+'</div>'+
   '<div class="sec"><h3>Social links</h3><p class="muted">Full https:// links (WhatsApp: number with country code; Telegram: username). Empty = hidden.</p>'+SOC.map(function(k){return '<label>'+k+'<input name="social_'+k+'" value="'+esc(s['social_'+k]||'')+'"></label>';}).join('')+'</div>'+
   newSecs(s)+moreSecs(s)+'<div class="foot" style="justify-content:flex-start"><button class="btn">Save appearance</button><a class="btn ghost" href="../index.html" target="_blank">Preview site ↗</a></div></form>';
  wireUploads($('#ap'));
  $('#ap').onsubmit=async function(e){
    e.preventDefault(); var f=e.target.elements, up=[], del=[];
    var put=function(k,v){ v?up.push({key:k,value:v}):del.push(k); };
    put('theme_mode',f.theme_mode.value); ['site_name','brand_display','site_logo','site_favicon'].forEach(function(k){ put(k,f[k].value.trim()); });
    COLS.forEach(function(c){ put(c[0],f['use_'+c[0]].checked?f[c[0]].value:''); });
    put('font_heading',f.font_heading.value); put('font_body',f.font_body.value);
    SOC.forEach(function(k){ put('social_'+k,f['social_'+k].value.trim()); }); newPuts(f,put); morePuts(f,put);
    var a=up.length?await sb.from('settings').upsert(up):{}; var b=del.length?await sb.from('settings').delete().in('key',del):{};
    if(a.error||b.error){ toast((a.error||b.error).message); return; } toast('Saved. Refresh the site to see it.');
  };
}
async function media(){
  var m=$('#main'), B=sb.storage.from('media');
  m.innerHTML='<div class="bar"><h2>Media library</h2><label class="btn" style="cursor:pointer">Upload<input id="up" type="file" accept="image/*,video/*,application/pdf" multiple hidden></label></div><div class="note">Stored in your Supabase Storage bucket <b>media</b>. Use <b>Copy URL</b>, then paste it into a project image or a social post.</div><div id="gal" class="gal"><p class="muted">Loading…</p></div>';
  $('#up').onchange=async function(){ for(var i=0;i<this.files.length;i++){ var f=this.files[i], r=await B.upload(Date.now()+'-'+f.name.replace(/[^\w.-]+/g,'-'),f,{cacheControl:'31536000'}); if(r.error) toast(r.error.message); } toast('Uploaded'); media(); };
  var l=await B.list('',{limit:200,sortBy:{column:'created_at',order:'desc'}});
  if(l.error){ $('#gal').innerHTML='<p class="muted">'+esc(l.error.message)+' (run supabase-features.sql)</p>'; return; }
  var fl=(l.data||[]).filter(function(x){return x.name!=='.emptyFolderPlaceholder';});
  $('#gal').innerHTML=fl.length?fl.map(function(x){ var u=B.getPublicUrl(x.name).data.publicUrl, im=/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(x.name);
    return '<div class="it">'+(im?'<img src="'+esc(u)+'" alt="" loading="lazy">':'<div style="height:120px;display:grid;place-items:center;font-size:34px">📄</div>')+'<div>'+esc(x.name)+'<span><button class="btn ghost sm" data-c="'+esc(u)+'">Copy URL</button> <button class="btn danger sm" data-x="'+esc(x.name)+'">Delete</button></span></div></div>';}).join(''):'<p class="muted">No files yet. Upload your first one.</p>';
  $('#gal').onclick=async function(e){ var b=e.target.closest('button'); if(!b) return;
    if(b.dataset.c){ try{ await navigator.clipboard.writeText(b.dataset.c); toast('URL copied'); }catch(x){ prompt('Copy this URL:',b.dataset.c); } }
    if(b.dataset.x&&confirm('Delete this file?')){ var r=await B.remove([b.dataset.x]); if(r.error) toast(r.error.message); else { toast('Deleted'); media(); } } };
}
$('#modal').onclick=function(e){ if(e.target.id==='modal') this.hidden=true; };
show((location.hash||'#overview').slice(1));
})();
