const audio = document.getElementById("audioPlayer");
const button = document.getElementById("playButton");

const action = document.getElementById("playAction");

function updatePlayback() {
  action.textContent = audio.paused ? "[play]" : "[pause]";
  button.setAttribute("aria-pressed", String(!audio.paused));
}

button.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await audio.play();
    } catch {
      action.textContent = "Retry playback";
    }
  } else {
    audio.pause();
  }
});
audio.addEventListener("play", updatePlayback);
audio.addEventListener("pause", updatePlayback);
audio.addEventListener("ended", updatePlayback);

const dice = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
document.getElementById("randomDice").textContent = dice[Math.floor(Math.random() * dice.length)];
