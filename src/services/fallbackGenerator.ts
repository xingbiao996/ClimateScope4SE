/**
 * 本地模板生成器（LLM 不可用时的降级策略）
 * 基于 Koppen 分类结果和统计数据，生成结构化报告 JSON
 */
import type { ClimateResult, DatasetStats, MonthlyData } from '../types'
import type { LLMReportOutput } from './reportSchema'

interface ClimateProfile {
  summary: string
  circulation: string
  location: string
  topography: string
  agriculture: string
  building: string
  daily: string
  keyTerms: string[]
  naturalZone: string
  vegetationType: string
  typicalSpecies: string[]
  soilType: string
  ecosystemNote: string
}

const CLIMATE_PROFILES: Record<string, ClimateProfile> = {
  'tropical-rainforest': {
    summary: '全年高温多雨，无明显季节变化',
    circulation: '受赤道低气压带全年控制，盛行上升气流',
    location: '分布于赤道两侧南北纬10°之间',
    topography: '多分布于刚果盆地、马来群岛等低纬盆地',
    agriculture: '盛产橡胶、油棕、可可等热带经济作物',
    building: '高脚屋防潮防虫，开敞通风',
    daily: '终年湿热，需注意防暑降温、蚊虫防护',
    keyTerms: ['高温多雨', '无旱季', '赤道低气压带'],
    naturalZone: '热带雨林带',
    vegetationType: '热带雨林',
    typicalSpecies: ['龙脑香科', '棕榈科', '榕树'],
    soilType: '砖红壤（酸性、贫瘠）',
    ecosystemNote: '群落结构复杂，分层明显（乔木-灌木-草本），常见板根、茎花现象',
  },
  'tropical-monsoon': {
    summary: '全年高温，有明显的旱季和雨季',
    circulation: '受季风环流控制，夏季风来自海洋，冬季风来自大陆',
    location: '分布于南亚、东南亚、中南半岛等季风区',
    topography: '迎风坡降水丰沛，背风坡相对干燥',
    agriculture: '水稻种植区，依赖雨季灌溉',
    building: '注重排水防涝，传统建筑有深檐',
    daily: '雨季防涝防潮，旱季注意蓄水',
    keyTerms: ['旱雨季分明', '热带季风', '南亚'],
    naturalZone: '热带季雨林带',
    vegetationType: '热带季雨林',
    typicalSpecies: ['柚木', '紫檀', '榕树'],
    soilType: '砖红壤性红壤',
    ecosystemNote: '干季部分落叶，群落结构较雨林简单',
  },
  'tropical-savanna': {
    summary: '全年高温，干湿季交替明显',
    circulation: '赤道低气压带与信风带交替控制',
    location: '分布于热带雨林两侧，纬度10°-20°',
    topography: '高原地形有利于草原景观形成',
    agriculture: '旱作农业与畜牧业混合',
    building: '就地取材，土坯或草顶建筑',
    daily: '干季注意水源储备，湿季防蚊虫',
    keyTerms: ['干湿季', '稀树草原', '萨瓦纳'],
    naturalZone: '热带草原带',
    vegetationType: '热带稀树草原（萨瓦纳）',
    typicalSpecies: ['猴面包树', '金合欢', '禾本科草类'],
    soilType: '热带草原土',
    ecosystemNote: '以禾本科草本为主，散生乔木，动物种类丰富',
  },
  'tropical-desert': {
    summary: '终年炎热干燥，降水极少',
    circulation: '副热带高气压带或信风带控制，盛行下沉气流',
    location: '分布于南北回归线附近大陆西岸和内陆',
    topography: '盆地或沿海沙漠地形',
    agriculture: '仅绿洲区可发展灌溉农业',
    building: '厚墙小窗隔热，传统土坯建筑',
    daily: '白天防暑防晒，夜间注意保暖，水源是核心',
    keyTerms: ['炎热干燥', '副热带高压', '荒漠'],
    naturalZone: '热带荒漠带',
    vegetationType: '荒漠植被（旱生灌木）',
    typicalSpecies: ['仙人掌', '骆驼刺', '梭梭'],
    soilType: '荒漠土（有机质极少）',
    ecosystemNote: '植被极稀疏，植物根系发达、叶片退化以适应干旱',
  },
  'subtropical-monsoon': {
    summary: '夏季高温多雨，冬季温和少雨',
    circulation: '受海陆热力性质差异影响，东亚季风环流控制',
    location: '分布于大陆东岸南北纬25°-35°',
    topography: '东部沿海至内陆过渡地带',
    agriculture: '水稻主产区，一年两熟至三熟',
    building: '注重通风防潮，坡屋顶排水',
    daily: '夏季防暑防台风，冬季保暖保湿',
    keyTerms: ['雨热同期', '东亚季风', '四季分明'],
    naturalZone: '亚热带常绿阔叶林带',
    vegetationType: '亚热带常绿阔叶林',
    typicalSpecies: ['樟树', '楠木', '毛竹'],
    soilType: '红壤 / 黄壤',
    ecosystemNote: '以壳斗科、樟科为主，四季常绿，群落结构较雨林简单',
  },
  'mediterranean-csa': {
    summary: '夏季炎热干燥，冬季温和多雨',
    circulation: '夏季受副高控制，冬季受西风带控制',
    location: '分布于大陆西岸南北纬30°-40°',
    topography: '典型分布于地中海沿岸，沿海至丘陵地带',
    agriculture: '盛产柑橘、葡萄、橄榄等亚热带水果',
    building: '白墙反光隔热，庭院纳凉',
    daily: '夏季防暑，冬季防潮',
    keyTerms: ['冬雨夏干', '副高+西风', '地中海'],
    naturalZone: '亚热带常绿硬叶林带',
    vegetationType: '亚热带常绿硬叶林',
    typicalSpecies: ['油橄榄', '栓皮栎', '冬青'],
    soilType: '褐土',
    ecosystemNote: '叶片革质具蜡质层，适应夏季干热环境',
  },
  'mediterranean-csb': {
    summary: '夏季凉爽干燥，冬季温和多雨',
    circulation: '受冷流影响，夏季副高偏弱',
    location: '分布于中纬度大陆西岸冷流经过处',
    topography: '沿海受海洋调节，温差较小',
    agriculture: '适合优质葡萄、柑橘种植',
    building: '注重保温，色调明快',
    daily: '全年温和，适宜居住',
    keyTerms: ['冬雨夏干（暖夏型）', '冷流影响', '温和'],
    naturalZone: '亚热带常绿硬叶林带',
    vegetationType: '亚热带常绿硬叶林（暖夏型）',
    typicalSpecies: ['油橄榄', '栓皮栎', '海岸松'],
    soilType: '褐土',
    ecosystemNote: '植被特征与热夏型相近，群落更茂密',
  },
  'temperate-marine': {
    summary: '全年温和多雨，季节温差小',
    circulation: '终年受西风带控制，来自海洋的湿润气流',
    location: '分布于中纬度大陆西岸',
    topography: '沿海平原至丘陵地带',
    agriculture: '多汁牧草丰富，乳畜业发达',
    building: '注重保温防潮，玻璃窗大',
    daily: '多阴雨天气，冬季需防风湿',
    keyTerms: ['全年温和多雨', '西风带', '温差小'],
    naturalZone: '温带落叶阔叶林带',
    vegetationType: '温带落叶阔叶林',
    typicalSpecies: ['山毛榉', '栎树', '白蜡'],
    soilType: '棕壤',
    ecosystemNote: '全年温和湿润，季相变化明显',
  },
  'temperate-continental-monsoon': {
    summary: '夏季高温多雨，冬季寒冷干燥',
    circulation: '受海陆热力性质差异影响，东亚季风环流',
    location: '分布于大陆东岸温带地区',
    topography: '平原及丘陵地带，东南沿海到内陆',
    agriculture: '玉米、小麦、大豆主产区',
    building: '坐北朝南，墙体较厚保暖',
    daily: '冬冷夏热，四季换衣',
    keyTerms: ['冬冷夏热', '雨热同期', '季风'],
    naturalZone: '温带落叶阔叶林带',
    vegetationType: '温带落叶阔叶林与针阔混交林',
    typicalSpecies: ['栎', '桦', '杨树'],
    soilType: '棕壤 / 褐土',
    ecosystemNote: '季相分明，以栎、桦、杨为主',
  },
  'temperate-continental': {
    summary: '冬冷夏热，降水较少，年温差大',
    circulation: '深居内陆，远离海洋，大陆性气候显著',
    location: '分布于中纬度大陆内部',
    topography: '内陆盆地、高原',
    agriculture: '旱作农业，小麦主产区',
    building: '墙体厚实保暖，双层窗设计',
    daily: '冬季严寒注意供暖，夏季干燥注意补水',
    keyTerms: ['深居内陆', '温差大', '大陆性'],
    naturalZone: '温带草原带 / 温带落叶阔叶林带',
    vegetationType: '温带草原与落叶阔叶林过渡',
    typicalSpecies: ['针茅', '羊草', '杨树'],
    soilType: '黑钙土 / 栗钙土',
    ecosystemNote: '降水较少处为温带草原，无乔木分布',
  },
  steppe: {
    summary: '冬冷夏热，降水稀少，温差悬殊',
    circulation: '深居内陆，远离海洋水汽来源',
    location: '分布于温带大陆内部',
    topography: '高原和平原地形',
    agriculture: '畜牧业为主，可能发展旱作农业',
    building: '传统游牧毡房，就地取材',
    daily: '畜牧生活，逐水草而居',
    keyTerms: ['温差大', '内陆干旱', '草原'],
    naturalZone: '温带草原带',
    vegetationType: '温带草原',
    typicalSpecies: ['针茅', '羊草', '蒿属'],
    soilType: '黑钙土 / 栗钙土',
    ecosystemNote: '以禾本科植物为主，无乔木分布',
  },
  'temperate-desert': {
    summary: '冬冷夏热，终年干旱少雨',
    circulation: '深居内陆或背风坡，水汽难以到达',
    location: '多分布于温带大陆内部',
    topography: '盆地地形，四周高山环绕',
    agriculture: '仅河谷绿洲可农耕',
    building: '厚土墙，小窗，半地下室保温',
    daily: '白天防暑防晒，夜间保暖',
    keyTerms: ['终年干旱', '内陆盆地', '温差大'],
    naturalZone: '温带荒漠带',
    vegetationType: '温带荒漠植被',
    typicalSpecies: ['梭梭', '沙拐枣', '红柳'],
    soilType: '荒漠土',
    ecosystemNote: '植被极稀疏，以耐旱灌木、半灌木为主',
  },
  subarctic: {
    summary: '冬季漫长严寒，夏季短暂凉爽',
    circulation: '受极地大陆气团控制，纬度高',
    location: '分布于北半球高纬度大陆',
    topography: '平原和高原地形为主',
    agriculture: '夏季仅能种植耐寒作物',
    building: '厚墙小窗保温，底层架空防冻',
    daily: '冬季极寒需供暖，夏季蚊虫多',
    keyTerms: ['冬季极寒', '高纬度', '泰加林'],
    naturalZone: '亚寒带针叶林带',
    vegetationType: '亚寒带针叶林（泰加林）',
    typicalSpecies: ['云杉', '冷杉', '落叶松'],
    soilType: '灰化土',
    ecosystemNote: '群落结构单一，以云杉、冷杉、落叶松为主',
  },
  tundra: {
    summary: '全年寒冷，无真正夏季，多冻土',
    circulation: '受极地高气压带控制',
    location: '分布于北极圈附近',
    topography: '沿海至内陆冻土地带',
    agriculture: '无法耕种，传统以渔猎为主',
    building: '底层架空防冻土融化',
    daily: '全年保暖是核心需求',
    keyTerms: ['全年寒冷', '冻土', '极地'],
    naturalZone: '寒带苔原带',
    vegetationType: '苔原植被',
    typicalSpecies: ['苔藓', '地衣', '矮柳'],
    soilType: '冰沼土',
    ecosystemNote: '以苔藓、地衣为主，偶见矮小灌木，无乔木生长',
  },
  'ice-cap': {
    summary: '终年严寒，冰雪覆盖，无植被',
    circulation: '受极地高压控制，极端低温',
    location: '分布于南极大陆和格陵兰内陆',
    topography: '冰盖和冰川覆盖',
    agriculture: '无法发展农业',
    building: '仅有科考站，需特殊保温设计',
    daily: '极端环境，仅科考活动',
    keyTerms: ['冰雪覆盖', '极端低温', '无植被'],
    naturalZone: '寒带冰原带',
    vegetationType: '无植被覆盖',
    typicalSpecies: ['无高等植物'],
    soilType: '冰雪覆盖，无土壤发育',
    ecosystemNote: '极少数区域有藻类和地衣，其余无生命迹象',
  },
  highland: {
    summary: '垂直差异大，随海拔升高气温降低',
    circulation: '受海拔影响，气压随高度递减',
    location: '分布于青藏高原等高大山脉区域',
    topography: '高海拔是核心特征',
    agriculture: '河谷可农耕，高海拔为牧场',
    building: '厚墙保暖，石块或土坯建筑',
    daily: '高原反应需注意，昼夜温差大',
    keyTerms: ['垂直地带性', '高海拔', '昼夜温差大'],
    naturalZone: '高山垂直带谱',
    vegetationType: '呈垂直地带性分布',
    typicalSpecies: ['雪莲', '高山杜鹃', '冷杉'],
    soilType: '随海拔变化（草毡土、寒漠土等）',
    ecosystemNote: '从山麓到山顶植被依次更替，基带取决于纬度与海拔',
  },
}

