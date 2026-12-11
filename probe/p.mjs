const UA={'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36','accept':'text/html,application/json,*/*'};
const urls=process.argv.slice(2);
for(const u of urls){try{const r=await fetch(u,{headers:UA,signal:AbortSignal.timeout(20000)});const t=await r.text();
console.log('=== ',r.status,t.length,u);
const links=[...new Set([...t.matchAll(/href="([^"]*(econoday|feed\d|byshowevent|event)[^"]*)"/gi)].map(m=>m[1]))].slice(0,25);console.log('LINKS',links.join('\n'));
const i=t.search(/Consensus Range/i);console.log('RANGE@',i, i>=0?t.slice(i-300,i+600).replace(/\s+/g,' '):'');
console.log('HEAD',t.slice(0,400).replace(/\s+/g,' '));}catch(e){console.log('ERR',u,e.message)}}
