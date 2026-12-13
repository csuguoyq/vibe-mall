import bcrypt from 'bcryptjs';
import { get, run, nowIso } from './index.js';

const EMOJI_FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";

/** 封面渐变配色，按商品顺序循环使用 */
const GRADIENTS = [
  ['#6a8dff', '#9b6bff'],
  ['#ff8a65', '#ff5e7e'],
  ['#2ec4b6', '#4dc9ff'],
  ['#ffb347', '#ff8c5a'],
  ['#8ec5fc', '#e0c3fc'],
  ['#f6d365', '#fda085'],
  ['#84fab0', '#8fd3f4'],
  ['#a18cd1', '#fbc2eb'],
  ['#89f7fe', '#66a6ff'],
  ['#ffc3a0', '#ffafbd'],
  ['#5ee7df', '#b490ca'],
  ['#f093fb', '#f5576c'],
];

/** 商品封面：渐变底 + Emoji，内联成 SVG data URI，项目无需任何外部图片资源 */
function coverOf(emoji, [from, to]) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    `<rect width="600" height="600" fill="url(#g)"/>` +
    `<circle cx="500" cy="110" r="150" fill="#fff" opacity=".14"/>` +
    `<circle cx="70" cy="540" r="120" fill="#fff" opacity=".10"/>` +
    `<text x="300" y="300" font-family="${EMOJI_FONT}" font-size="270" text-anchor="middle" dominant-baseline="central">${emoji}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** 演示商品目录，price 单位为元 */
const CATALOG = [
  {
    name: '手机数码',
    products: [
      {
        name: '星河 X1 Pro 智能手机',
        subtitle: '2K 光感屏 · 一亿像素 · 120W 快充',
        price: 3999, stock: 200, sales: 1286, emoji: '📱',
        description: '- 6.7 英寸 2K OLED 直屏，1-120Hz 自适应刷新率\n- 一亿像素主摄，支持 OIS 光学防抖\n- 5000mAh 电池，120W 有线快充\n- 12GB + 256GB 存储',
      },
      {
        name: '声动 FreeBuds 无线降噪耳机',
        subtitle: '48dB 自适应降噪 · 36 小时续航',
        price: 799, stock: 500, sales: 3421, emoji: '🎧',
        description: '- 48dB 自适应主动降噪\n- 双设备同时连接\n- 单次 8 小时，含充电盒共 36 小时续航\n- IP54 防尘防水',
      },
      {
        name: '光影 M50 微单相机',
        subtitle: 'APS-C 画幅 · 4K 视频 · 侧翻屏',
        price: 5499, stock: 60, sales: 318, emoji: '📷',
        description: '- 2600 万像素 APS-C 传感器\n- 4K 30P 视频录制\n- 3 英寸侧翻触摸屏，Vlog 友好\n- 机身五轴防抖',
      },
      {
        name: '跃动 Watch 5 智能手表',
        subtitle: '双频 GPS · 14 天长续航',
        price: 1299, stock: 150, sales: 976, emoji: '⌚',
        description: '- 1.43 英寸 AMOLED 屏\n- 双频 GPS，跑步轨迹更精准\n- 典型使用 14 天续航\n- 心率 / 血氧 / 睡眠全天监测',
      },
      {
        name: '能量派 20000mAh 充电宝',
        subtitle: '65W 快充 · 自带双线',
        price: 159, stock: 800, sales: 5632, emoji: '🔋',
        description: '- 20000mAh 大容量\n- 65W 双向快充，可给笔记本供电\n- 自带 USB-C / Lightning 双线\n- 符合民航 100Wh 携带标准',
      },
      {
        name: '回声 Mini 智能音箱',
        subtitle: '360° 环绕音效 · 语音控制',
        price: 299, stock: 300, sales: 2104, emoji: '🔊',
        description: '- 360° 环绕音效\n- 远场语音唤醒\n- 支持多房间组合播放',
      },
    ],
  },
  {
    name: '电脑办公',
    products: [
      {
        name: '轻航 Book 14 轻薄本',
        subtitle: '1.29kg · 标压处理器 · 2.8K 屏',
        price: 4999, stock: 80, sales: 542, emoji: '💻',
        description: '- 14 英寸 2.8K 90Hz 屏\n- 标压处理器，双风扇散热\n- 1.29kg 轻量机身\n- 70Wh 大电池',
      },
      {
        name: '棱镜 87 键机械键盘',
        subtitle: '热插拔轴体 · 三模连接 · Gasket 结构',
        price: 349, stock: 400, sales: 1876, emoji: '⌨\uFE0F',
        description: '- 全键热插拔\n- 有线 / 蓝牙 / 2.4G 三模连接\n- Gasket 结构\n- 多层填充',
      },
      {
        name: '疾风 G Pro 无线鼠标',
        subtitle: '26000 DPI · 90 小时续航',
        price: 199, stock: 600, sales: 2753, emoji: '🖱\uFE0F',
        description: '- 26000 DPI 光学传感器\n- 58g 轻量化设计\n- 90 小时续航',
      },
      {
        name: '明界 27 寸 4K 显示器',
        subtitle: 'Type-C 90W 反向供电',
        price: 1899, stock: 120, sales: 689, emoji: '🖥\uFE0F',
        description: '- 27 英寸 4K IPS 面板\n- 95% DCI-P3 色域\n- Type-C 90W 反向供电',
      },
    ],
  },
  {
    name: '家用电器',
    products: [
      {
        name: '暖光护眼台灯',
        subtitle: '国 AA 级照度 · 无蓝光危害',
        price: 199, stock: 350, sales: 4310, emoji: '💡',
        description: '- 国 AA 级照度\n- 显色指数 Ra95\n- 无频闪、无蓝光危害',
      },
      {
        name: '洁净扫地机器人',
        subtitle: '激光导航 · 自动集尘 · 扫拖一体',
        price: 2199, stock: 90, sales: 1207, emoji: '🤖',
        description: '- 激光导航\n- 4000Pa 大吸力\n- 自动集尘\n- 扫拖一体',
      },
      {
        name: '云雾加湿器',
        subtitle: '上加水 · 静音加湿',
        price: 129, stock: 450, sales: 3388, emoji: '💨',
        description: '- 5L 大容量水箱\n- 上加水设计\n- 低于 30dB 静音运行',
      },
      {
        name: '便携投影仪',
        subtitle: '1080P 高清 · 自动对焦',
        price: 2599, stock: 70, sales: 455, emoji: '📽\uFE0F',
        description: '- 1080P 物理分辨率\n- 自动对焦、自动梯形校正\n- 内置电池',
      },
    ],
  },
  {
    name: '美妆个护',
    products: [
      {
        name: '丝绒哑光口红',
        subtitle: '显白不拔干 · 持久锁色',
        price: 219, stock: 1000, sales: 6720, emoji: '💄',
        description: '- 丝绒哑光质地\n- 持久不拔干\n- 8 款色号',
      },
      {
        name: '晨雾淡香水',
        subtitle: '前调柑橘 · 留香 8 小时',
        price: 459, stock: 300, sales: 1980, emoji: '🧴',
        description: '- 前调：西柚、柑橘\n- 中调：茉莉、铃兰\n- 后调：白麝香',
      },
      {
        name: '氨基酸洁面乳',
        subtitle: '温和清洁 · 敏感肌可用',
        price: 89, stock: 2000, sales: 8941, emoji: '🧼',
        description: '- 氨基酸表活\n- 弱酸性配方\n- 敏感肌可用',
      },
    ],
  },
  {
    name: '食品生鲜',
    products: [
      {
        name: '精品咖啡豆 1kg',
        subtitle: '中深烘焙 · 坚果巧克力风味',
        price: 128, stock: 500, sales: 2567, emoji: '☕',
        description: '- 云南高山豆\n- 中深烘焙\n- 坚果与黑巧克力风味',
      },
      {
        name: '每日坚果 30 日装',
        subtitle: '科学配比 · 独立小包',
        price: 69, stock: 1500, sales: 12340, emoji: '🥜',
        description: '- 6 种坚果果干\n- 独立小包装\n- 每日一包',
      },
      {
        name: '明前龙井茶礼盒',
        subtitle: '核心产区 · 头采嫩芽',
        price: 328, stock: 200, sales: 876, emoji: '🍵',
        description: '- 西湖产区\n- 明前头采\n- 礼盒装 250g',
      },
      {
        name: '黑巧克力礼盒',
        subtitle: '70% 可可 · 低糖',
        price: 88, stock: 800, sales: 4523, emoji: '🍫',
        description: '- 70% 特调可可\n- 低糖配方\n- 12 片装',
      },
    ],
  },
  {
    name: '服饰鞋包',
    products: [
      {
        name: '重磅纯棉 T 恤',
        subtitle: '200g 重磅 · 不易变形',
        price: 99, stock: 3000, sales: 15400, emoji: '👕',
        description: '- 200g 重磅精梳棉\n- 不易变形\n- 5 种颜色',
      },
      {
        name: '城市通勤双肩包',
        subtitle: '15.6 寸电脑仓 · 防泼水',
        price: 259, stock: 700, sales: 3210, emoji: '🎒',
        description: '- 独立 15.6 寸电脑仓\n- 防泼水面料\n- 20L 容量',
      },
      {
        name: '轻弹缓震跑步鞋',
        subtitle: '回弹中底 · 透气网面',
        price: 469, stock: 400, sales: 6870, emoji: '👟',
        description: '- 高回弹中底\n- 透气工程网面\n- 橡胶外底防滑耐磨',
      },
      {
        name: '复古偏光墨镜',
        subtitle: '尼龙镜片 · UV400',
        price: 189, stock: 900, sales: 2980, emoji: '🕶\uFE0F',
        description: '- 偏光尼龙镜片\n- UV400 防护\n- 轻量 TR90 镜框',
      },
      {
        name: '街头棒球帽',
        subtitle: '可调节 · 潮流刺绣',
        price: 129, stock: 1100, sales: 4466, emoji: '🧢',
        description: '- 可调节帽围\n- 立体刺绣\n- 硬顶廓形',
      },
    ],
  },
];

const DEMO_USER = { username: 'demo', password: 'demo123456', nickname: '演示用户', phone: '13800000000' };

/** 写入演示数据（商品与演示账号）；已有商品时跳过，返回是否写入了数据 */
export function seedDemoData() {
  const { count } = get('SELECT COUNT(*) AS count FROM products');
  if (count > 0) return false;

  const baseTime = Date.now();
  let index = 0;
  for (const [categoryIndex, category] of CATALOG.entries()) {
    const { lastInsertRowid: categoryId } = run('INSERT INTO categories (name, sort) VALUES (?, ?)', [
      category.name,
      categoryIndex,
    ]);
    for (const product of category.products) {
      // 错开上架时间，让"最新上架"排序有区分度
      const createdAt = new Date(baseTime - index * 36e5).toISOString();
      // 步长 5 与配色数互质，相邻商品的封面颜色不重复
      const gradient = GRADIENTS[(index * 5) % GRADIENTS.length];
      run(
        `INSERT INTO products (categoryId, name, subtitle, description, price, stock, sales, cover, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          categoryId,
          product.name,
          product.subtitle,
          product.description,
          Math.round(product.price * 100),
          product.stock,
          product.sales,
          coverOf(product.emoji, gradient),
          createdAt,
        ],
      );
      index += 1;
    }
  }

  run('INSERT INTO users (username, passwordHash, nickname, phone, createdAt) VALUES (?, ?, ?, ?, ?)', [
    DEMO_USER.username,
    bcrypt.hashSync(DEMO_USER.password, 10),
    DEMO_USER.nickname,
    DEMO_USER.phone,
    nowIso(),
  ]);
  return true;
}