/** 默认气候概况 */
const DEFAULT_PROFILE: ClimateProfile = {
  summary: '气候特征鲜明，具有独特的地理意义',
  circulation: '受多种大气环流系统综合影响',
  location: '地理位置决定了气候的基本格局',
  topography: '地形对局部气候有显著调节作用',
  agriculture: '当地形成了适应该气候的农业类型',
  building: '建筑风格反映了对气候的适应',
  daily: '居民生活形成了独特的气候适应性习惯',
  keyTerms: ['气候典型', '地理差异', '区域特征'],
  naturalZone: '待确定',
  vegetationType: '待补充',
  typicalSpecies: ['待补充'],
  soilType: '待补充',
  ecosystemNote: '生态系统特征待进一步调查',
}

function getProfile(type: string): ClimateProfile {
  return CLIMATE_PROFILES[type] || DEFAULT_PROFILE
}

function getSeasonalFeatures(months: { temp: number; precip: number }[]): {
  season: string
  temp: string
  precip: string
}[] {
  // 按气象四季划分：春(3-5月) 夏(6-8月) 秋(9-11月) 冬(12-2月)
  const seasons = [
    { name: '春', indices: [2, 3, 4] },
    { name: '夏', indices: [5, 6, 7] },
    { name: '秋', indices: [8, 9, 10] },
    { name: '冬', indices: [11, 0, 1] },
  ]

  // 南北半球判断
  const hottestMonthIdx = months.findIndex(
    (m) => months.every((other) => other.temp <= m.temp)
  )
  const isNorthern = hottestMonthIdx >= 4 && hottestMonthIdx <= 8

  if (!isNorthern) {
    // 南半球：季节颠倒
    seasons.forEach((s) => {
      s.indices = s.indices.map((i) => (i + 6) % 12)
    })
  }

  return seasons.map((s) => {
    const temps = s.indices.map((i) => months[i].temp)
    const precips = s.indices.map((i) => months[i].precip)
    const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length
    const totalPrecip = precips.reduce((a, b) => a + b, 0)

    return {
      season: s.name,
      temp: `${avgTemp.toFixed(1)}°C`,
      precip: `${totalPrecip.toFixed(0)}mm`,
    }
  })
}

