/* Local-only integration checks: mock spreadsheets, installable triggers and Meta requests. */
const source=require('node:fs').readFileSync('scripts/backend-test.cjs','utf8');
const vmTest=require('node:vm');
vmTest.runInNewContext(source+'\n('+checks.toString()+')();',{require,console});
function checks(){
 const ok=(a,p={},t=token)=>{const r=call(a,p,t);assert(r.ok,a+': '+JSON.stringify(r.error));return r.data};
 const st=all.students[0],s=all.settings,period={year:s.year,term:s.term};
 ok('saveRoute',{id:'bus',name:'School shuttle',stops:'A, B',cost:3500});
 const st2=ok('saveStudent',{...st,phone:'0712345678',whatsappConsent:true,discountRate:10,discountReason:'Other',discountNote:'Private test note',routeId:'bus',feeSelections:[{...period,items:['Tuition','Transport']}]}).changes.students.upsert[0];
 const cost=(s.feeMap[st.grade].Tuition+3500)*.9;assert.equal(st2.payable,cost);assert.equal(ok('getFees',period).fees.find(x=>x.id===st.id).payable,cost);assert(!call('saveStudent',{...st,discountRate:110},token).ok);ok('saveRoute',{id:'bus',name:'School shuttle',cost:5000});assert.equal(ok('getFees',period).fees.find(x=>x.id===st.id).payable,cost);
 ok('saveBook',{id:'bk',code:'LP101',name:'School library reader',copies:1,borrowFee:80,returnFee:20,days:7});
 for(let i=0;i<5;i++){const loan={id:'loan'+i,bookId:'bk',studentId:st.id};ok('borrowBook',loan);assert(!call('borrowBook',{...loan,id:'extra'},token).ok);ok('returnBook',{id:loan.id});assert(!call('returnBook',{id:loan.id},token).ok)}
 assert.equal(ok('snapshot').students.find(x=>x.id===st.id).payable,cost+500);const free=ok('borrowBook',{id:'reward',bookId:'bk',studentId:st.id,redeem:true}).changes.loans.upsert[0];assert.equal(free.borrowFee,0);assert.equal(free.returnFee,0);assert.equal(Date.parse(free.due)-Date.parse(free.date),7*864e5);ok('returnBook',{id:'reward'});assert.equal(ok('snapshot').students.find(x=>x.id===st.id).payable,cost+500);assert(!call('borrowBook',{id:'overspend',bookId:'bk',studentId:st.id,redeem:true},token).ok);
 const parent=ok('login',{role:'Parent',username:st.name,password:st.admission},'').token;const own=ok('snapshot',{},parent);assert(own.loans.every(l=>l.studentId===st.id));assert(!JSON.stringify(own).includes('Private test note'));for(const a of ['saveBook','assignRoute','borrowBook','returnBook','configureReminders','saveSchoolDirectory'])assert(!call(a,{id:'bad'},parent).ok);
 console.log('PASS discount totals, route rate snapshots, loan fees and availability, credits and free loan period, family privacy.');
 const hooks=[],messages=[];
 box.LockService.getScriptLock=()=>({waitLock(){},tryLock(){return true},releaseLock(){}});
 box.ScriptApp={getProjectTriggers:()=>hooks,newTrigger:name=>({timeBased(){return this},everyHours(){return this},create(){hooks.push({getHandlerFunction:()=>name})}})};
 box.UrlFetchApp={fetch:(url,opts)=>{messages.push(JSON.parse(opts.payload));return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({messages:[{id:'mock-message-'+messages.length}]})}}};
 const policy={enabled:true,days:5,template:'school_fee_notice',language:'en'};assert(!call('configureReminders',policy,token).ok);
 props.set('WA_ACCESS_TOKEN','mock-only-never-sent-token');props.set('WA_PHONE_NUMBER_ID','1234567890');props.set('WA_GRAPH_VERSION','v00.0');ok('configureReminders',policy);ok('configureReminders',policy);assert.equal(hooks.length,1);
 ok('saveStudent',{...all.students[1],phone:'+254712345678',whatsappConsent:true});box.dispatchFeeReminders();assert.equal(messages.length,1);assert.equal(messages[0].to,'254712345678');const expected=box.financeReminderGroups(ok('snapshot'))[0].balance;assert.equal(messages[0].template.components[0].parameters[2].text,'KSh '+expected.toFixed(2));
 box.dispatchFeeReminders();assert.equal(messages.length,1);assert.equal(ok('reminderStatus').counts.accepted,1);const log=tabs.get('ReminderDispatch');const age=()=>{const rows=box.rows_(log);rows[0].at-=6*86400000;box.put_(log,rows)};age();box.dispatchFeeReminders();assert.equal(messages.length,2);age();ok('configureReminders',{...policy,enabled:false});box.dispatchFeeReminders();assert.equal(messages.length,2);
 assert(!JSON.stringify(ok('snapshot')).includes('mock-only-never-sent-token'));assert(!call('saveSchoolDirectory',{url:'https://example.org'},token).ok);const link='https://script.google.com/macros/s/TEST_DIRECTORY_ONLY/exec';ok('saveSchoolDirectory',{url:link});assert.equal(call('schoolDirectory',{},'','GET').data.defaultUrl,link);console.log('PASS authorized default DB, template payload and sibling grouping, consent, interval deduplication and pause. All external sends mocked.');
}
