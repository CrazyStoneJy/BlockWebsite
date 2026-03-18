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

chrome.runtime.onMessage.addListener((msg)=>{

  if(msg.type==="updateRules"){
    updateRules()
  }

})

updateRules()