/** 生成模板报告 JSON（LLM 降级策略） */
export function generateFallbackReport(
  _datasetName: string,
  months: MonthlyData[],
  _stats: DatasetStats,
  cr: ClimateResult,
): LLMReportOutput {
  const profile = getProfile(cr.type)
  const validMonths = months as { temp: number; precip: number }[]

  return {
    climateInterpretation: {
      summary: profile.summary,
      causes: {
        circulation: profile.circulation,
        location: profile.location,
        topography: profile.topography,
      },
      seasonalFeatures: getSeasonalFeatures(validMonths),
      climateImpact: [
        { domain: '农业', impact: profile.agriculture, icon: 'agriculture' },
        { domain: '建筑', impact: profile.building, icon: 'building' },
        { domain: '生活', impact: profile.daily, icon: 'daily-life' },
      ],
      keyTerms: profile.keyTerms,
    },
    vegetation: {
      naturalZone: profile.naturalZone,
      vegetationType: profile.vegetationType,
      typicalSpecies: profile.typicalSpecies,
      soilType: profile.soilType,
      ecosystemNote: profile.ecosystemNote,
    },
    similarRegions: getSimilarRegions(cr.type),
  }
}

const SIMILAR_REGIONS_MAP: Record<string, {
  city: string
  country: string
  annualMeanTemp: number
  annualPrecip: number
  similarityReason: string
  differenceNote: string
}[]> = {
  'tropical-rainforest': [
    { city: '雅加达', country: '印度尼西亚', annualMeanTemp: 27.6, annualPrecip: 1933, similarityReason: '全年高温多雨，受赤道低压控制', differenceNote: '本站年均温略低，降水偏多' },
    { city: '新加坡', country: '新加坡', annualMeanTemp: 27.9, annualPrecip: 2343, similarityReason: '同属热带雨林气候，无真正旱季', differenceNote: '地理位置不同导致降水差异' },
    { city: '基多', country: '厄瓜多尔', annualMeanTemp: 15.1, annualPrecip: 1198, similarityReason: '虽纬度相同但海拔高，气温明显偏低', differenceNote: '海拔导致年均温显著差异' },
  ],
  'tropical-monsoon': [
    { city: '孟买', country: '印度', annualMeanTemp: 27.0, annualPrecip: 2421, similarityReason: '典型热带季风气候，旱雨季分明', differenceNote: '本站降水量可能有所差异' },
    { city: '曼谷', country: '泰国', annualMeanTemp: 28.4, annualPrecip: 1497, similarityReason: '雨季受西南季风控制，干季干燥', differenceNote: '地理位置差异导致降水特征不同' },
    { city: '胡志明市', country: '越南', annualMeanTemp: 27.8, annualPrecip: 1963, similarityReason: '同属中南半岛热带季风区', differenceNote: '纬度差异导致温度差异' },
  ],
  'tropical-savanna': [
    { city: '内罗毕', country: '肯尼亚', annualMeanTemp: 17.8, annualPrecip: 869, similarityReason: '干湿季分明，典型热带草原气候', differenceNote: '海拔较高导致年均温偏低' },
    { city: '巴西利亚', country: '巴西', annualMeanTemp: 20.7, annualPrecip: 1552, similarityReason: '干湿季分明，高原热带草原', differenceNote: '海拔和纬度导致温度和降水差异' },
    { city: '达累斯萨拉姆', country: '坦桑尼亚', annualMeanTemp: 25.9, annualPrecip: 1173, similarityReason: '沿海热带草原，干湿交替明显', differenceNote: '海洋调节导致温差较小' },
  ],
  'tropical-desert': [
    { city: '开罗', country: '埃及', annualMeanTemp: 21.7, annualPrecip: 25, similarityReason: '典型热带沙漠气候，终年干燥', differenceNote: '本网降水有微弱差异' },
    { city: '利雅得', country: '沙特阿拉伯', annualMeanTemp: 26.3, annualPrecip: 111, similarityReason: '同属阿拉伯半岛热带沙漠区', differenceNote: '位置和海拔差异影响温度' },
    { city: '利马', country: '秘鲁', annualMeanTemp: 19.2, annualPrecip: 15, similarityReason: '沿海热带沙漠，寒流影响', differenceNote: '秘鲁寒流导致温度偏低' },
  ],
  'subtropical-monsoon': [
    { city: '上海', country: '中国', annualMeanTemp: 16.1, annualPrecip: 1164, similarityReason: '典型亚热带季风气候，四季分明', differenceNote: '本站温度或降水可能存在差异' },
    { city: '南京', country: '中国', annualMeanTemp: 15.7, annualPrecip: 1106, similarityReason: '同属中国东部亚热带季风区', differenceNote: '纬度差异导致温度不同' },
    { city: '东京', country: '日本', annualMeanTemp: 15.9, annualPrecip: 1528, similarityReason: '同属东亚季风区，海洋性稍强', differenceNote: '海岛位置导致降水偏多' },
  ],
  'mediterranean-csa': [
    { city: '雅典', country: '希腊', annualMeanTemp: 18.0, annualPrecip: 397, similarityReason: '典型地中海气候，冬雨夏干', differenceNote: '本站降水总量可能不同' },
    { city: '马德里', country: '西班牙', annualMeanTemp: 14.6, annualPrecip: 436, similarityReason: '夏季炎热干燥，冬季温和多雨', differenceNote: '内陆位置导致温差较大' },
    { city: '开普敦', country: '南非', annualMeanTemp: 16.9, annualPrecip: 515, similarityReason: '南半球地中海气候，干湿季相反', differenceNote: '南北半球季节相反' },
  ],
  'mediterranean-csb': [
    { city: '旧金山', country: '美国', annualMeanTemp: 14.6, annualPrecip: 600, similarityReason: '典型暖夏型地中海气候', differenceNote: '本站数据可能有细微差异' },
    { city: '圣地亚哥', country: '智利', annualMeanTemp: 14.9, annualPrecip: 348, similarityReason: '同属南半球暖夏地中海气候', differenceNote: '寒流影响导致降水偏少' },
    { city: '波尔图', country: '葡萄牙', annualMeanTemp: 15.5, annualPrecip: 1253, similarityReason: '西风带影响更强', differenceNote: '相对湿润，降水偏多' },
  ],
  'temperate-marine': [
    { city: '伦敦', country: '英国', annualMeanTemp: 11.0, annualPrecip: 594, similarityReason: '典型温带海洋性气候，全年降水均匀', differenceNote: '本站气温或降水可能不同' },
    { city: '惠灵顿', country: '新西兰', annualMeanTemp: 12.8, annualPrecip: 1249, similarityReason: '同属南半球温带海洋气候', differenceNote: '地理位置差异导致数据不同' },
    { city: '温哥华', country: '加拿大', annualMeanTemp: 10.4, annualPrecip: 1199, similarityReason: '北美西海岸温带海洋气候', differenceNote: '高纬度导致温度偏低' },
  ],
  'temperate-continental-monsoon': [
    { city: '北京', country: '中国', annualMeanTemp: 12.6, annualPrecip: 644, similarityReason: '典型温带季风气候，雨热同期', differenceNote: '本站数据可能不同' },
    { city: '天津', country: '中国', annualMeanTemp: 12.6, annualPrecip: 544, similarityReason: '同属华北温带季风区', differenceNote: '更近海导致微小差异' },
    { city: '沈阳', country: '中国', annualMeanTemp: 8.1, annualPrecip: 721, similarityReason: '东北温带季风，冬季更寒冷', differenceNote: '纬度更高导致冬季更冷' },
  ],
  'temperate-continental': [
    { city: '乌兰巴托', country: '蒙古', annualMeanTemp: -0.6, annualPrecip: 281, similarityReason: '典型温带大陆性气候，年温差极大', differenceNote: '本站可能温和些' },
    { city: '努尔苏丹', country: '哈萨克斯坦', annualMeanTemp: 2.9, annualPrecip: 324, similarityReason: '中亚温带大陆气候，降水稀少', differenceNote: '纬度差异影响温度' },
    { city: '阿拉木图', country: '哈萨克斯坦', annualMeanTemp: 10.2, annualPrecip: 669, similarityReason: '山麓温带大陆气候，降水稍丰', differenceNote: '地形导致降水差异' },
  ],
  steppe: [
    { city: '乌兰巴托', country: '蒙古', annualMeanTemp: -0.6, annualPrecip: 281, similarityReason: '典型温带草原气候，温差极大', differenceNote: '本站温度可能偏高' },
    { city: '努尔苏丹', country: '哈萨克斯坦', annualMeanTemp: 2.9, annualPrecip: 324, similarityReason: '中亚草原气候，大陆性显著', differenceNote: '地理位置差异' },
    { city: '呼和浩特', country: '中国', annualMeanTemp: 7.5, annualPrecip: 396, similarityReason: '内蒙古草原气候', differenceNote: '纬度差异影响温度' },
  ],
  'temperate-desert': [
    { city: '吐鲁番', country: '中国', annualMeanTemp: 14.3, annualPrecip: 17, similarityReason: '典型温带荒漠，极端干旱', differenceNote: '本站降水可能偏多' },
    { city: '阿什哈巴德', country: '土库曼斯坦', annualMeanTemp: 17.1, annualPrecip: 223, similarityReason: '中亚荒漠气候', differenceNote: '纬度差异影响温度' },
    { city: '拉斯维加斯', country: '美国', annualMeanTemp: 20.7, annualPrecip: 105, similarityReason: '北美荒漠，副高影响', differenceNote: '纬度较低导致温度偏高' },
  ],
  subarctic: [
    { city: '雅库茨克', country: '俄罗斯', annualMeanTemp: -8.8, annualPrecip: 238, similarityReason: '典型亚寒带针叶林气候', differenceNote: '本站可能温和些' },
    { city: '维尔霍扬斯克', country: '俄罗斯', annualMeanTemp: -14.5, annualPrecip: 185, similarityReason: '极端大陆性亚寒带气候', differenceNote: '本站冬季可能稍暖' },
    { city: '费尔班克斯', country: '美国', annualMeanTemp: -2.6, annualPrecip: 288, similarityReason: '北美亚寒带，稍温和', differenceNote: '海洋调节导致温度偏高' },
  ],
  tundra: [
    { city: '巴罗', country: '美国', annualMeanTemp: -11.8, annualPrecip: 115, similarityReason: '典型苔原气候，全年寒冷', differenceNote: '本站可能稍暖或偏冷' },
    { city: '迪克森', country: '俄罗斯', annualMeanTemp: -11.3, annualPrecip: 283, similarityReason: '西伯利亚苔原海岸', differenceNote: '地理位置差异' },
    { city: '努克', country: '格陵兰', annualMeanTemp: -1.0, annualPrecip: 757, similarityReason: '格陵兰沿海苔原', differenceNote: '海洋调节，更为温和湿润' },
  ],
  'ice-cap': [
    { city: '南极中山站', country: '南极', annualMeanTemp: -10.4, annualPrecip: 45, similarityReason: '典型冰原气候', differenceNote: '本站数据为极限环境' },
    { city: '东方站', country: '南极', annualMeanTemp: -55.2, annualPrecip: 25, similarityReason: '南极内陆极端冰原', differenceNote: '南极内陆气温极低' },
    { city: '格陵兰冰芯站', country: '格陵兰', annualMeanTemp: -30.0, annualPrecip: 30, similarityReason: '冰盖中心环境', differenceNote: '格陵兰比南极内陆稍暖' },
  ],
  highland: [
    { city: '拉萨', country: '中国', annualMeanTemp: 8.5, annualPrecip: 500, similarityReason: '典型高原山地气候', differenceNote: '本站海拔和纬度可能不同' },
    { city: '拉巴斯', country: '玻利维亚', annualMeanTemp: 9.2, annualPrecip: 602, similarityReason: '南半球高原城市，气候相似', differenceNote: '纬度低但海拔高' },
    { city: '基多', country: '厄瓜多尔', annualMeanTemp: 15.1, annualPrecip: 1198, similarityReason: '赤道高原，常年如春', differenceNote: '赤道位置导致温度偏高' },
  ],
}

function getSimilarRegions(type: string) {
  return SIMILAR_REGIONS_MAP[type] || [
    { city: '数据不足', country: '—', annualMeanTemp: 0, annualPrecip: 0, similarityReason: '暂无对比数据', differenceNote: '—' },
  ]
}
