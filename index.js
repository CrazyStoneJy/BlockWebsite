console.log("This is a popup!")

function checkValid(blockString) {
    const regex = /^[^;]+(;[^;]+)+$/
    const valid = regex.test(blockString)
    return valid
}


function main() {

    let div_empty_container = document.getElementById("div_empty")
    let div_container = document.getElementById("div_container")
    let input_block_list = document.getElementById("input_block_list")

    chrome.storage.sync.get("blockList", res => {
        console.log('res: ', res.blockList)
        if (res.blockList) {
            div_empty_container.style.display = 'none'
            div_container.style.display = 'flex'
            input_block_list.value = res.blockList
        } else {
            div_empty_container.style.display = 'flex'
            div_container.style.display = 'none'
        }
    })

    let btn_empty_add = document.getElementById("btn_empty_add")
    
    btn_empty_add.addEventListener("click", function() {
        div_empty_container.style.display = 'none'
        div_container.style.display = 'flex'
    })

    let btn_ok = document.getElementById("btn_ok")
    btn_ok.addEventListener('click', function() {
        let blockString = input_block_list.value
        if (blockString) {
            if (checkValid(blockString)) {
                chrome.storage.sync.set({blockList: blockString}, () => {
                    console.log('storage sync success')
                    chrome.runtime.sendMessage({
                        type:"updateRules"
                    })
                    console.log('update rules success')
                })
            } else {
                alert('block string has illegal pattern')
            }
            console.log('block string: ' + blockString)
        } else {
            alert('no block string')
        }
    })

}


main()