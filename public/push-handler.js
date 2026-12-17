self.addEventListener('push',event=>{
 let data;try{data=event.data?.json();}catch{return;}
 if(!data||typeof data.body!=='string')return;
 event.waitUntil(self.registration.showNotification('MyFit Life',{body:data.body,tag:typeof data.tag==='string'?data.tag:'myfit-update',icon:'/myfit-life/icon.svg',data:{url:'/myfit-life/'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const url=new URL('/myfit-life/',self.location.origin).href;
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const existing=windows.find(c=>c.url.startsWith(url));if(existing){await existing.focus();}else await self.clients.openWindow(url);})());
});
