document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('open-github').onclick = () => {
    chrome.tabs.create({ url: 'https://github.com' });
    window.close();
  };
});