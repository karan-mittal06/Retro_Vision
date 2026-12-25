const crtToggle = document.getElementById("crtToggle")

crtToggle.addEventListener("change", async () => {
  const enabled = crtToggle.checked;
  const queryActiveTab = {active: true, currentWindow:true}

  const [tab] = await chrome.tabs.query(queryActiveTab);
  console.log(tab);
  console.log(Array.isArray(tab));
  const tabId = tab.id;

  chrome.tabs.sendMessage(tabId, {toggle:enabled});
})