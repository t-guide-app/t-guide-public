const samples = document.querySelectorAll(".audio-card audio");
const controlsTemplate = document.querySelector("#audio-controls");
const playerCopy = controlsTemplate.dataset;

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
  let restartAtEnd = false;

  const label = pattern => pattern.replace("{title}", () => title);
  position.setAttribute("aria-label", label(playerCopy.position));

  function updatePlayer() {
    const isPlaying = !audio.paused && !audio.ended;
    const durationLoaded = Number.isFinite(audio.duration);
    const duration = durationLoaded ? audio.duration : listedDuration;
    const elapsedText = formatTime(audio.currentTime);

    toggle.dataset.playing = String(isPlaying);
    toggle.setAttribute("aria-label", label(isPlaying ? playerCopy.pause : playerCopy.play));
    position.max = String(duration);
    position.disabled = !durationLoaded;
    position.value = String(audio.currentTime);
    position.setAttribute("aria-valuetext", elapsedText);
    elapsed.textContent = elapsedText;
    total.textContent = formatTime(duration);
  }

  function reportPlaybackError() {
    message.textContent = playerCopy.error;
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
      if (restartAtEnd || audio.ended || audio.currentTime >= audio.duration) audio.currentTime = 0;
      restartAtEnd = false;
      await audio.play();
      message.hidden = true;
    } catch (error) {
      if (error.name !== "AbortError") reportPlaybackError();
    }
  });

  position.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) {
      const target = position.valueAsNumber;
      // The browser can revise an MP3's duration while it seeks to the end.
      restartAtEnd = target >= Number(position.max);
      audio.currentTime = target;
    }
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

const openingAudio = document.querySelector("#opening-host-audio");
if (openingAudio) {
  const stopButton = document.querySelector(".hero-radio-stop");
  let mayStart = true;

  function cancelOpening() {
    mayStart = false;
    document.removeEventListener("click", retryOpening);
  }

  function retryOpening(event) {
    if (!event.isTrusted || event.target.closest("a, button, summary, audio, video, input, select, textarea, [contenteditable]")) return;
    cancelOpening();
    openingAudio.play().catch(() => {});
  }

  function updateOpeningControl() {
    stopButton.hidden = openingAudio.paused || openingAudio.ended;
  }

  stopButton.addEventListener("click", () => {
    cancelOpening();
    openingAudio.pause();
  });
  for (const event of ["play", "pause", "ended", "error"]) {
    openingAudio.addEventListener(event, updateOpeningControl);
  }

  document.addEventListener("play", event => {
    if (event.target instanceof HTMLMediaElement && event.target !== openingAudio) {
      cancelOpening();
      openingAudio.pause();
    }
  }, true);

  openingAudio.play().catch(error => {
    if (mayStart && error.name === "NotAllowedError") document.addEventListener("click", retryOpening);
  });
}

const radioBanner = document.querySelector(".hero-radio-banner");
if (radioBanner) {
  const radioText = radioBanner.querySelector(".hero-radio-copy");
  const motionButton = radioBanner.querySelector(".hero-radio-motion");
  const motionPreference = matchMedia("(prefers-reduced-motion: no-preference)");
  const track = document.createElement("div");
  track.className = "hero-radio-track";
  track.setAttribute("aria-hidden", "true");
  for (let copy = 0; copy < 2; copy++) {
    const text = document.createElement("span");
    text.textContent = radioText.textContent;
    track.append(text);
  }
  radioText.after(track);

  let paused = false;
  function updateMotion() {
    const running = motionPreference.matches && !paused;
    radioBanner.toggleAttribute("data-running", running);
    motionButton.hidden = !motionPreference.matches;
    motionButton.setAttribute("aria-label", running ? motionButton.dataset.pause : motionButton.dataset.resume);
  }

  motionButton.addEventListener("click", () => {
    paused = !paused;
    updateMotion();
  });
  motionPreference.addEventListener("change", updateMotion);
  updateMotion();
}
