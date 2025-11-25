(function () {
  "use strict";

  // PixiJS로 어항을 만드는 간단한 예제.
  // 실행 흐름: PixiJS 앱 생성 → 필요한 이미지 미리 로드 → 배경/물고기/효과 추가 → 매 프레임마다 애니메이션 갱신.
  var app;
  var fishes = []; // 물고기 스프라이트를 보관해 위치/회전을 매 프레임 갱신한다.
  var waterOverlay; // 수면 위에 깔아둘 물결 무늬(TilingSprite).

  function addBackground() {
    // 화면 비율에 맞게 배경 이미지를 늘리기 위해 스프라이트를 만든다.
    var background = PIXI.Sprite.from("background"); // preload에서 alias로 등록한 텍스처 이름

    // 중앙 기준(0.5, 0.5)으로 회전/스케일이 적용되도록 기준점을 가운데로 설정.
    background.anchor.set(0.5);

    // 가로/세로 중 더 큰 쪽에 맞춰 1.2배 확대하여 빈 공간이 보이지 않게 한다.
    if (app.screen.width > app.screen.height) {
      background.width = app.screen.width * 1.2;
      background.scale.y = background.scale.x;
    } else {
      background.height = app.screen.height * 1.2;
      background.scale.x = background.scale.y;
    }

    // 배경을 화면 중앙에 배치.
    background.x = app.screen.width / 2;
    background.y = app.screen.height / 2;

    app.stage.addChild(background);
  }

  function addFishes() {
    // 물고기를 담을 컨테이너(그룹)를 스테이지에 올린다.
    var fishContainer = new PIXI.Container();
    app.stage.addChild(fishContainer);

    // 표시할 물고기 수와 사용할 텍스처 목록.
    var fishCount = 20;
    var fishAssets = ["fish1", "fish2", "fish3", "fish4", "fish5"];

    // fishCount만큼 물고기를 생성하고 랜덤한 초기 속성을 부여한다.
    for (var i = 0; i < fishCount; i++) {
      var fishAsset = fishAssets[i % fishAssets.length];
      var fish = PIXI.Sprite.from(fishAsset);

      fish.anchor.set(0.5); // 중심 기준 회전/스케일
      fish.direction = Math.random() * Math.PI * 2; // 이동 방향(라디안)
      fish.speed = 2 + Math.random() * 2; // 이동 속도
      fish.turnSpeed = Math.random() - 0.8; // 매 프레임 방향을 얼마나 틀지
      fish.x = Math.random() * app.screen.width; // 시작 위치 X
      fish.y = Math.random() * app.screen.height; // 시작 위치 Y
      fish.scale.set(0.5 + Math.random() * 0.2); // 크기를 살짝씩 다르게

      fishContainer.addChild(fish);
      fishes.push(fish);
    }
  }

  function animateFishes(time) {
    var delta = time.deltaTime; // PixiJS ticker가 전달하는 프레임 간격(보간용)
    var stagePadding = 100; // 화면 바깥으로 조금 나갔다가 다시 들어오도록 여유값
    var boundWidth = app.screen.width + stagePadding * 2; // 래핑을 위한 가상 너비
    var boundHeight = app.screen.height + stagePadding * 2; // 래핑을 위한 가상 높이

    // 각 물고기의 위치와 회전을 조금씩 변경해 수영하는 효과를 만든다.
    for (var i = 0; i < fishes.length; i++) {
      var fish = fishes[i];

      fish.direction += fish.turnSpeed * 0.01; // 방향을 천천히 틀기
      fish.x += Math.sin(fish.direction) * fish.speed; // 방향에 따라 x 이동
      fish.y += Math.cos(fish.direction) * fish.speed; // 방향에 따라 y 이동
      fish.rotation = -fish.direction - Math.PI / 2; // 시선이 이동 방향을 향하도록 회전

      // 화면을 벗어나면 반대편에서 다시 나타나게(wrap) 한다.
      if (fish.x < -stagePadding) {
        fish.x += boundWidth;
      }
      if (fish.x > app.screen.width + stagePadding) {
        fish.x -= boundWidth;
      }
      if (fish.y < -stagePadding) {
        fish.y += boundHeight;
      }
      if (fish.y > app.screen.height + stagePadding) {
        fish.y -= boundHeight;
      }
    }
  }

  function addWaterOverlay() {
    // 반복 타일 텍스처로 잔잔한 물결 무늬를 만들기 위한 텍스처.
    var texture = PIXI.Texture.from("overlay");

    // TilingSprite: 텍스처를 반복시켜 큰 영역을 덮는 스프라이트.
    waterOverlay = new PIXI.TilingSprite({
      texture: texture,
      width: app.screen.width,
      height: app.screen.height,
    });

    app.stage.addChild(waterOverlay);
  }

  function animateWaterOverlay(time) {
    if (!waterOverlay) {
      return;
    }

    var delta = time.deltaTime; // 프레임마다 약간씩 텍스처 위치를 이동시켜 흐르는 느낌을 준다.
    waterOverlay.tilePosition.x -= delta;
    waterOverlay.tilePosition.y -= delta;
  }

  function addDisplacementEffect() {
    // 수면 굴절 느낌을 위한 변위 맵(displacement map)을 스프라이트로 로드.
    var sprite = PIXI.Sprite.from("displacement");
    sprite.texture.baseTexture.wrapMode = PIXI.WRAP_MODES
      ? PIXI.WRAP_MODES.REPEAT
      : "repeat";

    // DisplacementFilter는 특정 텍스처의 픽셀 값을 이용해 화면을 울렁이게 한다.
    var filter = new PIXI.DisplacementFilter({
      sprite: sprite,
      scale: 50,
    });

    app.stage.filters = [filter];
  }

  function setup() {
    // PixiJS 앱(렌더러 포함) 생성. canvas를 자동으로 만들어준다.
    app = new PIXI.Application();

    // 배경색 지정, 창 크기에 자동 맞춤 설정 후 DOM에 캔버스를 추가.
    return app
      .init({ background: "#1099bb", resizeTo: window })
      .then(function () {
        document.body.appendChild(app.canvas);
      });
  }

  function preload() {
    // 사용할 모든 이미지를 alias와 함께 미리 등록해 둔다.
    var assets = [
      {
        alias: "background",
        src: "https://pixijs.com/assets/tutorials/fish-pond/pond_background.jpg",
      },
      {
        alias: "fish1",
        src: "https://pixijs.com/assets/tutorials/fish-pond/fish1.png",
      },
      {
        alias: "fish2",
        src: "https://pixijs.com/assets/tutorials/fish-pond/fish2.png",
      },
      {
        alias: "fish3",
        src: "https://pixijs.com/assets/tutorials/fish-pond/fish3.png",
      },
      {
        alias: "fish4",
        src: "https://pixijs.com/assets/tutorials/fish-pond/fish4.png",
      },
      {
        alias: "fish5",
        src: "https://pixijs.com/assets/tutorials/fish-pond/fish5.png",
      },
      {
        alias: "overlay",
        src: "https://pixijs.com/assets/tutorials/fish-pond/wave_overlay.png",
      },
      {
        alias: "displacement",
        src: "https://pixijs.com/assets/tutorials/fish-pond/displacement_map.png",
      },
    ];

    // Assets.load는 Promise를 반환하므로 setup 이후 순서대로 이어서 사용 가능.
    return PIXI.Assets.load(assets);
  }

  function start() {
    // 순서대로 요소를 추가하고, 매 프레임 호출될 애니메이션 루프를 등록.
    addBackground();
    addFishes();
    addWaterOverlay();
    addDisplacementEffect();

    app.ticker.add(function (time) {
      animateFishes(time);
      animateWaterOverlay(time);
    });
  }

  function initPixiApp() {
    if (typeof PIXI === "undefined") {
      console.error("PixiJS가 로드되지 않았습니다. CDN URL을 확인하세요.");
      return;
    }

    setup()
      .then(preload)
      .then(start)
      .catch(function (error) {
        console.error("PixiJS 초기화 중 오류 발생:", error);
      });
  }

  initPixiApp();
})();
