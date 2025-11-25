(function () {
  "use strict";

  var canvas = document.getElementById("pond");
  var ctx = canvas.getContext("2d");

  var assets = {};
  var fishes = [];
  var overlayPattern = null;
  var displacementPattern = null;
  var overlayOffset = { x: 0, y: 0 };
  var displacementOffset = { x: 0, y: 0 };
  var lastTimestamp = 0;
  var stagePadding = 100;
  var dpr = window.devicePixelRatio || 1;
  var size = { width: window.innerWidth, height: window.innerHeight };

  var sources = {
    background: "https://pixijs.com/assets/tutorials/fish-pond/pond_background.jpg",
    fish1: "https://pixijs.com/assets/tutorials/fish-pond/fish1.png",
    fish2: "https://pixijs.com/assets/tutorials/fish-pond/fish2.png",
    fish3: "https://pixijs.com/assets/tutorials/fish-pond/fish3.png",
    fish4: "https://pixijs.com/assets/tutorials/fish-pond/fish4.png",
    fish5: "https://pixijs.com/assets/tutorials/fish-pond/fish5.png",
    overlay: "https://pixijs.com/assets/tutorials/fish-pond/wave_overlay.png",
    displacement: "https://pixijs.com/assets/tutorials/fish-pond/displacement_map.png",
  };

  function resize() {
    size.width = window.innerWidth;
    size.height = window.innerHeight;

    canvas.style.width = size.width + "px";
    canvas.style.height = size.height + "px";
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("이미지를 불러오지 못했습니다: " + src));
      };
      img.src = src;
    });
  }

  function preload() {
    var keys = Object.keys(sources);
    var loaders = keys.map(function (key) {
      return loadImage(sources[key]).then(function (img) {
        assets[key] = img;
      });
    });

    return Promise.all(loaders);
  }

  function initFishes() {
    var fishKeys = ["fish1", "fish2", "fish3", "fish4", "fish5"];
    var fishCount = 20;

    fishes = [];

    for (var i = 0; i < fishCount; i++) {
      var key = fishKeys[i % fishKeys.length];

      fishes.push({
        image: assets[key],
        x: Math.random() * size.width,
        y: Math.random() * size.height,
        direction: Math.random() * Math.PI * 2,
        speed: 2 + Math.random() * 2,
        turnSpeed: Math.random() - 0.8,
        scale: 0.5 + Math.random() * 0.2,
      });
    }
  }

  function drawBackground() {
    var bg = assets.background;
    if (!bg) {
      return;
    }

    var coverScale =
      Math.max(size.width / bg.width, size.height / bg.height) * 1.2;
    var drawWidth = bg.width * coverScale;
    var drawHeight = bg.height * coverScale;
    var drawX = (size.width - drawWidth) / 2;
    var drawY = (size.height - drawHeight) / 2;

    ctx.drawImage(bg, drawX, drawY, drawWidth, drawHeight);
  }

  function drawFishes() {
    for (var i = 0; i < fishes.length; i++) {
      var fish = fishes[i];
      var img = fish.image;

      if (!img) {
        continue;
      }

      ctx.save();
      ctx.translate(fish.x, fish.y);
      ctx.rotate(-fish.direction - Math.PI / 2);
      ctx.scale(fish.scale, fish.scale);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    }
  }

  function drawWater(elapsedMs) {
    if (assets.overlay && !overlayPattern) {
      overlayPattern = ctx.createPattern(assets.overlay, "repeat");
    }
    if (assets.displacement && !displacementPattern) {
      displacementPattern = ctx.createPattern(assets.displacement, "repeat");
    }

    if (overlayPattern) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.globalCompositeOperation = "soft-light";
      ctx.translate(
        overlayOffset.x % assets.overlay.width,
        overlayOffset.y % assets.overlay.height
      );
      ctx.fillStyle = overlayPattern;
      ctx.fillRect(
        -assets.overlay.width,
        -assets.overlay.height,
        size.width + assets.overlay.width * 2,
        size.height + assets.overlay.height * 2
      );
      ctx.restore();
    }

    if (displacementPattern) {
      var scalePulse = 1.02 + Math.sin(elapsedMs * 0.001) * 0.02;

      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.globalCompositeOperation = "overlay";
      ctx.translate(
        displacementOffset.x % assets.displacement.width,
        displacementOffset.y % assets.displacement.height
      );
      ctx.scale(scalePulse, scalePulse);
      ctx.fillStyle = displacementPattern;
      ctx.fillRect(
        -stagePadding,
        -stagePadding,
        size.width + stagePadding * 2,
        size.height + stagePadding * 2
      );
      ctx.restore();
    }
  }

  function update(deltaMs, elapsedMs) {
    var delta = deltaMs / 16.6667;
    var boundWidth = size.width + stagePadding * 2;
    var boundHeight = size.height + stagePadding * 2;

    for (var i = 0; i < fishes.length; i++) {
      var fish = fishes[i];

      fish.direction += fish.turnSpeed * 0.01 * delta;
      fish.x += Math.sin(fish.direction) * fish.speed * delta;
      fish.y += Math.cos(fish.direction) * fish.speed * delta;

      if (fish.x < -stagePadding) {
        fish.x += boundWidth;
      }
      if (fish.x > size.width + stagePadding) {
        fish.x -= boundWidth;
      }
      if (fish.y < -stagePadding) {
        fish.y += boundHeight;
      }
      if (fish.y > size.height + stagePadding) {
        fish.y -= boundHeight;
      }
    }

    overlayOffset.x -= delta;
    overlayOffset.y -= delta;
    displacementOffset.x += 0.35 * delta;
    displacementOffset.y -= 0.25 * delta;

    ctx.clearRect(0, 0, size.width, size.height);
    drawBackground();
    drawFishes();
    drawWater(elapsedMs);
  }

  function loop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }

    var deltaMs = timestamp - lastTimestamp;
    lastTimestamp = timestamp;

    update(deltaMs, timestamp);
    window.requestAnimationFrame(loop);
  }

  function start() {
    resize();
    initFishes();
    window.requestAnimationFrame(loop);
  }

  function init() {
    preload()
      .then(start)
      .catch(function (error) {
        console.error("초기화 중 오류가 발생했습니다:", error);
      });
  }

  window.addEventListener("resize", resize);
  init();
})();
