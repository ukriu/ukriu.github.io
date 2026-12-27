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

document.getElementById("audioPlayer").addEventListener("ended", function() {
    document.getElementById("playButton").style.color = "var(--secondary-color)";
});