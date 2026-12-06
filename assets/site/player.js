const audio = document.querySelector("#sample-audio");
const player = document.querySelector("#sample-player");
const toggle = document.querySelector("#sample-toggle");
const position = document.querySelector("#sample-position");
const elapsed = document.querySelector("#sample-elapsed");
const total = document.querySelector("#sample-total");
const message = document.querySelector("#sample-message");

function formatTime(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  return minutes + ":" + String(wholeSeconds % 60).padStart(2, "0");
}

function updatePlayer() {
  const isPlaying = !audio.paused && !audio.ended;
  toggle.dataset.playing = String(isPlaying);
  toggle.setAttribute("aria-label", isPlaying ? "Pause sample" : "Play sample");
  if (Number.isFinite(audio.duration)) {
    position.max = String(audio.duration);
    total.textContent = formatTime(audio.duration);
  }
  position.value = String(audio.currentTime);
  position.setAttribute("aria-valuetext", formatTime(audio.currentTime));
  elapsed.textContent = formatTime(audio.currentTime);
}

function reportPlaybackError() {
  message.textContent = "The audio sample couldn’t play. You can read the transcript below.";
  message.hidden = false;
}

toggle.addEventListener("click", async () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }

  try {
    if (audio.ended) audio.currentTime = 0;
    await audio.play();
    message.hidden = true;
  } catch {
    reportPlaybackError();
  }
});

position.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = Number(position.value);
});

for (const event of ["loadedmetadata", "durationchange", "timeupdate", "play", "pause", "ended"]) {
  audio.addEventListener(event, updatePlayer);
}

audio.addEventListener("error", reportPlaybackError);
audio.hidden = true;
player.hidden = false;
updatePlayer();
