/* Actual saved trajectories + logged actors. No inference or traffic simulation. */
(() => {
  'use strict';
  const root = document;
  const samples = window.GEOPLAN_BEV_SAMPLES || [];
  const sections = {};
  samples.forEach(({ scene, ...settings }) => {
    const section = sections[settings.mode] ||= { ...settings, scenes: [] };
    section.scenes.push(scene);
  });
  root.querySelectorAll('.bev-player').forEach(initializePlayer);

  function initializePlayer(player) {
    const prefix = player.dataset.controlPrefix || 'bev';
    const get = name => player.querySelector(`#${prefix}-${name}`);

    const play = get('play');
    const restart = get('restart');
    const slider = get('time');
    const timeValue = get('time-value');
    const status = get('status');
    const sceneSelect = get('scene');
    const viewContainer = get('views');
    const data = sections[player.dataset.comparison];
    if (!data?.scenes.length) {
      player.hidden = false;
      status.textContent = 'Scene data could not load. Reload the page to try again.';
      return;
    }
    const palette = data.palette;
    let views = [];
    const SIZE = 520;
    const PLAYBACK_RATE = 1;
    const FRAME_INTERVAL_MS = 1000 / 30;
    let scene = data.scenes[0];
    const planTimes = Array.from({ length: 9 }, (_, index) => index * data.sampleInterval);
    let time = 0;
    let playing = false;
    let request = null;
    let lastFrame = null;
    let nextRenderAt = null;
    const maps = new Map();

    function updateSceneInfo() {
      get('camera').src = scene.camera;
      get('camera').alt = `Front-camera input: ${scene.description}`;
      player.dataset.scene = scene.id;
    }

    function configureViews() {
      sceneSelect.replaceChildren(...data.scenes.map((item, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = item.title;
        return option;
      }));
      updateSceneInfo();
      slider.max = String(data.duration);
      player.style.setProperty('--bev-ego', palette.agents.ego.fill_color);
      player.style.setProperty('--bev-vehicle', palette.agents.vehicle.fill_color);
      viewContainer.replaceChildren();
      viewContainer.style.setProperty('--bev-columns', data.panels.length);
      viewContainer.dataset.columns = String(data.panels.length);
      views = data.panels.map(panel => {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        const label = document.createElement('strong');
        label.textContent = panel.label;
        caption.append(label);
        const canvas = document.createElement('canvas');
        canvas.width = 1040; canvas.height = 1040;
        canvas.dataset.plan = panel.key;
        canvas.setAttribute('role', 'img');
        figure.append(caption, canvas);
        viewContainer.append(figure);
        return { ...panel, canvas, trajectoryStyle: palette.trajectories[panel.key === 'recorded' ? 'recorded' : 'prediction'] };
      });
    }

    // Row coordinates: forward (x), left (y), yaw. Screen: right, down.
    function point(x, y) {
      const [xmin, xmax, ymin, ymax] = scene.bounds;
      return [(ymax - y) / (ymax - ymin) * SIZE, (xmax - x) / (xmax - xmin) * SIZE];
    }
    const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
    function blend(a, b, fraction) {
      return a.map((value, index) => index === 2
        ? value + wrap(b[index] - value) * fraction
        : value + (b[index] - value) * fraction);
    }
    function sample(samples, times, seconds) {
      if (seconds <= times[0]) return samples[0];
      if (seconds >= times[times.length - 1]) return samples[samples.length - 1];
      let index = 0;
      while (times[index + 1] < seconds) index++;
      const fraction = (seconds - times[index]) / (times[index + 1] - times[index]);
      const a = samples[index], b = samples[index + 1];
      if (fraction < 1e-7) return a;
      if (fraction > 1 - 1e-7) return b;
      // At track starts/ends, hold the earlier observation until the next logged
      // frame. Returning null for the entire interval would hide both fragments
      // during an ID change. Never extrapolate or interpolate across distinct IDs.
      if (!a || !b) return a;
      return blend(a, b, fraction);
    }
    function path(ctx, points, close = false) {
      points.forEach(([x, y], index) => {
        const [u, v] = point(x, y);
        if (index === 0) ctx.moveTo(u, v); else ctx.lineTo(u, v);
      });
      if (close) ctx.closePath();
    }
    function vehicle(ctx, pose, length, width, style, ego = false) {
      let [x, y, yaw] = pose;
      if (ego) {
        x += data.ego.rearAxleToCenter * Math.cos(yaw);
        y += data.ego.rearAxleToCenter * Math.sin(yaw);
      }
      const [u, v] = point(x, y);
      const unit = SIZE / (scene.bounds[1] - scene.bounds[0]);
      const w = width * unit, h = length * unit;
      if (u < -h || u > SIZE + h || v < -h || v > SIZE + h) return;
      ctx.save();
      ctx.translate(u, v);
      ctx.rotate(-yaw);
      ctx.fillStyle = style.fill_color;
      ctx.strokeStyle = style.line_color;
      ctx.lineWidth = style.line_width * palette.pointsToPixels;
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.globalAlpha = style.fill_color_alpha;
      ctx.fill();
      ctx.globalAlpha = style.line_color_alpha;
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Match NAVSIM's plain box and center-to-heading line; ego has no heading line.
      if (!ego) {
        ctx.globalAlpha = style.line_color_alpha;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h / 2 - unit); ctx.stroke();
      }
      ctx.restore();
    }
    function renderView(view) {
      const ctx = view.canvas.getContext('2d');
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(maps.get(scene), 0, 0, SIZE, SIZE);
      const times = view.key === 'recorded' ? scene.recordedTimes : planTimes;
      const trajectory = view.key === 'recorded' ? scene.recorded : scene.plans[view.key];
      const current = sample(trajectory, times, time);
      // Only the elapsed ego path is drawn; no stacks of future vehicle boxes.
      const elapsed = trajectory.filter((_, index) => times[index] < time);
      elapsed.push(current);
      ctx.strokeStyle = view.trajectoryStyle.line_color;
      ctx.lineWidth = view.trajectoryStyle.line_width * palette.pointsToPixels;
      ctx.globalAlpha = view.trajectoryStyle.line_color_alpha;
      ctx.beginPath(); path(ctx, elapsed); ctx.stroke();
      ctx.globalAlpha = 1;
      for (const actor of scene.actors) {
        const pose = sample(actor.samples, scene.recordedTimes, time);
        if (pose) vehicle(ctx, pose, pose[3], pose[4], palette.agents[actor.kind] || palette.agents.generic_object);
      }
      vehicle(ctx, current, data.ego.length, data.ego.width, palette.agents.ego, true);
      // Expose the rendered metric pose for accessible descriptions and QA.
      view.canvas.dataset.pose = JSON.stringify(current);
      view.canvas.setAttribute('aria-label', `${view.label}, at ${time.toFixed(2)} seconds. Ego ${current[0].toFixed(1)} meters forward, ${Math.abs(current[1]).toFixed(1)} meters ${current[1] >= 0 ? 'left' : 'right'} of its start. Surrounding traffic follows logged tracks.`);
    }
    function render() {
      views.forEach(renderView);
      slider.value = String(time);
      slider.setAttribute('aria-valuetext', `${time.toFixed(2)} seconds into a 4-second plan`);
      timeValue.value = `${time.toFixed(2)} / 4.00 s`;
      player.dataset.time = String(time);
    }
    function setPlaying(value, message) {
      playing = value;
      player.dataset.playing = String(value);
      play.textContent = value ? 'Pause' : time >= data.duration ? 'Play again' : 'Play';
      play.setAttribute('aria-label', `${value ? 'Pause' : time >= data.duration ? 'Replay' : 'Play'} BEV animation`);
      status.textContent = message || (value ? 'Playing · recorded traffic' : 'Paused');
      if (request !== null) cancelAnimationFrame(request);
      request = null;
      lastFrame = null;
      nextRenderAt = null;
      if (value) request = requestAnimationFrame(tick);
    }
    function tick(timestamp) {
      if (!playing) return;
      if (lastFrame !== null) time = Math.min(data.duration, time + (timestamp - lastFrame) / 1000 * PLAYBACK_RATE);
      lastFrame = timestamp;
      // Keep the clock tied to elapsed time, but draw at 30 fps. Skip missed
      // render deadlines instead of slowing playback or drawing catch-up frames.
      if (nextRenderAt === null) nextRenderAt = timestamp;
      if (timestamp + 0.1 >= nextRenderAt || time >= data.duration) {
        render();
        nextRenderAt += Math.max(1, Math.floor((timestamp - nextRenderAt) / FRAME_INTERVAL_MS) + 1) * FRAME_INTERVAL_MS;
      }
      if (time >= data.duration) setPlaying(false, 'Plan complete · replay to watch again');
      else request = requestAnimationFrame(tick);
    }
    play.addEventListener('click', () => {
      if (time >= data.duration) { time = 0; render(); }
      setPlaying(!playing);
    });
    restart.addEventListener('click', () => {
      time = 0; render(); setPlaying(true);
    });
    slider.addEventListener('input', () => {
      time = Number(slider.value);
      setPlaying(false, `Paused at ${time.toFixed(2)} seconds`);
      render();
    });
    sceneSelect.addEventListener('change', () => {
      setPlaying(false, 'Ready to play');
      scene = data.scenes[Number(sceneSelect.value)];
      time = 0;
      updateSceneInfo();
      render(); setPlaying(false, 'Ready to play');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) setPlaying(false, 'Paused while the page is hidden');
    });
    // Playback always starts on explicit input, including reduced-motion settings.
    configureViews();
    Promise.all(data.scenes.map(item => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => { maps.set(item, image); resolve(); };
      image.onerror = reject;
      image.src = item.mapImage;
    }))).then(() => {
      player.hidden = false;
      render();
      setPlaying(false, 'Ready to play');
      player.dispatchEvent(new Event('bev-ready'));
    }).catch(() => {
      const message = document.createElement('p');
      message.className = 'figure-caption';
      message.textContent = 'The BEV map could not load. Reload the page to try playback again.';
      player.after(message);
    });
  }
})();
