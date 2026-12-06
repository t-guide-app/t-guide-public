const samples = document.querySelectorAll(".audio-card audio");
const controlsTemplate = document.querySelector("#audio-controls");

function formatTime(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  return minutes + ":" + String(wholeSeconds % 60).padStart(2, "0");
}

function enhancePlayer(audio) {
  const controls = controlsTemplate.content.cloneNode(true);
  const toggle = controls.querySelector(".player-toggle");
  const position = controls.querySelector(".player-position");
  const elapsed = controls.querySelector(".player-elapsed");
  const total = controls.querySelector(".player-total");
  const message = controls.querySelector(".player-message");
  const title = audio.getAttribute("aria-label");
  const listedDuration = Number(audio.dataset.duration);

  position.setAttribute("aria-label", "Playback position for " + title);

  function updatePlayer() {
    const isPlaying = !audio.paused && !audio.ended;
    const durationLoaded = Number.isFinite(audio.duration);
    const duration = durationLoaded ? audio.duration : listedDuration;
    const elapsedText = formatTime(audio.currentTime);

    toggle.dataset.playing = String(isPlaying);
    toggle.setAttribute("aria-label", (isPlaying ? "Pause " : "Play ") + title);
    position.max = String(duration);
    position.disabled = !durationLoaded;
    position.value = String(audio.currentTime);
    position.setAttribute("aria-valuetext", elapsedText);
    elapsed.textContent = elapsedText;
    total.textContent = formatTime(duration);
  }

  function reportPlaybackError() {
    message.textContent = "The audio sample couldn’t play. You can read its transcript below.";
    message.hidden = false;
  }

  toggle.addEventListener("click", async () => {
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }

    for (const otherSample of samples) {
      if (otherSample !== audio && !otherSample.paused) otherSample.pause();
    }

    try {
      if (audio.ended || audio.currentTime >= audio.duration) audio.currentTime = 0;
      await audio.play();
      message.hidden = true;
    } catch (error) {
      if (error.name !== "AbortError") reportPlaybackError();
    }
  });

  position.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(position.value);
  });

  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "play", "pause", "ended"]) {
    audio.addEventListener(event, updatePlayer);
  }
  audio.addEventListener("error", reportPlaybackError);

  updatePlayer();
  audio.after(controls);
  audio.hidden = true;
}

for (const sample of samples) enhancePlayer(sample);
