/* UI fixture only, not a collector. Provenance and integration boundaries: docs/maintenance-security/设计与采集依据.md. */
(function () {
  'use strict';
  const people = [{id:'P01',name:'陈明',account:'chenming'},{id:'P02',name:'林涛',account:'lintao'},{id:'P03',name:'王宁',account:'wangning'},{id:'P04',name:'李强',account:'liqiang'}];
  const assets = [{id:'A01',name:'省调传输网管服务器',site:'省调',ip:'10.20.1.11'},{id:'A02',name:'福州传输网管服务器',site:'福州',ip:'10.20.2.11'},{id:'A03',name:'厦门传输网管服务器',site:'厦门',ip:'10.20.3.11'},{id:'A04',name:'泉州传输网管服务器',site:'泉州',ip:'10.20.4.11'}];
  const tickets=[], sessions=[], events=[];
  const kinds=['command','file','nms'];
  for(let d=13;d>=7;d--) for(let j=0;j<4;j++){
    const n=(13-d)*4+j, day=`2026-10-${String(d).padStart(2,'0')}`, id=`TMS-${day.replaceAll('-','')}-${String(j+1).padStart(3,'0')}`;
    const a=assets[j],p=people[j],variant=n%8;
    const steps=[{id:1,text:'查看网管运行状态',action:'state-read'},{id:2,text:'导出配置并留存核对',action:'config-export'},{id:3,text:'核对任务结果',action:'result-check'}];
    const ticket={id,version:'1',day,title:`${a.site}传输网管配置核查`,site:a.site,assetId:a.id,personIds:[p.id],start:`${day}T09:00:00+08:00`,end:`${day}T11:00:00+08:00`,task:'运行状态检查、配置导出及结果核对',steps,source:'TMS',sourceRecord:id,updated:`${day} 08:30:00`,mappingConfirmed:variant!==6,orderRequired:false};
    tickets.push(ticket);
    const sid=`BH-${day.replaceAll('-','')}-${String(j+1).padStart(3,'0')}`;
    sessions.push({id:sid,ticketId:variant===7?null:id,assetId:variant===2?assets[(j+1)%4].id:a.id,personId:variant===3?people[(j+1)%4].id:variant===5?null:p.id,account:variant===3?people[(j+1)%4].account:variant===5?'shared_ops':p.account,targetAccount:'nms_ops',sourceIP:`10.30.${j+1}.21`,protocol:variant===5?'RDP':'SSH',start:`${day} 08:58:00`,end:day==='2026-10-13'?null:`${day} 11:05:00`,state:day==='2026-10-13'?'连接中':'已结束',recording:null});
    if(variant===6)continue;
    for(let k=0;k<3;k++){
      const hour=variant===0&&k===1?'11':variant===1&&k===0?'08':'09';
      const minute=variant===0&&k===1?'12':variant===1&&k===0?'55':String(10+k*15).padStart(2,'0');
      const action=variant===4&&k===1?'config-change':steps[k].action;
      const unknown=variant===5&&k!==1;
      const content=action==='config-change'?'修改网管配置参数':k===0?'systemctl status nms':k===1?'/backup/nms-config.xml':'核对配置导出结果';
      events.push({id:`EV-${n+1}-${k+1}`,sessionId:sid,ticketId:variant===7?null:id,stepId:unknown?null:k+1,kind:unknown?'graphical':action==='config-change'?'nms':kinds[k],time:`${day}T${hour}:${minute}:00+08:00`,assetId:sessions.at(-1).assetId,personId:sessions.at(-1).personId,account:sessions.at(-1).account,targetAccount:'nms_ops',sourceIP:sessions.at(-1).sourceIP,action:unknown?null:action,content:unknown?'网管窗口操作（未取得业务动作）':content,result:unknown||k===0?'未取得':n%6===0&&k===2?'失败':'成功',source:(k===2&&!unknown)||action==='config-change'?'网管操作日志':'堡垒机',sourceRecord:`LOG-${n+1}-${k+1}`,clockTrusted:variant!==5,semanticConfirmed:!unknown&&variant!==6,association:variant===7?'未关联':'票号关联',direction:k===1?'下载':null,bytes:k===1?4096+n*256:null,path:k===1?'/backup/nms-config.xml':null,policyResult:'未取得',raw:{recordId:`LOG-${n+1}-${k+1}`,session:sid,operator:sessions.at(-1).account,timestamp:`${day} ${hour}:${minute}:00`,operation:unknown?'window-operation':content,targetIP:assets.find(a=>a.id===sessions.at(-1).assetId).ip,targetAccount:'nms_ops',sourceIP:sessions.at(-1).sourceIP,requestTicketId:variant===7?null:id}});
    }
  }
  window.MaintenanceData={version:1,asOf:'2026-10-13 11:40:00',people,assets,tickets,sessions,events};
})();
