const sleeperfunc = ms => new Promise (resolve => {setTimeout(resolve, ms)})

const videoDetection = async () => {
    while(true){
        console.log("URL:", window.location.href);
        console.log("TITLE:", document.title);
        console.log("VIDEO COUNT:", document.querySelectorAll("video").length);
        console.log("IFRAME COUNT:", document.querySelectorAll("iframe").length);
        await sleeperfunc(2000)
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log(message);
})

videoDetection();