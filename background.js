console.log('background js')

function parseSites(str){
  return str
    .split(";")
    .map(v=>v.trim())
    .filter(v=>v)
}

async function updateRules(){

  const data = await chrome.storage.sync.get("blockList")
  console.log('update rules block list: ', data)
  
  const sites = parseSites(data.blockList || "")

  const rules = sites.map((site,index)=>{

    return {
      id:index+1,
      priority:1,
      action:{
        type:"redirect",
        redirect:{
          url:"https://google.com"
        }
      },
      condition:{
        urlFilter:site,
        resourceTypes:["main_frame"]
      }
    }
  })

  const existing = await chrome.declarativeNetRequest.getDynamicRules()

  console.log('existing: ', existing)

  const removeIds = existing.map(r=>r.id)

  console.log("rules: ", rules)

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds:removeIds,
    addRules:rules
  })

}

async function clearDynamicRules() {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();

    const removeIds = existing.map(rule => rule.id);

    if (removeIds.length === 0) return;

    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: removeIds
    });

    console.log('动态规则已全部清除');
}

chrome.runtime.onMessage.addListener((msg)=>{
  if(msg.type==="updateRules"){
    updateRules()
  } else if (msg.type === "clear") {
    clearDynamicRules()
  }
})

updateRules()