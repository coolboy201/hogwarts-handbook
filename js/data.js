/* ============================================================
   js/data.js — 霍格沃茨入学手册核心数据与原创剧情文本
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const ZONES = {
    underground: { id: 'underground', label: '地下', subtitle: '地窖、水下石拱与厨房走廊' },
    castle: { id: 'castle', label: '城堡', subtitle: '大礼堂、主楼梯、图书馆与高塔' },
    grounds: { id: 'grounds', label: '户外', subtitle: '庭院、黑湖岸边、温室与禁林边缘' }
  };

  const HOUSES = {
    gryffindor: {
      id: 'gryffindor',
      name: '格兰芬多',
      motto: '在尚未看清全貌时，仍愿先迈出那一步。',
      crestChar: '狮',
      accent: '#8f2828',
      locationId: 'gryffindor',
      roomTitle: '格兰芬多公共休息室',
      roomAtmosphere: '壁炉炭火噼啪作响，暗红与旧金织锦在石墙上投出温热光影。',
      object: {
        id: 'gryffindor_tapestry',
        name: '焦边金线织锦',
        hotspot: { left: '66%', top: '34%' },
        description: '壁炉旁挂着一幅年代久远的暗红织锦，右下角留着一道细小的火星焦痕。细看针脚，能认出历届新生在炉火边偷偷绣下的姓名缩写。',
        note: '格兰芬多休息室观察：壁炉旁的焦边金线织锦背面，藏着历届新生在守夜时留下的细小针脚与勇气誓言。'
      }
    },
    slytherin: {
      id: 'slytherin',
      name: '斯莱特林',
      motto: '看清暗流走向的人，不必喧哗也能抵达对岸。',
      crestChar: '蛇',
      accent: '#1f5c43',
      locationId: 'slytherin',
      roomTitle: '斯莱特林公共休息室',
      roomAtmosphere: '低矮的石拱撑起湖底长厅，黑湖幽绿的冷光在天花板与银灯间缓缓晃动。',
      object: {
        id: 'slytherin_lamp',
        name: '湖底冷光石雕灯柱',
        hotspot: { left: '68%', top: '42%' },
        description: '靠窗的墨绿石柱上嵌着一盏冷水银灯。每当窗外有巨影缓缓掠过黑湖深处，灯罩上的细纹便会映出一圈细碎的涟漪。',
        note: '斯莱特林休息室观察：湖底石窗外不时有沉静水影掠过，石雕灯柱会随着水压微弱明灭，记录着黑湖的潮汐节奏。'
      }
    },
    ravenclaw: {
      id: 'ravenclaw',
      name: '拉文克劳',
      motto: '把疑问留到天亮，答案自会在星轨之间浮现。',
      crestChar: '鹰',
      accent: '#26487a',
      locationId: 'ravenclaw',
      roomTitle: '拉文克劳公共休息室',
      roomAtmosphere: '高塔拱窗正对夜空与群山，午夜蓝帷幔下，穹顶绘着会缓慢转动的银色星图。',
      object: {
        id: 'ravenclaw_astrolabe',
        name: '偏轨黄铜星盘',
        hotspot: { left: '62%', top: '38%' },
        description: '窗台中央摆着一具旧黄铜星盘。它的内环并不完全遵循星历，每逢阴雾将起之夜，指针便会提前半刻钟转向北坡禁林的方向。',
        note: '拉文克劳休息室观察：高塔窗台的黄铜星盘能提前感应山谷湿气与雾线移动，是前人留下的观雾仪器。'
      }
    },
    hufflepuff: {
      id: 'hufflepuff',
      name: '赫奇帕奇',
      motto: '耐心照料每一株嫩芽的人，总能守住最安稳的灯火。',
      crestChar: '獾',
      accent: '#9c7422',
      locationId: 'hufflepuff',
      roomTitle: '赫奇帕奇公共休息室',
      roomAtmosphere: '圆润的橡木拱门通向低矮温暖的厅堂，悬吊的陶盆与藤蔓在蜜色灯光里散发草木清香。',
      object: {
        id: 'hufflepuff_kettle',
        name: '刻年铜壶与干草束',
        hotspot: { left: '64%', top: '48%' },
        description: '壁龛木架上放着一把磨得发亮的矮脚铜壶，壶身刻着十几个不同年份。旁边倒挂的薄荷与洋甘菊干草束，专为雨夜归来的学生备茶。',
        note: '赫奇帕奇休息室观察：木架上的刻年铜壶与干草束由高年级学生轮流续换，哪怕深夜归校也能喝到一口热草茶。'
      }
    }
  };

  /* 9 个核心地点，分布在地下 / 城堡 / 户外三个空间合理衔接的区域 */
  const LOCATIONS = {
    great_hall: {
      id: 'great_hall',
      name: '大礼堂',
      zone: 'castle',
      floorLabel: '城堡一层 · 主厅',
      coords: { x: 480, y: 370 },
      shortDesc: '四张长桌沿石砌大厅排开，高窗外是沉静的蓝灰夜空。数百支浮空烛火在施了魔法的穹顶下微微摇曳，照亮新生入校后的第一场仪式。',
      detail: '长桌尽头的黄铜烛台没有滴落一滴蜡油，烛火却会随着高窗外风向的变化轻轻偏斜。',
      actionType: 'sorting',
      actionLabel: '参加分院仪式'
    },
    gryffindor: {
      id: 'gryffindor',
      name: '格兰芬多塔楼',
      zone: 'castle',
      floorLabel: '城堡东塔 · 七层',
      coords: { x: 755, y: 155 },
      shortDesc: '沿着会自行偏转的螺旋石阶登上东塔高处，尽头是一幅守着隐蔽门洞的旧肖像。只有被分入格兰芬多的学生，才能在口令落定后推门步入壁炉暖光之中。',
      detail: '塔楼拐角的窗台常年沾着雨水气味，风大时能听见礼堂钟楼传来的低沉回声。',
      actionType: 'house_room',
      houseId: 'gryffindor',
      actionLabel: '进入休息室'
    },
    ravenclaw: {
      id: 'ravenclaw',
      name: '拉文克劳塔楼',
      zone: 'castle',
      floorLabel: '城堡西塔 · 五层',
      coords: { x: 205, y: 150 },
      shortDesc: '西塔顶端的弧形石廊清冷而安静，铜质鹰形门环前从不要求背诵口令，而会向来客抛出一道需要片刻沉思的谜题。',
      detail: '楼梯扶手的黄铜铆钉被无数翻书的手指磨得发亮，夜里能清楚望见黑湖另一端的星影。',
      actionType: 'house_room',
      houseId: 'ravenclaw',
      actionLabel: '进入休息室'
    },
    library: {
      id: 'library',
      name: '图书馆',
      zone: 'castle',
      floorLabel: '城堡二层 · 北翼长廊',
      coords: { x: 480, y: 160 },
      shortDesc: '数万册旧羊皮纸典籍在深色橡木书架间层层叠起，黄铜阅读灯将光晕稳稳压在桌面。靠北的旧档区堆着历年校务抄本与巡夜记录。',
      detail: '长桌边摊着一本边角起毛的旧巡查日志，某一页的页边留着被人用炭笔反复描过的奇特记号。',
      actionType: 'library',
      actionLabel: '翻阅旧巡查日志'
    },
    potions: {
      id: 'potions',
      name: '魔药教室',
      zone: 'underground',
      floorLabel: '地下一层 · 北翼地窖',
      coords: { x: 480, y: 175 },
      shortDesc: '湿凉的条石地窖里弥漫着苦艾与松脂气味，长排玻璃药瓶在微弱火光下泛出琥珀与幽蓝的折光。今晚的操作台上摆着一份供新生练习的原创夜雾配方。',
      detail: '每当不同药材落入锡镴坩埚，升起的烟雾都会立刻变换颜色，连石壁上的水珠也映得斑斓。',
      actionType: 'potions',
      actionLabel: '调配「夜雾澄明剂」'
    },
    slytherin: {
      id: 'slytherin',
      name: '斯莱特林地窖',
      zone: 'underground',
      floorLabel: '地下二层 · 湖底石壁',
      coords: { x: 225, y: 345 },
      shortDesc: '沿着微凉的石阶再往深处走，便来到紧贴黑湖水底的暗绿长廊。光洁的石墙看似毫无缝隙，只有斯莱特林学生知晓如何唤出通往水下拱厅的暗门。',
      detail: '靠近湖壁的石砖常年带着湖水渗出的寒意，静立片刻，隐约能听见水波轻拍石拱的低响。',
      actionType: 'house_room',
      houseId: 'slytherin',
      actionLabel: '进入休息室'
    },
    hufflepuff: {
      id: 'hufflepuff',
      name: '赫奇帕奇酒窖',
      zone: 'underground',
      floorLabel: '地下一层 · 东侧厨房廊',
      coords: { x: 745, y: 345 },
      shortDesc: '顺着飘来烤面包与肉桂香气的石阶往下，拐进堆满橡木桶的暖黄角落。按固定节拍轻敲指定木桶盖，圆形木门便会向赫奇帕奇新生敞开。',
      detail: '木桶堆旁总是摆着一盆修剪整齐的迷迭香，路过时衣袖会沾上一点清爽草木香。',
      actionType: 'house_room',
      houseId: 'hufflepuff',
      actionLabel: '进入休息室'
    },
    greenhouse: {
      id: 'greenhouse',
      name: '温室',
      zone: 'grounds',
      floorLabel: '户外东侧 · 玻璃花房',
      coords: { x: 690, y: 270 },
      shortDesc: '铸铁骨架与微起水雾的玻璃穹顶围出一片四季温润的天地，木台上排满会轻声摇曳的奇异草木，工作台边放着一本翻旧的植物观察册。',
      detail: '玻璃顶棚凝结的露水每隔几秒滑落一滴，恰好落在月露草卷起的叶缘上。',
      actionType: 'greenhouse',
      actionLabel: '翻看植物观察册'
    },
    forbidden_forest: {
      id: 'forbidden_forest',
      name: '禁林入口',
      zone: 'grounds',
      floorLabel: '户外北坡 · 林缘石径',
      coords: { x: 760, y: 120 },
      shortDesc: '高耸的冷杉与银桦在山坡边缘合拢成一道深暗林墙，入夜后低雾常从树根间漫出。管理员在林口木桩旁挂着一盏备用钩环，但今晚提灯似乎不见了踪影。',
      detail: '林缘风声里混着极轻的黄铜磕碰声，仿佛有一盏提灯正独自在雾里缓慢漂移。',
      actionType: 'forest',
      actionLabel: '查看禁林入口'
    }
  };

  /* 地图每个区域的节点与真实走廊路径（供墨迹脚印沿线移动） */
  const MAP_GRAPH = {
    castle: {
      waypoints: {
        great_hall: { x: 480, y: 370 },
        stair_center: { x: 480, y: 268 },
        library: { x: 480, y: 160 },
        west_corridor: { x: 315, y: 245 },
        ravenclaw: { x: 205, y: 150 },
        east_corridor: { x: 645, y: 245 },
        gryffindor: { x: 755, y: 155 },
        portal_underground: { x: 335, y: 370 },
        portal_grounds: { x: 625, y: 370 }
      },
      edges: [
        ['great_hall', 'stair_center'],
        ['stair_center', 'library'],
        ['stair_center', 'west_corridor'],
        ['west_corridor', 'ravenclaw'],
        ['stair_center', 'east_corridor'],
        ['east_corridor', 'gryffindor'],
        ['great_hall', 'portal_underground'],
        ['great_hall', 'portal_grounds']
      ]
    },
    underground: {
      waypoints: {
        portal_castle: { x: 480, y: 95 },
        potions: { x: 480, y: 175 },
        dungeon_cross: { x: 480, y: 295 },
        west_arch: { x: 345, y: 325 },
        slytherin: { x: 225, y: 345 },
        east_cellar: { x: 615, y: 325 },
        hufflepuff: { x: 745, y: 345 }
      },
      edges: [
        ['portal_castle', 'potions'],
        ['potions', 'dungeon_cross'],
        ['dungeon_cross', 'west_arch'],
        ['west_arch', 'slytherin'],
        ['dungeon_cross', 'east_cellar'],
        ['east_cellar', 'hufflepuff']
      ]
    },
    grounds: {
      waypoints: {
        portal_castle: { x: 310, y: 175 },
        courtyard: { x: 430, y: 220 },
        fork_path: { x: 565, y: 225 },
        greenhouse: { x: 690, y: 270 },
        north_slope: { x: 645, y: 155 },
        forbidden_forest: { x: 760, y: 120 }
      },
      edges: [
        ['portal_castle', 'courtyard'],
        ['courtyard', 'fork_path'],
        ['fork_path', 'greenhouse'],
        ['fork_path', 'north_slope'],
        ['north_slope', 'forbidden_forest']
      ]
    }
  };

  /* 分院四道情境选择题 + 同分加试题 */
  const SORTING_QUESTIONS = [
    {
      id: 'q1',
      scenario: '第一题 · 雾夜迷路',
      prompt: '报到第一晚，你在城堡走廊转角与同伴走散，前方的石阶正缓缓偏离原来的方向。你会先怎么做？',
      options: [
        {
          text: '趁石阶还没完全转开，立刻跨上去看清它通往哪一层。',
          weights: { gryffindor: 3, slytherin: 1 },
          reason: '你在走廊石阶转动时选择果断跨步探路，展现出面对未知时先行动的胆识。'
        },
        {
          text: '停在原地观察石阶摆动的规律和墙上肖像的视线，再选稳妥的路线。',
          weights: { ravenclaw: 3, slytherin: 1 },
          reason: '你在迷路时先拆解石阶运行的规律，习惯用观察与推理把握局势。'
        },
        {
          text: '记下身后的路标，顺便留意墙角是否也有同样迷路的新生一起同行。',
          weights: { hufflepuff: 3, gryffindor: 1 },
          reason: '你在陌生环境里仍记挂同行者，重视彼此照应与踏实前行。'
        },
        {
          text: '先找到通往主干道的高处视野，确认最短且不引人注意的捷径。',
          weights: { slytherin: 3, ravenclaw: 1 },
          reason: '你在混乱中优先寻找制高点与最优路径，目标清晰且懂得掌控节奏。'
        }
      ]
    },
    {
      id: 'q2',
      scenario: '第二题 · 走廊异响',
      prompt: '深夜路过二层空教室时，门缝里透出一道微弱的银光，伴随金属轻轻敲击石地的声音。你的第一反应是？',
      options: [
        {
          text: '推开一条门缝先看清楚里面是不是有人遇到麻烦。',
          weights: { gryffindor: 3, hufflepuff: 1 },
          reason: '听到异常动静时你第一时间担心他人安危并主动上前确认。'
        },
        {
          text: '屏息辨认声响节拍与光线颜色，判断这是器具故障还是某种咒语残留。',
          weights: { ravenclaw: 3, gryffindor: 1 },
          reason: '面对走廊异响，你先从光线与节拍入手分析成因，对事物本质充满好奇。'
        },
        {
          text: '记住教室门牌与异响细节，迅速去叫附近的级长或值夜人一同处理。',
          weights: { hufflepuff: 3, ravenclaw: 1 },
          reason: '你冷静记录细节并寻求可靠协作，不让鲁莽把事情推向失控。'
        },
        {
          text: '先隐在廊柱阴影里观察片刻，确认对自己没有风险后再决定是否露面。',
          weights: { slytherin: 3, hufflepuff: 1 },
          reason: '在信息不足时你先隐蔽观察、评估利弊，从不轻易让自己落入被动。'
        }
      ]
    },
    {
      id: 'q3',
      scenario: '第三题 · 队友分歧',
      prompt: '小组魔药作业只剩十分钟，两位队友为「先降火还是先加草药」争执不下，坩埚里的液面开始冒白泡。你如何处理？',
      options: [
        {
          text: '直接接过搅拌棒拍板一个方案，先稳住局面，责任由你来扛。',
          weights: { gryffindor: 3, slytherin: 1 },
          reason: '当团队僵持不下时，你愿意站出来果断拍板并承担后果。'
        },
        {
          text: '用十秒翻开笔记核对气泡颜色对应的温度区间，用依据说服两人。',
          weights: { ravenclaw: 3, hufflepuff: 1 },
          reason: '在争执面前你坚持用笔记与现象作为依据，让理性平息分歧。'
        },
        {
          text: '先安抚两人情绪，把降火与备药拆成两个动作，让每人负责擅长的那一步。',
          weights: { hufflepuff: 3, gryffindor: 1 },
          reason: '你擅长在紧要关头化解冲突，让每个队友都能找到合适的位置一起完成任务。'
        },
        {
          text: '迅速判断哪位队友的方案更容易保住高分，顺势引导两人按更有利的步骤收尾。',
          weights: { slytherin: 3, ravenclaw: 1 },
          reason: '你紧盯最终成果，懂得在有限时间里推动团队选择最有效率的方案。'
        }
      ]
    },
    {
      id: 'q4',
      scenario: '第四题 · 半掩的旧档室',
      prompt: '你在图书馆角落发现一扇忘了上锁的旧档室木门，桌上摆着一册没人看管的早期城堡草图。你会？',
      options: [
        {
          text: '走进去快速翻看一页，看看是不是藏着关于城堡秘密通道的线索。',
          weights: { gryffindor: 2, ravenclaw: 2 },
          reason: '面对未知的秘密草图，你带着强烈的探索欲与行动力想去一探究竟。'
        },
        {
          text: '站在门口细看草图标注的年代和墨迹，记下线索但不擅自翻动原件。',
          weights: { ravenclaw: 3, slytherin: 1 },
          reason: '你既渴望获取知识，又对典籍与细节保持克制而敏锐的洞察力。'
        },
        {
          text: '轻轻掩上门并提醒图书管理员门锁松了，等合规借阅时再来细看。',
          weights: { hufflepuff: 3, ravenclaw: 1 },
          reason: '即使无人注视，你仍守住分寸与诚实，愿意用正大光明的方式去了解世界。'
        },
        {
          text: '记下这扇门的位置与图书管理员的巡视间隔，留待真正需要时再派上用场。',
          weights: { slytherin: 3, gryffindor: 1 },
          reason: '你懂得把偶然发现化作长远筹码，在合适时机才动用手中信息。'
        }
      ]
    }
  ];

  const TIEBREAKER_QUESTION = {
    id: 'tiebreaker',
    scenario: '加试题 · 烛火将熄之前',
    prompt: '分院帽在你耳边低语：「你身上同时闪耀着不止一种特质。若今夜只能带走一样东西走进未知的走廊，你会选哪一件？」',
    optionsByHouse: {
      gryffindor: {
        text: '一盏即使迎风也不会熄灭的铜提灯，照亮你敢于迈出的每一步。',
        reason: '在加试题中，你选择了迎风不熄的提灯，确认了直面未知的勇气。'
      },
      slytherin: {
        text: '一枚能辨认暗门与隐秘捷径的银指环，让你始终掌握主动权。',
        reason: '在加试题中，你选择了辨认暗门的银指环，显露出谋定后动的敏锐。'
      },
      ravenclaw: {
        text: '一册会随你提问而浮现新批注的空白笔记本。',
        reason: '在加试题中，你选择了回应提问的笔记本，将求知放在了首位。'
      },
      hufflepuff: {
        text: '一只装着温热草茶与备用干粮的旧布袋，足以陪同行者走过长夜。',
        reason: '在加试题中，你选择了照顾同行者的布袋，忠诚与温厚最终定下了归属。'
      }
    }
  };

  /* 魔药教室：原创配方「夜雾澄明剂」 */
  const POTION_DATA = {
    name: '夜雾澄明剂',
    goal: '按正确顺序加入三样材料，让坩埚里的夜雾沉降并显出底部秘文。',
    recipeLines: [
      '一、先以「银桦灰」定住冷雾，切忌先下湿润草叶或重石。',
      '二、待灰雾沉静后，再投「月露草」引出深蓝澄光。',
      '三、最后撒入「萤火苔」收拢微光，秘文自会在锅底显现。'
    ],
    correctOrder: ['birch_ash', 'moondew', 'glowmoss'],
    ingredients: [
      { id: 'birch_ash', name: '银桦灰', sub: '干燥细灰 · 定雾之基', color: '#cbd5e1' },
      { id: 'moondew', name: '月露草', sub: '带露银叶 · 澄澈夜色', color: '#60a5fa' },
      { id: 'glowmoss', name: '萤火苔', sub: '暖黄微光 · 收束星火', color: '#f5c469' },
      { id: 'wormwood', name: '苦艾根', sub: '苦涩干根 · 易令药液浑浊', color: '#a87ca0' },
      { id: 'lake_gravel', name: '黑湖砾石', sub: '潮湿细砂 · 会压熄微光', color: '#64748b' }
    ],
    stepSuccess: [
      {
        smokeColor: '#d7e2ec',
        liquidColor: '#4c5f72',
        message: '银桦灰落锅，一缕素白冷雾缓缓沉入锅底，液面变得平顺安稳。请加入第二步材料。'
      },
      {
        smokeColor: '#7fb3f0',
        liquidColor: '#294c7a',
        message: '月露草舒展开来，锅中升起淡蓝烟雾与细碎银点，药液澄澈如夜空。还差最后一步！'
      },
      {
        smokeColor: '#f3cb77',
        liquidColor: '#b98934',
        message: '萤火苔轻触液面，暖金色烟雾散开后，坩埚底部浮现出一行清晰的小字！'
      }
    ],
    wrongHints: {
      wormwood: '苦艾根的涩味让锅里冒出一股紫灰色浓烟！这剂澄明剂不需要苦艾根，请参照配方选用定雾、引光与收光的材料。',
      lake_gravel: '黑湖砾石沉底溅起暗青浊雾，湿砂会把微光压熄。请换用配方中提到的林间干燥材料。',
      wrong_order_step0: '锅里突然鼓起灰白乱泡——第一步必须先用「银桦灰」定住冷雾，再加入其他草叶或苔藓。',
      wrong_order_step1: '烟雾闪了一下暖黄又迅速暗下去——在撒入「萤火苔」之前，需要先用「月露草」把药液引澄。',
      wrong_order_step2: '液面只是微微晃动，没能亮起收束微光——最后一步需要能发光的「萤火苔」。'
    },
    clueText: '【魔药课线索】夜雾澄明剂锅底浮现的提示：「夜雾浓时，唯独长着萤火苔的『三叉银桦』方向不会熄灯；切忌踏入覆满白藓的低洼泥径。」'
  };

  /* 温室：三页可翻阅植物观察册 */
  const GREENHOUSE_PAGES = [
    {
      page: 1,
      title: '第 1 页 · 月露草（Moondew Leaf）',
      tag: '银叶草本 · 喜夜露',
      body: '叶片背面生着细密银绒，只在日落后两小时悄悄张开。它本身不发光，却能把微弱月光折射成柔和的靛蓝，是调制夜雾澄明剂时不可或缺的中段引材。',
      note: '温室批注：采摘时须轻捏叶柄，不可揉碎叶尖露珠。'
    },
    {
      page: 2,
      title: '第 2 页 · 沼洼白藓（Pale Mire-Moss）',
      tag: '湿生苔藓 · 危险警示',
      body: '常成片铺在禁林北坡的低洼处，色泽苍白如霜，踩上去看似松软平整，下方却往往蓄着半尺深的冷泥与沼气。夜里偶有淡蓝磷火从藓丛间浮起。',
      note: '温室批注：入夜巡行务必绕开白藓与淡蓝磷火，那是低洼湿泥的信号。'
    },
    {
      page: 3,
      title: '第 3 页 · 萤火苔与三叉银桦',
      tag: '共生苔类 · 暖黄微光',
      body: '萤火苔极少独活，最爱附着在向东伸展的三叉银桦树皮上。山雾越重，它的暖黄微光越稳，常被历任巡林人用来标记能够安全折返的旧木桩小径。',
      note: '温室批注：若在林中迷失方向，寻找三叉银桦与暖黄苔光往往比盲目折返更稳妥。'
    }
  ];

  /* 图书馆：可展开阅读的旧巡查日志 */
  const LIBRARY_LOG = {
    title: '禁林北坡旧巡查日志（1987年秋 · 抄本）',
    excerpt: '十月十七日，晚雾提前半小时漫过北坡石阶。按例巡检林缘三岔路标：西侧双叉石碑后的木桥去年秋雨冲毁，桥墩下常有淡蓝沼气聚拢；南侧低洼处近来生满白藓，雨后极易陷靴。唯有东侧旧木桩小径地势干燥，沿途银桦树干生着暖黄萤火苔。',
    marginTitle: '页边被炭笔反复描过的记号（点击辨认）',
    marginDetail: '记号由三道短竖刻痕与一盏极小的提灯简画组成。旁注被描得极深：「交接备忘：夜里寻路或找失物，只认『三道刻痕配暖黄微光』的旧木桩；见淡蓝磷火或双叉石碑立刻止步。」',
    clueText: '【图书馆日志线索】旧巡查日志页边被反复描过的记号写明：「寻路只认『三道刻痕』旧木桩与暖黄微光；双叉石碑与淡蓝磷火通往断桥。」'
  };

  /* 禁林晚间支线：「走失的提灯」 */
  const FOREST_STORY = {
    title: '走失的提灯',
    intro: '暮色彻底沉下后，北坡林缘飘起一层齐膝低雾。管理员挂在木桩钩环上的旧黄铜提灯不知何时滑落，正被一阵古怪的晚风推着，在树影深处留下一串断续的暖黄光点。你握紧手册，沿着微湿的落叶小径步入林缘。',
    crossroadsPrompt: '前行百步，林间出现一处三岔空地，雾中立着三处路标。你回想起在魔药教室与图书馆收集到的线索，决定选择哪一条路？',
    signposts: [
      {
        id: 'stone_blue',
        title: '西侧 · 刻着双叉纹的石碑',
        desc: '石碑后方的林雾里飘着几缕清冷的淡蓝磷火，风里隐约传来溪水拍岸声。',
        correct: false,
        feedback: '你沿着淡蓝磷火走了十几步，潮冷雾气骤然扑面——前方正是巡查日志里提到的断桥残墩，磷火只是湿谷升起的沼气。好在你及时停住脚步，决定退回三岔路标重新判断。'
      },
      {
        id: 'moss_hollow',
        title: '南侧 · 覆满白藓的矮石堆',
        desc: '石堆旁的小径斜向下延伸，地面铺着一层泛白发亮的厚密苔藓。',
        correct: false,
        feedback: '才刚踏进低洼小径两步，鞋底便微微下陷，湿泥迅速渗过鞋边——魔药课锅底的提示果然没错，覆满白藓的低洼处根本不是寻灯的通路。你稳住身形，退回了三岔路标。'
      },
      {
        id: 'timber_three',
        title: '东侧 · 刻着三道竖痕的旧木桩',
        desc: '木桩后方立着一棵向东分枝的三叉银桦，树皮上的萤火苔与远处一抹暖黄光晕彼此呼应。',
        correct: true,
        feedback: ''
      }
    ],
    endingTitle: '林间空地 · 提灯归位',
    endingBody: '顺着三叉银桦与萤火苔的微光前行不到两分钟，林雾忽然散开一片柔和的空地。那盏走失的旧黄铜提灯正安稳地停在一截苔藓树根旁，灯罩温热，旁边蜷着一只银灰色、正好奇盯着灯焰打盹的小兽。你放轻脚步，用树枝拨正灯芯，把提灯轻轻提起；小兽晃了晃耳朵，悄无声息地钻进银桦林影。当你把提灯重新挂回禁林入口的铁钩上时，羊皮纸地图上也缓缓浮现出这条今晚走过的清晰墨线。',
    discoveryNote: '【禁林晚间发现 · 走失的提灯】凭借夜雾澄明剂与旧巡查日志的线索，循着三道刻痕旧木桩与三叉银桦寻回走失的黄铜提灯，并在林间空地偶遇一只温和的银灰小兽。'
  };

  /* 原创支线《雾里的蓝光》完整数据（串联魔药教室、教授 NPC 与 3D 禁林） */
  const MIST_QUEST_DATA = {
    id: 'blue_light_in_mist',
    title: '雾里的蓝光',
    briefLine: '林中小屋的巡林簿受了潮。配一剂显影药水，把还能读出来的那一页带回来。',
    potionName: '显影药水',
    recipeLines: [
      '一、先倒「银露」，在坩埚液面激起一圈清亮波纹。',
      '二、再加「灰苔液」，待缓慢下沉的绿色纹路铺开。',
      '三、最后溶入「月盐」，蓝色微光浮起即成显影药水。'
    ],
    correctOrder: ['silver_dew', 'grey_moss', 'moon_salt'],
    ingredients: [
      { id: 'silver_dew', name: '银露', sub: '清亮银露 · 唤醒墨痕', color: '#cde8ff', tray: true },
      { id: 'grey_moss', name: '灰苔液', sub: '幽绿苔汁 · 沉淀潮气', color: '#64c48a', tray: true },
      { id: 'moon_salt', name: '月盐', sub: '细白晶盐 · 显出蓝光', color: '#70b5ff', tray: true },
      { id: 'wormwood', name: '苦艾根', sub: '苦涩干根 · 会令药液浑浊', color: '#a87ca0', tray: false },
      { id: 'lake_gravel', name: '黑湖砾石', sub: '潮湿细砂 · 会压熄微光', color: '#64748b', tray: false }
    ],
    stepHints: [
      '第一步该放「银露」。先看清托盘上的标签再倒。',
      '银露之后应当加入「灰苔液」，让绿色纹路沉下去。',
      '最后一步只需要「月盐」，不要被旁边多余的瓶子分心。'
    ],
    logRevealLines: [
      '十月廿二 · 雾夜巡林记',
      '……溪桥东岸石缝潮湿，页角已洇开……',
      '蓝光停在空心树下。这里埋着最后一枚巡林徽记。'
    ],
    logClueShort: '蓝光停在空心树下。这里埋着最后一枚巡林徽记。',
    loosePageText: '【脱落的巡林记录】「桥边溪石滑腻，昨夜有人提灯在空心树根旁停了半刻，像是藏下了什么铜质物件。」',
    crestText: '【巡林徽记】一枚氧化发暗的旧黄铜巡林徽记，边缘还沾着湿泥与微弱蓝霜。',
    turnInLines: {
      base: '字迹总算保住了。你做得比我预想的稳当，巡林簿我收下了。',
      withPage: '连溪边脱落的那一页你也找回来了？省了我不少核对的工夫。',
      withCrest: '空心树下的最后一枚巡林徽记……你倒真把那行字读进去了。',
      withBoth: '脱落的记录和最后一枚巡林徽记都在这里。难得有新生把一件事查到这种地步。'
    },
    objectives: {
      talk_professor: '前往魔药教室与教授交谈',
      brew_potion: '按配方配制「显影药水」（银露 → 灰苔液 → 月盐）',
      go_cabin: '前往禁林深处的林中小屋，显影受潮的巡林簿',
      return_or_tree: '可顺路查看空心树下的蓝光，或直接回教室交付记录',
      completed: '《雾里的蓝光》已完成 · 可继续自由探索'
    }
  };

  /* 第一章原创主线《闭馆前的最后一页》完整文本与分支数据 */
  const CHAPTER1_DATA = {
    title: '闭馆前的最后一页',
    labNoteLine: '闭馆前，去找少了一页的书。',
    labNoteFromWrong: '溅在旧实验单上的药液慢慢晕开，纸面浮出一行不属于本课配方的细字：「闭馆前，去找少了一页的书。」',
    labNoteFromPerfect: '教授瞥了一眼你稳妥收尾的坩埚，随手把桌角一卷泛黄的旧实验单推过来，让你滴一滴余液试纸——水痕散开后，纸上赫然显出一行字：「闭馆前，去找少了一页的书。」',
    savedSeatTitle: '三楼阅览室 · 靠窗长桌留座便条',
    savedSeatNote: '等他拍完桌子再来。我知道你会看到那行字。',
    loanRegisterTitle: '抄写室旧桌 · 摊开的借阅册',
    loanRegisterOrdinary: [
      '十月十四日 · 《北境草药图谱》 · 借阅人：马库斯 · 已归还（三楼北架）',
      '十月十六日 · 《夜雾星历补遗》 · 借阅人：海伦娜 · 已归还（特藏柜）',
      '十月十八日 · 《禁林界碑考（残本）》 · 借阅人：克拉拉。归还地点：Allen 旧目录柜。'
    ],
    loanRegisterCircled: '借阅人：克拉拉。归还地点：Allen 旧目录柜。',
    loanRegisterMargin: '这一行是我姐姐的字。',
    catalogCabinetTitle: 'Allen 旧目录柜 · 半拉开的抽屉便条',
    catalogCabinetNote: '我把那本缺了一页的书放回阅览室了，在长桌尽头靠窗的书架上。翻开前，先看看封底。——艾琳',
    missingBookTitle: '靠窗书架 · 少了一页的旧书',
    missingBookBody: '书脊磨得发白，第 47 页被利落地撕去，只剩锯齿状纸边。照着便条翻到封底，指尖摸到夹层里折得极平整的一张硬纸——抽出后，是一幅标注着禁林入口边缘石碑方位的手绘夹层地图。',
    missingBookMapNote: '【夹层地图】标注位置：禁林入口林缘空地西侧，警示牌与提灯转角旁的旧石碑。背面有刻字。',
    aileenIntroLine: '你果然来了。别出声，跟我顺着长桌走一段——维尔前天收走了我的野外笔记，说那里面的路画得不对。',
    aileenWalkLine: '抄写室借阅册上被圈出来的那一行，是我姐姐克拉拉的字。她上周进过禁林，回来以后只留下那本缺了一页的书。',
    aileenAfterBookLine: '封底的夹层地图指向禁林林缘的旧石碑。我先去林口等你——别急着把找到的东西都交给馆里。',
    aileenConfrontLine: '你把石碑拓印先交给了维尔？……为什么不先来找我？那上面刻的是我姐姐的名字。',
    willIntroLine: '欢迎来到 Allen 公共大厅。如果你在找旧档，最好先登记——前阵子有人把馆里的野外笔记带进禁林，回来时连自己走过的路都画不出来。',
    willAskClueLine: '如果你们在阅览室或林缘石碑那边查到什么新线索，记得带回咨询台给我看一眼，旧档案柜的权限我可以替你批。',
    willAfterChoiceLine: '拓印我收进馆藏卷宗了。旧档案室的查阅许可已经记在你名下——下次有异常，还是直接来咨询台找我最稳妥。',
    steleTitle: '禁林林缘 · 苔藓旧石碑',
    steleFront: '石碑正面刻着早已风化的学院巡林界铭：「雾起勿越此碑，返程认灯而行。」',
    choiceAileenTitle: '已将石碑拓印交给艾琳',
    choiceAileenBody: '艾琳盯着拓印上「克拉拉」与明天的日期沉默了片刻，抬头压低声音说：「我带你去姐姐最后记笔记的地方。但在弄清楚之前，这件事先别告诉维尔。」',
    choiceWillTitle: '已将石碑拓印交给维尔',
    choiceWillBody: '维尔扶了扶眼镜，仔细核对完拓印上的刻痕与日期后，将一枚黄铜档案签押推过圆台：「你做得对。旧档案室的查阅权限我批给你了，至于你那位同学……她恐怕不会高兴。」'
  };


  const QUEST_13_DATA = {
    title: '第十三根熄灭的蜡烛',
    lecternNotice: {
      title: '大礼堂教师席 · 学院公告与晚宴日程',
      body: [
        '【今夜礼堂日程】19:00 新生迎新晚宴 · 20:30 穹顶星象映照校验 · 22:00 宵禁钟声。',
        '【值夜备忘】近期有高年级学生反映，翡银学院长桌中段上方总有一根漂浮蜡烛在晚宴开始后反复熄灭。请值夜教授留意礼堂西侧旧宴会名单与 Allen 馆旧档案。',
        '【特别提醒】请勿在用餐时朝高空施放照明咒干扰猫头鹰送信航线。'
      ]
    },
    owlLetter: {
      title: '猫头鹰送来的火漆信件',
      body: [
        '「致今晚仍在大礼堂漫步的新生：',
        '如果你抬头数过漂浮蜡烛，一定会发现有一根冷蓝色的烛火总在数秒后熄灭、飘起一缕青烟。它正下方那格空座，七年前属于一位在冬夜失踪的天文学徒——罗兰·赫尔。',
        '若你想知道他为何没能参加那场毕业晚宴，去和桌旁的艾琳聊聊吧。」'
      ]
    },
    stages: [
      '进入大礼堂，在翡银学院长桌中段上方观察那根反复熄灭的第十三根蜡烛。',
      '与桌旁的艾琳交谈，听她讲述这根蜡烛与失踪学生的关联。',
      '调查第十三根蜡烛正下方空座上的旧刻痕。',
      '走上礼堂北端教师席，在长桌西侧寻找一张泛黄的旧宴会名单。',
      '对旧宴会名单施展显形魔法，读出被墨水掩盖的隐藏文字。',
      '前往 Allen 图书馆北厅旧档案柜，核查罗兰·赫尔的失踪记录。',
      '返回大礼堂与艾琳会合，揭开第十三根蜡烛的秘密。',
      '决定：公开这份尘封的真相，还是替他保留秘密。',
      '已完成《第十三根熄灭的蜡烛》：已习得「浮烛流光咒」，礼堂穹顶已永久映照纪念星辉。'
    ],
    carvedSeatText: '桌面边缘留着一道极浅的羽毛笔刻痕：「R.H. — 若我没能回来，请替我留一盏不灭的星火。—— 1998.11.13」',
    rosterSurfaceText: '一张发黄的 1998 年秋季宴会座位表，翡银学院长桌第 13 号座位原本的名字被人用黑墨划去。纸页在烛光下隐约泛出淡淡的显形魔纹。',
    rosterHiddenText: '【显形魔法显现】墨迹下方浮现出银色细字：「罗兰·赫尔并未逃课——他在闭馆后独自登上北塔校准穹顶星咒，归档卷宗封存于 Allen 图书馆旧目录柜旁。」',
    allenArchiveText: '【Allen 图书馆旧档案 · 编号 GH-13】记录显示：1998 年 11 月 13 日夜，罗兰·赫尔为了修补大礼堂暴风雪夜失控的魔法穹顶，耗尽魔力陷入沉睡，后被秘密送往远方疗养院静养，并特意嘱托校方不要惊动同学。那根与他魔力相连的第十三根蜡烛，从此每夜准时熄灭，提醒着一段无人知晓的守护。',
    choiceReveal: '你选择将档案与真相公之于众。次日清晨，罗兰·赫尔的名字被重新刻回学院荣誉名册。大礼堂上空的第十三根蜡烛化作永不熄灭的银蓝星火，穹顶星云随之流转出淡蓝极光。',
    choiceKeep: '你选择尊重罗兰当年的心愿，替他保守这份安静的秘密。只有你与艾琳知道那场暴雪夜发生的事。第十三根蜡烛重新燃起温暖的琥珀金焰，仿佛在无声地向你们致意。'
  };

  window.HogwartsApp.DATA = {
    ZONES,
    HOUSES,
    LOCATIONS,
    MAP_GRAPH,
    SORTING_QUESTIONS,
    TIEBREAKER_QUESTION,
    POTION_DATA,
    MIST_QUEST_DATA,
    CHAPTER1_DATA,
    QUEST_13_DATA,
    GREENHOUSE_PAGES,
    LIBRARY_LOG,
    FOREST_STORY
  };
})();
