/* Public Formspree form identifier, not an API credential. No secrets or client
   inquiry data are stored by this script. */
(function(){
  'use strict';
  const endpoint='https://formspree.io/f/mgayzraz';
  const recipient='admin@theofconsultants.com';
  function makeReference(){
    return 'OFC-'+(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')).toUpperCase();
  }
  function create(){
    const reference=makeReference();let pending=false,accepted=false;
    return {
      reference,
      get pending(){return pending},
      get accepted(){return accepted},
      async send(fields,trap=''){
        if(pending||accepted)return {ok:false,reason:'locked'};
        if(trap)return {ok:false,reason:'spam',message:'Please refresh and try again, or use the email option.'};
        pending=true;
        const form=new FormData();
        for(const [key,value] of Object.entries(fields)){
          if(value!==undefined&&value!==null)form.append(key,String(value));
        }
        form.append('reference',reference);form.append('_gotcha',trap);
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
        try{
          const response=await fetch(endpoint,{method:'POST',body:form,headers:{Accept:'application/json'},credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin',redirect:'error',signal:controller.signal});
          const data=await response.json().catch(()=>null);
          if(response.ok&&data&&data.ok===true){accepted=true;return {ok:true,reference}}
          if(response.status===429)return {ok:false,message:'The inquiry service is temporarily at its limit. Please try later or use the email option.'};
          if(response.status>=500||response.ok)return {ok:false,uncertain:true,message:'We could not confirm submission. If it may have gone through, contact us with your reference before resending.'};
          return {ok:false,message:'The inquiry service could not accept your submission. Please try again or use the email option.'};
        }catch{
          return {ok:false,uncertain:true,message:'We could not confirm submission. Check your connection and contact us with your reference before resending if it may have gone through.'};
        }finally{clearTimeout(timer);pending=false}
      }
    }
  }
  function draft(subject,message,reference){
    return 'mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message+'\n\nReference: '+reference);
  }
  window.OverFlowInquiry={create,draft};
})();
