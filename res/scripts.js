function loadPage(pageUrl, linkId, scriptUrl = null) {
   fetch(pageUrl)
      .then(response => response.text())
      .then(data => {
         const parser = new DOMParser();
         const doc = parser.parseFromString(data, 'text/html');
         const mainContent = doc.querySelector('main').innerHTML;
         document.querySelector('main').innerHTML = mainContent;
         const titleContent = doc.querySelector('title').innerHTML;
         document.querySelector('title').innerHTML = titleContent;
         const h1Content = doc.querySelector('header h1').outerHTML;
         document.querySelector('header h1').outerHTML = h1Content;

         setActiveLink(linkId);
         if (scriptUrl) {
            loadScript(scriptUrl);
         }
      })
      .catch(error => {
         console.error('Error loading the page:', error);
      });
}

function loadScript(scriptUrl) {
   document.querySelectorAll(`script[data-url="${scriptUrl}"]`).forEach(script => {
      script.remove();
   });
   const script = document.createElement('script');
   script.src = scriptUrl + '?t=' + new Date().getTime();
   script.type = 'text/javascript';
   script.async = true;
   script.dataset.url = scriptUrl;
   document.body.appendChild(script);
   script.onload = () => {
      console.log(`Script ${scriptUrl} loaded successfully.`);
   };
   script.onerror = () => {
      console.error(`Failed to load script: ${scriptUrl}`);
   };
}

function setActiveLink(activeLinkId) {
   document.querySelectorAll('.nav .link').forEach(link => {
      link.classList.remove('active');
   });
   document.getElementById(activeLinkId).classList.add('active');
}

function checkQueryString() {
   const query = window.location.search;
   if (query.includes('?about')) {
      loadPage('./about/index.html', 'aboutLink');
   } else if (query.includes('?socials')) {
      loadPage('./contact/index.html', 'socialsLink');
   } else if (query.includes('?posts')) {
      loadPage('./posts/index.html', 'postsLink', './posts/posts.js');
   }
}

document.getElementById('homeLink').addEventListener('click', function (e) {
   e.preventDefault();
   loadPage('./index.html', 'homeLink');
});
document.getElementById('aboutLink').addEventListener('click', function (e) {
   e.preventDefault();
   loadPage('./about/index.html', 'aboutLink');
});
document.getElementById('socialsLink').addEventListener('click', function (e) {
   e.preventDefault();
   loadPage('./contact/index.html', 'socialsLink');
});
document.getElementById('postsLink').addEventListener('click', function (e) {
   e.preventDefault();
   loadPage('./posts/index.html', 'postsLink', './posts/posts.js');
});
window.addEventListener('load', checkQueryString);

function togglePlayPause() {
   var audio = document.getElementById("audioPlayer");
   var playButton = document.getElementById("playButton");

   if (audio.paused) {
      audio.play();
      playButton.style.color = "var(--highlight-color)";
   } else {
      audio.pause();
      playButton.style.color = "var(--secondary-color)";
   }
}

document.getElementById("audioPlayer").addEventListener("ended", function () {
   document.getElementById("playButton").style.color = "var(--secondary-color)";
});

const dice = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
document.getElementById("randomDice").textContent = dice[Math.floor(Math.random() * dice.length)];