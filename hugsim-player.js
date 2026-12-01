/* One author-selected GeoPlan rollout per dataset; original timing, fixed 1×. */
(() => {
  'use strict';
  const player = document.getElementById('hugsim-player');
  if (!player) return;
  const get = name => player.querySelector(`#hugsim-${name}`);
  const video = get('video');
  const scene = get('scene');
  const play = get('play');
  const restart = get('restart');
  const time = get('time');
  const output = get('time-value');
  const status = get('status');
  let sourceVersion = 0;

  function showError(message) {
    status.textContent = message;
    status.hidden = false;
  }

  function updateTime() {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const current = Math.min(video.currentTime, duration);
    time.max = duration || 1;
    time.value = current;
    output.textContent = `${current.toFixed(2)} / ${duration.toFixed(2)} s`;
    time.setAttribute('aria-valuetext', `${current.toFixed(2)} seconds into a ${duration.toFixed(2)}-second rollout`);
  }

  function updatePlayback() {
    play.textContent = video.paused ? 'Play' : 'Pause';
  }

  function ready() {
    const available = Number.isFinite(video.duration) && video.duration > 0;
    play.disabled = restart.disabled = time.disabled = !available;
    updateTime();
  }

  async function start() {
    const version = sourceVersion;
    if (video.ended) video.currentTime = 0;
    try {
      await video.play();
      if (version === sourceVersion) status.hidden = true;
    } catch (error) {
      // Switching datasets or pausing while a play request loads is expected.
      if (version === sourceVersion && error.name !== 'AbortError') {
        showError('Playback could not start. Please try Play again.');
      }
    }
  }

  scene.addEventListener('change', () => {
    sourceVersion += 1;
    video.pause();
    play.disabled = restart.disabled = time.disabled = true;
    status.hidden = true;
    const option = scene.selectedOptions[0];
    const asset = `assets/hugsim/${option.value}-front`;
    video.poster = `${asset}.webp`;
    video.src = `${asset}.mp4`;
    video.setAttribute('aria-label', `GeoPlan closed-loop front-camera rollout on ${option.textContent}`);
    video.load();
    updateTime();
    updatePlayback();
  });

  play.addEventListener('click', () => {
    if (video.paused) start();
    else video.pause();
  });
  restart.addEventListener('click', () => {
    video.currentTime = 0;
    start();
  });
  time.addEventListener('input', () => {
    video.pause();
    video.currentTime = Number(time.value);
    updateTime();
  });
  video.addEventListener('loadedmetadata', ready);
  video.addEventListener('durationchange', ready);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('seeked', updateTime);
  ['play', 'pause', 'ended'].forEach(event => video.addEventListener(event, updatePlayback));
  video.addEventListener('error', () => {
    play.disabled = restart.disabled = time.disabled = true;
    showError('This rollout could not be loaded. Select another dataset or reload the page.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });

  // Native controls remain available if JavaScript is disabled.
  video.controls = false;
  video.defaultPlaybackRate = video.playbackRate = 1;
  scene.disabled = false;
  get('controls').hidden = false;
  if (video.error) video.dispatchEvent(new Event('error'));
  else if (video.readyState >= 1) ready();
})();
