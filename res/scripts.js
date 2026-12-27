const audio = document.getElementById("audioPlayer");
const button = document.getElementById("playButton");

function updatePlayback() {
  button.textContent = audio.paused ? "♫ Play music" : "♫ Pause music";
  button.setAttribute("aria-pressed", String(!audio.paused));
}

button.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await audio.play();
    } catch {
      button.textContent = "Retry playback";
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
