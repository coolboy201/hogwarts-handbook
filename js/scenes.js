/* ============================================================
   js/scenes.js — 原创分层 SVG 场景艺术（首屏黑湖城堡 + 九大地点）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  function renderLandingScene() {
    return `
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="蓝灰色黄昏中的黑湖与对岸城堡">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#172231" />
            <stop offset="46%" stop-color="#2c3d52" />
            <stop offset="72%" stop-color="#3f5164" />
            <stop offset="100%" stop-color="#253344" />
          </linearGradient>
          <radialGradient id="duskGlow" cx="54%" cy="54%" r="44%">
            <stop offset="0%" stop-color="#768496" stop-opacity="0.34" />
            <stop offset="55%" stop-color="#3e4f63" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#172231" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="lakeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e2d3e" />
            <stop offset="35%" stop-color="#14202e" />
            <stop offset="100%" stop-color="#0b121c" />
          </linearGradient>
          <linearGradient id="mistGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#8da0b4" stop-opacity="0" />
            <stop offset="32%" stop-color="#b8c7d6" stop-opacity="0.28" />
            <stop offset="68%" stop-color="#a5b7ca" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#8da0b4" stop-opacity="0" />
          </linearGradient>
          <filter id="softBlur">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="warmGlow">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <!-- 天空与黄昏微光 -->
        <rect width="1440" height="580" fill="url(#skyGrad)" />
        <rect width="1440" height="580" fill="url(#duskGlow)" />

        <!-- 几颗初现的微星 -->
        <g fill="#e6eef7" opacity="0.45">
          <circle cx="190" cy="110" r="1.2" />
          <circle cx="340" cy="82" r="1.4" />
          <circle cx="1090" cy="95" r="1.3" />
          <circle cx="1240" cy="145" r="1.1" />
          <circle cx="880" cy="68" r="1.2" />
        </g>

        <!-- 远山山脊层 -->
        <g id="parallax-mountains">
          <path d="M0 535 L140 468 L280 495 L430 432 L610 475 L780 415 L960 468 L1130 422 L1310 480 L1440 448 L1440 570 L0 570 Z" fill="#1e2b3b" opacity="0.72" />
        </g>

        <!-- 城堡与峭壁山脊（远景视差层） -->
        <g id="parallax-castle">
          <!-- 山崖基底 -->
          <path d="M210 565 L350 492 L495 456 L665 442 L840 455 L1005 495 L1175 565 Z" fill="#131d29" />
          <!-- 城堡主体轮廓：高耸塔楼、尖顶、大礼堂与拱桥 -->
          <g fill="#0f1823">
            <!-- 左侧西塔 -->
            <rect x="462" y="348" width="44" height="122" />
            <polygon points="457,348 484,282 511,348" />
            <rect x="502" y="378" width="66" height="90" />
            <!-- 主钟楼与天文高塔 -->
            <rect x="615" y="294" width="64" height="172" />
            <polygon points="608,294 647,204 686,294" />
            <!-- 附塔 -->
            <rect x="576" y="332" width="42" height="134" />
            <polygon points="572,332 597,274 622,332" />
            <!-- 大礼堂长脊与尖窗山墙 -->
            <rect x="676" y="362" width="154" height="104" />
            <polygon points="672,362 753,318 834,362" />
            <polygon points="746,320 753,276 760,320" />
            <!-- 东侧连廊与塔尖 -->
            <rect x="826" y="336" width="48" height="132" />
            <polygon points="821,336 850,264 879,336" />
            <rect x="872" y="390" width="76" height="82" />
            <rect x="938" y="365" width="34" height="108" />
            <polygon points="934,365 955,314 976,365" />
            <!-- 暗窗洞（未点亮） -->
            <g fill="#1c2938" opacity="0.72">
              <rect x="478" y="366" width="6" height="14" rx="3" />
              <rect x="524" y="398" width="7" height="15" rx="3" />
              <rect x="628" y="318" width="6" height="16" rx="3" />
              <rect x="655" y="352" width="6" height="15" rx="3" />
              <rect x="708" y="384" width="8" height="22" rx="4" />
              <rect x="772" y="384" width="8" height="22" rx="4" />
              <rect x="844" y="356" width="6" height="15" rx="3" />
              <rect x="900" y="408" width="6" height="14" rx="3" />
            </g>
          </g>

          <!-- 仅部分窗户亮着暖光（各自独立微弱节律） -->
          <g filter="url(#warmGlow)">
            <rect class="twilight-window-a" x="480" y="394" width="7" height="15" rx="3" fill="#f1c572" />
            <rect class="twilight-window-b" x="593" y="368" width="6" height="14" rx="3" fill="#eab75d" />
            <rect class="twilight-window-c" x="642" y="328" width="7" height="16" rx="3" fill="#f5ce80" />
            <rect class="twilight-window-a" x="642" y="376" width="7" height="14" rx="3" fill="#e9b55a" />
            <!-- 大礼堂三扇亮起的暖窗 -->
            <rect class="twilight-window-b" x="728" y="382" width="9" height="26" rx="4" fill="#f4ca78" />
            <rect class="twilight-window-a" x="750" y="382" width="9" height="26" rx="4" fill="#f7d58d" />
            <rect class="twilight-window-c" x="794" y="384" width="8" height="24" rx="4" fill="#e6b157" />
            <!-- 东塔零星暖灯 -->
            <rect class="twilight-window-b" x="846" y="392" width="7" height="15" rx="3" fill="#f0c16b" />
            <rect class="twilight-window-c" x="952" y="394" width="6" height="13" rx="3" fill="#e7b45c" />
          </g>
        </g>

        <!-- 黑湖近景水面层（移动略快于城堡形成轻微视差） -->
        <g id="parallax-lake">
          <rect x="-40" y="556" width="1520" height="360" fill="url(#lakeGrad)" />
          <!-- 岸线微光 -->
          <line x1="-40" y1="557" x2="1480" y2="557" stroke="#53687e" stroke-opacity="0.32" stroke-width="1.5" />

          <!-- 水中隐约的窗光倒影 -->
          <g class="lake-reflection-shimmer" filter="url(#softBlur)" fill="#e7b862">
            <rect x="479" y="572" width="7" height="58" rx="4" opacity="0.32" />
            <rect x="640" y="568" width="9" height="84" rx="5" opacity="0.42" />
            <rect x="726" y="566" width="12" height="112" rx="6" opacity="0.48" />
            <rect x="748" y="566" width="14" height="126" rx="6" opacity="0.52" />
            <rect x="792" y="570" width="9" height="86" rx="5" opacity="0.38" />
            <rect x="844" y="574" width="8" height="62" rx="4" opacity="0.34" />
          </g>

          <!-- 柔和湖面横纹 -->
          <g stroke="#8da6bf" stroke-opacity="0.11" stroke-width="1.2">
            <line x1="120" y1="612" x2="360" y2="612" />
            <line x1="590" y1="636" x2="910" y2="636" />
            <line x1="980" y1="674" x2="1280" y2="674" />
            <line x1="240" y1="718" x2="540" y2="718" />
            <line x1="650" y1="758" x2="960" y2="758" />
          </g>
        </g>

        <!-- 掠过湖面的低雾层 -->
        <g id="parallax-mist">
          <ellipse class="lake-mist-slow" cx="460" cy="562" rx="430" ry="34" fill="url(#mistGrad)" filter="url(#softBlur)" />
          <ellipse class="lake-mist-mid" cx="980" cy="578" rx="460" ry="30" fill="url(#mistGrad)" filter="url(#softBlur)" />
        </g>
      </svg>
    `;
  }

  function renderLocationScene(locationId, options) {
    const opts = options || {};
    switch (locationId) {
      case 'great_hall':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="大礼堂浮空烛火与长桌场景">
            <defs>
              <linearGradient id="ghBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#121d2e" />
                <stop offset="60%" stop-color="#1c2b40" />
                <stop offset="100%" stop-color="#171411" />
              </linearGradient>
              <radialGradient id="ghCandle" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffe5a3" stop-opacity="0.95" />
                <stop offset="100%" stop-color="#e2a84b" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#ghBg)" />
            <!-- 高窗 -->
            <g fill="#2d435f" stroke="#536a86" stroke-width="1.5">
              <path d="M52 145 V58 Q74 28 96 58 V145 Z" />
              <path d="M188 145 V52 Q210 22 232 52 V145 Z" />
              <path d="M324 145 V58 Q346 28 368 58 V145 Z" />
            </g>
            <!-- 浮空烛火 -->
            <g class="candle-float-a">
              <circle cx="90" cy="52" r="14" fill="url(#ghCandle)" />
              <rect x="88" y="54" width="4" height="16" rx="1" fill="#f7efe0" />
              <circle cx="210" cy="40" r="16" fill="url(#ghCandle)" />
              <rect x="208" y="42" width="4" height="18" rx="1" fill="#f7efe0" />
              <circle cx="330" cy="54" r="14" fill="url(#ghCandle)" />
              <rect x="328" y="56" width="4" height="16" rx="1" fill="#f7efe0" />
            </g>
            <g class="candle-float-b">
              <circle cx="148" cy="70" r="13" fill="url(#ghCandle)" />
              <rect x="146" y="72" width="4" height="14" rx="1" fill="#f7efe0" />
              <circle cx="272" cy="68" r="13" fill="url(#ghCandle)" />
              <rect x="270" y="70" width="4" height="14" rx="1" fill="#f7efe0" />
            </g>
            <!-- 长桌透视 -->
            <polygon points="36,220 96,154 140,154 118,220" fill="#4f3520" stroke="#85623b" stroke-width="1" />
            <polygon points="154,220 176,154 244,154 266,220" fill="#5b3e26" stroke="#997244" stroke-width="1" />
            <polygon points="302,220 280,154 324,154 384,220" fill="#4f3520" stroke="#85623b" stroke-width="1" />
            <!-- 桌上微光高脚杯 -->
            <g fill="#dfb86c" opacity="0.82">
              <rect x="192" y="164" width="4" height="8" rx="1" />
              <rect x="222" y="168" width="4" height="8" rx="1" />
              <rect x="108" y="170" width="4" height="7" rx="1" />
              <rect x="308" y="170" width="4" height="7" rx="1" />
            </g>
          </svg>
        `;

      case 'gryffindor':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="格兰芬多休息室壁炉与织物场景">
            <defs>
              <linearGradient id="grBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2c1619" />
                <stop offset="100%" stop-color="#170c0e" />
              </linearGradient>
              <radialGradient id="hearthGlow" cx="38%" cy="76%" r="48%">
                <stop offset="0%" stop-color="#ffba5a" stop-opacity="0.9" />
                <stop offset="55%" stop-color="#b54424" stop-opacity="0.35" />
                <stop offset="100%" stop-color="#2c1619" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#grBg)" />
            <rect width="420" height="220" fill="url(#hearthGlow)" />
            <!-- 石砌壁炉 -->
            <rect x="76" y="76" width="144" height="122" rx="4" fill="#3b2622" stroke="#6c4d3a" stroke-width="2" />
            <path d="M104 198 V126 Q148 92 192 126 V198 Z" fill="#1b0d0b" />
            <!-- 跳动炉火 -->
            <path class="candle-float-a" d="M126 190 Q148 130 168 190 Z" fill="#e56b2e" />
            <path class="candle-float-b" d="M136 190 Q150 150 162 190 Z" fill="#ffd27d" />
            <!-- 暗红金线挂毯 -->
            <rect x="266" y="38" width="96" height="124" rx="4" fill="#701f23" stroke="#cfa154" stroke-width="2" />
            <path d="M284 62 H344 M284 86 H344 M296 112 L314 96 L332 112 L314 134 Z" stroke="#e4bc72" stroke-width="1.5" fill="none" />
            <!-- 织物地毯 -->
            <ellipse cx="220" cy="206" rx="165" ry="18" fill="#5e1b1e" stroke="#b68940" stroke-width="1.2" />
          </svg>
        `;

      case 'slytherin':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="斯莱特林休息室石拱与湖底水影场景">
            <defs>
              <linearGradient id="slBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0d2220" />
                <stop offset="100%" stop-color="#091516" />
              </linearGradient>
              <linearGradient id="waterWin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2c6f60" />
                <stop offset="100%" stop-color="#113631" />
              </linearGradient>
            </defs>
            <rect width="420" height="220" fill="url(#slBg)" />
            <!-- 湖底高窗 -->
            <clipPath id="slyWinClip">
              <path d="M72 184 V48 Q144 12 216 48 V184 Z" />
            </clipPath>
            <path d="M72 184 V48 Q144 12 216 48 V184 Z" fill="url(#waterWin)" stroke="#4c7a6e" stroke-width="2" />
            <!-- 窗外缓慢掠过的水影 -->
            <g clip-path="url(#slyWinClip)">
              <path class="underwater-shadow" d="M60 112 Q118 86 178 106 Q135 128 60 112 Z" fill="#081a18" />
              <line x1="95" y1="30" x2="115" y2="178" stroke="#7cd1ba" stroke-opacity="0.16" stroke-width="10" />
              <line x1="158" y1="26" x2="176" y2="178" stroke="#7cd1ba" stroke-opacity="0.12" stroke-width="8" />
            </g>
            <!-- 石拱与冷光石雕灯柱 -->
            <path d="M24 220 V38 Q144 -6 264 38 V220" fill="none" stroke="#223b37" stroke-width="14" />
            <rect x="292" y="72" width="24" height="132" rx="4" fill="#1e3431" stroke="#5c8a7e" stroke-width="1.5" />
            <circle class="twilight-window-b" cx="304" cy="70" r="16" fill="#7be0c2" opacity="0.28" />
            <circle cx="304" cy="70" r="7" fill="#c3f7e6" />
          </svg>
        `;

      case 'ravenclaw':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="拉文克劳高塔窗景与星图场景">
            <defs>
              <linearGradient id="rcBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#101c36" />
                <stop offset="100%" stop-color="#192846" />
              </linearGradient>
            </defs>
            <rect width="420" height="220" fill="url(#rcBg)" />
            <!-- 穹顶星图弧线 -->
            <g stroke="#d7b46a" stroke-opacity="0.34" fill="none">
              <circle cx="210" cy="36" r="145" stroke-dasharray="4 6" />
              <circle cx="210" cy="36" r="95" />
            </g>
            <!-- 高塔三连拱窗 -->
            <g fill="#0c1529" stroke="#5775a8" stroke-width="2">
              <path d="M56 175 V66 Q94 30 132 66 V175 Z" />
              <path d="M162 175 V54 Q210 18 258 54 V175 Z" />
              <path d="M288 175 V66 Q326 30 364 66 V175 Z" />
            </g>
            <!-- 窗外繁星与弯月 -->
            <g fill="#f1e4c0">
              <circle cx="88" cy="76" r="1.6" />
              <circle cx="114" cy="96" r="1.2" />
              <circle cx="192" cy="64" r="1.8" />
              <circle cx="232" cy="82" r="1.5" />
              <circle cx="322" cy="74" r="1.7" />
              <path d="M214 58 A10 10 0 1 0 226 70 A8 8 0 1 1 214 58 Z" />
            </g>
            <!-- 窗台黄铜星盘 -->
            <g stroke="#e0bc72" fill="none" stroke-width="1.8">
              <circle cx="276" cy="144" r="22" />
              <ellipse cx="276" cy="144" rx="22" ry="9" />
              <line x1="276" y1="166" x2="276" y2="192" />
              <line x1="260" y1="192" x2="292" y2="192" />
            </g>
          </svg>
        `;

      case 'hufflepuff':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="赫奇帕奇圆形木门与植物场景">
            <defs>
              <linearGradient id="hpBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2c2113" />
                <stop offset="100%" stop-color="#1c140b" />
              </linearGradient>
              <radialGradient id="hpWarm" cx="50%" cy="55%" r="55%">
                <stop offset="0%" stop-color="#e9b95d" stop-opacity="0.34" />
                <stop offset="100%" stop-color="#1c140b" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#hpBg)" />
            <rect width="420" height="220" fill="url(#hpWarm)" />
            <!-- 圆形橡木门洞 -->
            <circle cx="138" cy="128" r="66" fill="#4f361e" stroke="#b98a42" stroke-width="5" />
            <circle cx="138" cy="128" r="54" fill="#634426" stroke="#8f6632" stroke-width="1.5" />
            <circle cx="164" cy="128" r="6" fill="#e0b865" />
            <!-- 悬吊植物与藤蔓 -->
            <g stroke="#5a854b" stroke-width="2.2" fill="none">
              <path d="M286 24 V66" stroke="#a67f39" stroke-width="1.5" />
              <ellipse cx="286" cy="70" rx="20" ry="10" fill="#8b4d2b" stroke="none" />
              <path d="M270 72 Q260 102 272 126" />
              <path d="M286 76 Q290 112 280 142" />
              <path d="M302 72 Q314 102 302 128" />
            </g>
            <!-- 木架与刻年铜壶 -->
            <rect x="236" y="164" width="136" height="10" rx="2" fill="#5c3e20" />
            <ellipse cx="284" cy="150" rx="18" ry="14" fill="#c98e46" stroke="#f0c783" stroke-width="1.4" />
            <path d="M302 146 Q314 144 312 154" stroke="#f0c783" stroke-width="2.5" fill="none" />
          </svg>
        `;

      case 'potions': {
        const smoke = opts.smokeColor || '#9ab0c4';
        const liquid = opts.liquidColor || '#32485c';
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="魔药教室坩埚与变色烟雾场景">
            <defs>
              <linearGradient id="poBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#131922" />
                <stop offset="100%" stop-color="#0d1118" />
              </linearGradient>
              <radialGradient id="smokeGlow" cx="50%" cy="46%" r="42%">
                <stop offset="0%" stop-color="${smoke}" stop-opacity="0.52" />
                <stop offset="100%" stop-color="${smoke}" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#poBg)" />
            <!-- 石拱与药架 -->
            <rect x="28" y="34" width="96" height="114" rx="4" fill="#1c232d" stroke="#364252" stroke-width="1.5" />
            <g opacity="0.85">
              <rect x="44" y="54" width="14" height="24" rx="3" fill="#6b8eb5" />
              <rect x="68" y="50" width="14" height="28" rx="3" fill="#c7954c" />
              <rect x="92" y="58" width="14" height="20" rx="3" fill="#6d9c7d" />
              <rect x="52" y="102" width="16" height="24" rx="3" fill="#8f6fa3" />
              <rect x="82" y="106" width="16" height="20" rx="3" fill="#b86b52" />
            </g>
            <!-- 变色烟雾 -->
            <ellipse cx="242" cy="96" rx="95" ry="66" fill="url(#smokeGlow)" />
            <g class="cauldron-smoke" fill="${smoke}" opacity="0.62">
              <circle cx="232" cy="94" r="20" />
              <circle cx="256" cy="82" r="24" />
              <circle cx="242" cy="60" r="16" />
            </g>
            <!-- 锡镴坩埚与炉火 -->
            <ellipse cx="242" cy="196" rx="46" ry="10" fill="#d96b2b" opacity="0.55" />
            <path d="M188 134 H296 Q292 192 242 192 Q192 192 188 134 Z" fill="#232a33" stroke="#5c6a7a" stroke-width="2" />
            <ellipse cx="242" cy="134" rx="54" ry="12" fill="${liquid}" stroke="#7f8f9f" stroke-width="2" />
          </svg>
        `;
      }

      case 'greenhouse':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="温室玻璃穹顶与草木场景">
            <defs>
              <linearGradient id="gnBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#223a3b" />
                <stop offset="100%" stop-color="#13221f" />
              </linearGradient>
            </defs>
            <rect width="420" height="220" fill="url(#gnBg)" />
            <!-- 铸铁玻璃穹顶 -->
            <path d="M30 220 V96 Q210 -12 390 96 V220" fill="none" stroke="#6c8d84" stroke-width="3" />
            <path d="M110 220 V56 M210 220 V38 M310 220 V56" stroke="#53736b" stroke-width="1.5" opacity="0.65" />
            <!-- 雾光斜射 -->
            <polygon points="150,40 230,40 180,210 80,210" fill="#cce8d8" opacity="0.09" />
            <!-- 木台与月露草/萤火苔 -->
            <rect x="46" y="164" width="328" height="14" rx="3" fill="#4f3b27" />
            <rect x="92" y="136" width="38" height="28" rx="3" fill="#8b4d2b" />
            <path d="M111 136 Q96 106 108 92 Q122 106 111 136 Z" fill="#8bb9e6" />
            <path d="M111 136 Q128 112 138 102 Q132 126 111 136 Z" fill="#6f9fd1" />
            <rect x="270" y="138" width="42" height="26" rx="3" fill="#7c4729" />
            <circle class="twilight-window-a" cx="290" cy="126" r="14" fill="#f2c96d" opacity="0.72" />
            <!-- 桌上观察册 -->
            <rect x="176" y="148" width="64" height="16" rx="2" fill="#e6d6b5" stroke="#9e8251" stroke-width="1.2" />
          </svg>
        `;

      case 'library':
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="图书馆书架阅读灯与旧巡查日志场景">
            <defs>
              <linearGradient id="lbBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#191614" />
                <stop offset="100%" stop-color="#120f0d" />
              </linearGradient>
              <radialGradient id="lampPool" cx="52%" cy="66%" r="44%">
                <stop offset="0%" stop-color="#f2c774" stop-opacity="0.58" />
                <stop offset="100%" stop-color="#191614" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#lbBg)" />
            <!-- 书架与典籍 -->
            <g fill="#2b2119" stroke="#453528" stroke-width="1">
              <rect x="26" y="20" width="110" height="126" />
              <rect x="284" y="20" width="110" height="126" />
            </g>
            <g opacity="0.8">
              <rect x="38" y="34" width="10" height="36" fill="#69342c" />
              <rect x="52" y="38" width="12" height="32" fill="#324c66" />
              <rect x="68" y="32" width="9" height="38" fill="#596b45" />
              <rect x="300" y="34" width="12" height="36" fill="#7c5b2c" />
              <rect x="318" y="38" width="10" height="32" fill="#5c2d31" />
            </g>
            <!-- 黄铜阅读灯与光晕 -->
            <rect width="420" height="220" fill="url(#lampPool)" />
            <path d="M196 106 Q216 86 236 106 Z" fill="#c79b49" />
            <line x1="216" y1="106" x2="216" y2="160" stroke="#a67c35" stroke-width="3" />
            <!-- 桌面与摊开的旧巡查日志 + 页边刻痕 -->
            <rect x="60" y="160" width="300" height="44" rx="4" fill="#3b291c" />
            <polygon points="146,166 216,158 286,166 278,194 216,188 154,194" fill="#efe3c8" stroke="#9e8251" stroke-width="1.2" />
            <g stroke="#5a3d1e" stroke-width="1.4">
              <line x1="258" y1="170" x2="258" y2="180" />
              <line x1="263" y1="170" x2="263" y2="180" />
              <line x1="268" y1="170" x2="268" y2="180" />
            </g>
          </svg>
        `;

      case 'forbidden_forest':
      default:
        return `
          <svg viewBox="0 0 420 220" role="img" aria-label="禁林月雾银桦与远方提灯场景">
            <defs>
              <linearGradient id="ffBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0f1b28" />
                <stop offset="65%" stop-color="#192938" />
                <stop offset="100%" stop-color="#0c141d" />
              </linearGradient>
              <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffd57a" stop-opacity="0.92" />
                <stop offset="50%" stop-color="#d49c42" stop-opacity="0.32" />
                <stop offset="100%" stop-color="#0f1b28" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="420" height="220" fill="url(#ffBg)" />
            <!-- 冷月 -->
            <circle cx="98" cy="46" r="18" fill="#d8e6f2" opacity="0.72" />
            <!-- 远方摇曳的走失提灯 -->
            <g class="forest-lantern-sway">
              <circle cx="244" cy="116" r="44" fill="url(#lanternGlow)" />
              <rect x="239" y="108" width="10" height="14" rx="2" fill="#ffe4a1" stroke="#9e7430" stroke-width="1.5" />
            </g>
            <!-- 三叉银桦树干与树影 -->
            <g stroke="#293845" stroke-linecap="round" fill="none">
              <path d="M56 220 V42 M356 220 V36" stroke="#101a24" stroke-width="18" />
              <path d="M294 220 V116 L272 68 M294 116 L296 60 M294 116 L322 72" stroke="#8ea1b0" stroke-width="6" opacity="0.75" />
            </g>
            <!-- 银桦树干上的萤火苔微光 -->
            <circle class="twilight-window-a" cx="294" cy="144" r="4" fill="#f3cb77" />
            <circle class="twilight-window-b" cx="290" cy="156" r="3" fill="#e6b85c" />
            <!-- 低雾 -->
            <ellipse class="lake-mist-slow" cx="210" cy="202" rx="220" ry="26" fill="#9fb5c9" opacity="0.22" />
          </svg>
        `;
    }
  }

  window.HogwartsApp.Scenes = {
    renderLandingScene,
    renderLocationScene
  };
})();
