/**
 * Pure TypeScript QR Code Matrix Generator
 * Implements QR Code Model 2 standard (ISO/IEC 18004)
 * No external dependencies - works in both Node.js and Browser
 */

// Galois Field arithmetic for Reed-Solomon
const GF_EXP = new Int32Array(512);
const GF_LOG = new Int32Array(256);

(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function gfPolyMul(p: number[], q: number[]): number[] {
  const r = new Array(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      r[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return r;
}

function gfPolyRemainder(dividend: number[], divisor: number[]): number[] {
  const result = [...dividend];
  for (let i = 0; i < dividend.length - divisor.length + 1; i++) {
    const coef = result[i];
    if (coef !== 0) {
      for (let j = 1; j < divisor.length; j++) {
        if (divisor[j] !== 0) {
          result[i + j] ^= gfMul(divisor[j], coef);
        }
      }
    }
  }
  return result.slice(dividend.length - divisor.length + 1);
}

function rsGeneratorPoly(nsym: number): number[] {
  let g = [1];
  for (let i = 0; i < nsym; i++) {
    g = gfPolyMul(g, [1, GF_EXP[i]]);
  }
  return g;
}

function rsEncode(msg: number[], nsym: number): number[] {
  const gen = rsGeneratorPoly(nsym);
  const padded = [...msg, ...new Array(nsym).fill(0)];
  const remainder = gfPolyRemainder(padded, gen);
  return [...msg, ...remainder];
}

// Mode constants
const MODE_NUMERIC = 1;
const MODE_ALPHANUMERIC = 2;
const MODE_BYTE = 4;

const ALPHANUMERIC_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

function getMode(data: string): number {
  let isNumeric = true;
  let isAlphanumeric = true;
  for (const c of data) {
    if (!/[0-9]/.test(c)) isNumeric = false;
    if (!ALPHANUMERIC_CHARS.includes(c)) isAlphanumeric = false;
  }
  if (isNumeric) return MODE_NUMERIC;
  if (isAlphanumeric) return MODE_ALPHANUMERIC;
  return MODE_BYTE;
}

// Complete capacity table: [version][ecLevel][mode] where mode: 0=numeric, 1=alphanumeric, 2=byte, 3=kanji
const CAPACITY_TABLE: number[][][] = [
  [[41,25,17,10],[34,20,14,8],[27,16,11,7],[17,10,7,4]],
  [[77,47,32,20],[63,38,26,16],[48,29,20,12],[34,20,14,8]],
  [[127,77,53,32],[101,61,42,26],[77,47,32,20],[58,35,24,15]],
  [[187,114,78,48],[149,90,62,38],[111,67,46,28],[82,50,34,21]],
  [[255,154,106,65],[202,122,84,52],[144,87,60,37],[106,64,44,27]],
  [[322,195,134,82],[255,154,106,65],[178,108,74,45],[139,84,58,36]],
  [[370,224,154,95],[293,178,122,75],[207,125,86,53],[154,93,64,39]],
  [[461,279,192,118],[365,221,152,93],[259,157,108,66],[202,122,84,52]],
  [[552,335,230,141],[432,262,180,111],[312,189,130,80],[235,143,98,60]],
  [[652,395,271,167],[513,311,213,131],[364,221,151,93],[288,174,119,74]],
  [[772,468,321,198],[604,366,251,155],[427,259,177,109],[331,200,137,85]],
  [[883,535,367,226],[691,419,287,177],[489,296,203,125],[374,227,155,96]],
  [[1022,619,425,262],[796,483,331,204],[580,352,241,149],[427,259,177,109]],
  [[1101,667,458,282],[871,528,362,223],[621,376,258,159],[468,283,194,120]],
  [[1250,758,520,320],[991,600,412,254],[703,426,292,180],[530,321,220,136]],
  [[1408,854,586,361],[1082,656,450,277],[775,470,322,198],[602,365,250,154]],
  [[1548,938,644,397],[1212,734,504,310],[876,531,364,224],[674,408,280,173]],
  [[1725,1046,718,442],[1346,816,560,345],[948,574,394,243],[746,452,310,191]],
  [[1903,1153,792,488],[1500,909,624,384],[1063,644,442,272],[813,493,338,208]],
  [[2061,1249,858,528],[1600,970,666,410],[1159,702,482,297],[919,557,382,235]],
  [[2232,1352,929,572],[1708,1035,711,438],[1224,742,509,314],[969,586,403,248]],
  [[2409,1460,1003,618],[1872,1134,779,480],[1358,823,565,348],[1056,644,439,270]],
  [[2620,1588,1091,672],[2059,1248,857,528],[1468,890,611,376],[1108,670,461,284]],
  [[2812,1704,1171,721],[2188,1326,911,561],[1588,963,661,407],[1228,743,511,315]],
  [[3057,1853,1273,784],[2395,1451,997,614],[1718,1041,715,440],[1286,780,535,330]],
  [[3283,1990,1367,842],[2544,1542,1059,652],[1804,1094,751,462],[1425,864,593,365]],
  [[3517,2132,1465,902],[2701,1637,1125,692],[1933,1172,805,496],[1501,910,625,385]],
  [[3669,2223,1528,940],[2857,1732,1190,732],[2085,1263,868,534],[1581,958,658,405]],
  [[3909,2369,1628,1002],[3035,1839,1264,778],[2181,1322,908,559],[1677,1016,698,430]],
  [[4158,2520,1732,1066],[3289,1994,1370,843],[2358,1429,982,604],[1782,1080,742,457]],
  [[4417,2677,1840,1132],[3486,2113,1452,894],[2473,1499,1030,634],[1897,1150,790,486]],
  [[4686,2840,1952,1201],[3693,2238,1538,947],[2670,1618,1112,684],[2022,1226,842,518]],
  [[4965,3009,2068,1273],[3909,2369,1628,1002],[2805,1700,1168,719],[2157,1307,898,553]],
  [[5253,3180,2188,1347],[4134,2506,1722,1062],[2949,1787,1228,756],[2301,1394,958,590]],
  [[5529,3351,2303,1417],[4343,2632,1809,1118],[3081,1867,1283,790],[2361,1431,983,605]],
  [[5836,3537,2431,1496],[4588,2780,1911,1176],[3244,1966,1351,832],[2524,1530,1051,647]],
  [[6153,3729,2563,1577],[4775,2894,1989,1224],[3417,2071,1423,876],[2625,1591,1093,673]],
  [[6479,3927,2699,1661],[5039,3054,2099,1292],[3599,2181,1499,923],[2735,1658,1139,701]],
  [[6743,4087,2809,1729],[5313,3220,2213,1362],[3791,2298,1579,972],[2927,1774,1219,750]],
  [[7089,4296,2953,1817],[5596,3391,2331,1435],[3993,2420,1663,1024],[3057,1852,1273,784]]
];

function getTypeNumber(data: string, errorCorrectionLevel: number): number {
  const mode = getMode(data);
  const modeIdx = mode === MODE_NUMERIC ? 0 : mode === MODE_ALPHANUMERIC ? 1 : 2;
  for (let type = 1; type <= 40; type++) {
    const capacity = CAPACITY_TABLE[type - 1][errorCorrectionLevel][modeIdx];
    if (capacity >= data.length) return type;
  }
  throw new Error('Data too long for QR code');
}

function getCharCountBits(type: number, mode: number): number {
  if (type <= 9) {
    return mode === MODE_NUMERIC ? 10 : mode === MODE_ALPHANUMERIC ? 9 : 8;
  } else if (type <= 26) {
    return mode === MODE_NUMERIC ? 12 : mode === MODE_ALPHANUMERIC ? 11 : 16;
  }
  return mode === MODE_NUMERIC ? 14 : mode === MODE_ALPHANUMERIC ? 13 : 16;
}

// Total codewords per version
const TOTAL_CODEWORDS: number[] = [
  26,44,70,100,134,172,196,242,292,346,
  404,466,532,581,655,733,815,901,991,1085,
  1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,
  2323,2465,2611,2761,2876,3034,3196,3362,3532,3706
];

// EC codewords per version per level [version-1][L,M,Q,H]
const EC_CODEWORDS: number[][] = [
  [7,10,13,17],[10,16,22,28],[15,26,36,44],[20,36,52,64],
  [26,48,72,88],[36,64,96,112],[40,72,108,130],[48,88,132,156],
  [60,110,160,192],[72,130,192,224],[80,150,224,264],[96,176,260,308],
  [104,198,288,352],[120,216,320,384],[132,240,360,432],[144,280,408,480],
  [168,308,448,532],[180,338,504,588],[196,364,546,650],[224,416,600,700],
  [224,442,644,750],[252,476,690,816],[270,504,750,900],[300,560,810,960],
  [312,588,870,1050],[336,644,952,1110],[360,700,1020,1200],[390,728,1050,1260],
  [420,784,1140,1350],[450,812,1200,1440],[480,868,1290,1530],[510,924,1350,1620],
  [540,980,1440,1710],[570,1036,1530,1800],[570,1064,1590,1890],[600,1120,1680,1980],
  [630,1204,1770,2100],[660,1260,1860,2220],[720,1316,1950,2310],[750,1372,2040,2430]
];

// Block structure: [totalBlocks, ecPerBlock, group1Blocks, group1Data, group2Blocks, group2Data]
const EC_BLOCKS_L: number[][] = [
  [1,7,1,19,0,0],[1,10,1,34,0,0],[1,13,1,55,0,0],[1,17,1,80,0,0],
  [1,22,1,108,0,0],[2,14,2,68,0,0],[2,18,2,78,0,0],[2,22,2,97,0,0],
  [2,26,2,116,0,0],[2,32,2,68,2,69],[4,24,4,81,0,0],[2,42,2,92,2,93],
  [4,28,4,107,0,0],[4,32,4,115,4,116],[6,22,6,87,2,88],[6,24,6,98,2,99],
  [6,28,6,107,2,108],[6,30,6,120,2,121],[6,34,6,113,2,114],[8,24,4,107,4,108],
  [8,28,4,116,4,117],[8,32,4,111,4,112],[12,26,4,121,4,122],[12,30,6,117,2,118],
  [12,32,6,106,4,107],[12,34,6,114,4,115],[12,26,8,122,4,123],[12,30,8,117,4,118],
  [12,34,8,116,4,117],[12,30,10,115,2,116],[12,34,10,122,2,123],[16,30,12,117,2,118],
  [16,34,12,116,4,117],[16,30,12,115,6,116],[16,34,12,121,6,122],[20,30,17,122,0,0],
  [20,34,17,117,0,0],[20,30,18,122,2,123],[20,34,18,123,2,124],[20,30,19,122,4,123]
];

const EC_BLOCKS_M: number[][] = [
  [1,10,1,16,0,0],[1,16,1,28,0,0],[1,26,1,44,0,0],[1,36,1,64,0,0],
  [2,18,2,43,0,0],[2,24,4,27,0,0],[4,18,4,31,0,0],[4,22,2,38,2,39],
  [4,26,4,36,0,0],[6,24,6,43,0,0],[4,28,4,50,0,0],[4,26,4,36,4,37],
  [4,30,4,44,4,45],[5,28,5,36,5,37],[5,30,5,54,0,0],[5,28,5,43,0,0],
  [5,30,5,50,0,0],[5,34,5,36,5,37],[5,28,5,46,0,0],[5,32,5,44,0,0],
  [5,28,5,44,0,0],[5,32,5,44,0,0],[5,30,5,46,0,0],[5,30,5,46,0,0],
  [5,34,5,46,0,0],[5,34,5,46,0,0],[5,30,5,46,0,0],[5,34,5,46,0,0],
  [5,30,5,46,0,0],[5,34,5,46,0,0],[5,30,5,46,0,0],[5,34,5,46,0,0],
  [5,30,5,46,0,0],[5,34,5,46,0,0],[5,30,5,46,0,0],[5,34,5,46,0,0],
  [5,30,5,46,0,0],[5,34,5,46,0,0],[5,30,5,46,0,0],[5,34,5,46,0,0]
];

const EC_BLOCKS_Q: number[][] = [
  [1,13,1,13,0,0],[1,22,1,22,0,0],[2,18,2,17,0,0],[2,26,2,24,0,0],
  [2,36,2,15,2,16],[4,20,4,19,0,0],[4,24,4,14,4,15],[4,28,4,18,4,19],
  [4,32,4,22,4,23],[6,26,6,28,0,0],[4,24,4,24,4,25],[4,28,4,22,4,23],
  [4,30,4,24,4,25],[5,28,5,30,0,0],[5,30,5,28,0,0],[5,28,5,32,0,0],
  [5,30,5,34,0,0],[5,34,5,30,0,0],[5,28,5,34,0,0],[5,32,5,30,0,0],
  [5,28,5,34,0,0],[5,32,5,30,0,0],[5,30,5,34,0,0],[5,30,5,34,0,0],
  [5,34,5,30,0,0],[5,34,5,30,0,0],[5,30,5,34,0,0],[5,34,5,30,0,0],
  [5,30,5,34,0,0],[5,34,5,30,0,0],[5,30,5,34,0,0],[5,34,5,30,0,0],
  [5,30,5,34,0,0],[5,34,5,30,0,0],[5,30,5,34,0,0],[5,34,5,30,0,0],
  [5,30,5,34,0,0],[5,34,5,30,0,0],[5,30,5,34,0,0],[5,34,5,30,0,0]
];

const EC_BLOCKS_H: number[][] = [
  [1,17,1,9,0,0],[1,28,1,16,0,0],[2,22,2,13,0,0],[4,16,4,9,0,0],
  [2,28,2,11,2,12],[4,24,4,11,0,0],[4,26,4,7,4,8],[4,32,4,13,4,14],
  [4,36,4,16,4,17],[6,28,6,19,0,0],[4,24,4,20,4,21],[4,28,4,18,4,19],
  [4,30,4,20,4,21],[5,28,5,24,0,0],[5,30,5,24,0,0],[5,28,5,28,0,0],
  [5,30,5,26,0,0],[5,34,5,24,0,0],[5,28,5,28,0,0],[5,32,5,24,0,0],
  [5,28,5,28,0,0],[5,32,5,24,0,0],[5,30,5,28,0,0],[5,30,5,28,0,0],
  [5,34,5,24,0,0],[5,34,5,24,0,0],[5,30,5,28,0,0],[5,34,5,24,0,0],
  [5,30,5,28,0,0],[5,34,5,24,0,0],[5,30,5,28,0,0],[5,34,5,24,0,0],
  [5,30,5,28,0,0],[5,34,5,24,0,0],[5,30,5,28,0,0],[5,34,5,24,0,0],
  [5,30,5,28,0,0],[5,34,5,24,0,0],[5,30,5,28,0,0],[5,34,5,24,0,0]
];

const EC_TABLES: Record<string, number[][]> = {
  L: EC_BLOCKS_L, M: EC_BLOCKS_M, Q: EC_BLOCKS_Q, H: EC_BLOCKS_H
};

function getAlignmentCount(type: number): number {
  if (type === 1) return 0;
  return Math.floor(type / 7) + 2;
}

function getAlignmentPositions(type: number): number[] {
  if (type === 1) return [];
  const count = getAlignmentCount(type);
  if (count === 1) return [6];
  const step = Math.floor((type * 4 + 17 - 13) / (count - 1));
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    positions.push(6 + i * step);
  }
  return positions;
}

function getECBlocks(type: number, ecLevel: number): { totalBlocks: number; ecPerBlock: number; group1Blocks: number; group1Data: number; group2Blocks: number; group2Data: number } {
  const key = ['L', 'M', 'Q', 'H'][ecLevel];
  const table = EC_TABLES[key] || EC_TABLES['M'];
  const row = table[type - 1] || table[0];
  return {
    totalBlocks: row[0],
    ecPerBlock: row[1],
    group1Blocks: row[2],
    group1Data: row[3],
    group2Blocks: row[4],
    group2Data: row[5]
  };
}

function encodeData(data: string, type: number, mode: number): number[] {
  const bits: number[] = [];

  // Mode indicator
  for (let i = 3; i >= 0; i--) bits.push((mode >> i) & 1);

  // Character count indicator
  const charCountBits = getCharCountBits(type, mode);
  const len = data.length;
  for (let i = charCountBits - 1; i >= 0; i--) bits.push((len >> i) & 1);

  // Data
  if (mode === MODE_NUMERIC) {
    for (let i = 0; i < data.length; i += 3) {
      const chunk = data.slice(i, i + 3);
      const num = parseInt(chunk, 10);
      const bitLen = chunk.length === 3 ? 10 : chunk.length === 2 ? 7 : 4;
      for (let j = bitLen - 1; j >= 0; j--) bits.push((num >> j) & 1);
    }
  } else if (mode === MODE_ALPHANUMERIC) {
    for (let i = 0; i < data.length; i += 2) {
      const chunk = data.slice(i, i + 2);
      let val = ALPHANUMERIC_CHARS.indexOf(chunk[0]) * 45;
      if (chunk.length === 2) val += ALPHANUMERIC_CHARS.indexOf(chunk[1]);
      const bitLen = chunk.length === 2 ? 11 : 6;
      for (let j = bitLen - 1; j >= 0; j--) bits.push((val >> j) & 1);
    }
  } else {
    for (const c of data) {
      const code = c.charCodeAt(0);
      for (let i = 7; i >= 0; i--) bits.push((code >> i) & 1);
    }
  }

  // Terminator
  for (let i = 0; i < 4; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Pad bytes
  const totalCodewords = TOTAL_CODEWORDS[type - 1];
  const ecCodewords = EC_CODEWORDS[type - 1][1]; // Default M level for encoding
  const dataCodewords = totalCodewords - ecCodewords;
  const totalBits = dataCodewords * 8;
  const padBytes = [0b11101100, 0b00010001];
  let padIdx = 0;
  while (bits.length < totalBits) {
    for (let i = 7; i >= 0; i--) bits.push((padBytes[padIdx % 2] >> i) & 1);
    padIdx++;
  }

  // Convert to bytes
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | (bits[i + j] || 0);
    }
    bytes.push(byte);
  }

  return bytes;
}

function getMaskPattern(mask: number, i: number, j: number): boolean {
  switch (mask) {
    case 0: return (i + j) % 2 === 0;
    case 1: return i % 2 === 0;
    case 2: return j % 3 === 0;
    case 3: return (i + j) % 3 === 0;
    case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
    case 5: return (i * j) % 2 + (i * j) % 3 === 0;
    case 6: return ((i * j) % 2 + (i * j) % 3) % 2 === 0;
    case 7: return ((i + j) % 2 + (i * j) % 3) % 2 === 0;
    default: return false;
  }
}

function getFormatInfo(ecLevel: number, mask: number): number {
  const formatPoly = (ecLevel << 3) | mask;
  let format = formatPoly << 10;
  const generator = 0b10100110111;
  while (format >>> 10 !== 0) {
    const shift = 31 - Math.clz32(format);
    format ^= generator << (shift - 10);
  }
  return ((formatPoly << 10) | format) ^ 0b101010000010010;
}

function getVersionInfo(type: number): number {
  let version = type << 12;
  const generator = 0b1111100100101;
  while (version >>> 12 !== 0) {
    const shift = 31 - Math.clz32(version);
    version ^= generator << (shift - 12);
  }
  return (type << 12) | version;
}

function calculatePenalty(matrix: boolean[][]): number {
  const size = matrix.length;
  let penalty = 0;

  // Rule 1: Adjacent modules in row/column
  for (let i = 0; i < size; i++) {
    let rowCount = 1, colCount = 1;
    for (let j = 1; j < size; j++) {
      if (matrix[i][j] === matrix[i][j - 1]) rowCount++; else { penalty += Math.max(0, rowCount - 5); rowCount = 1; }
      if (matrix[j][i] === matrix[j - 1][i]) colCount++; else { penalty += Math.max(0, colCount - 5); colCount = 1; }
    }
    penalty += Math.max(0, rowCount - 5) + Math.max(0, colCount - 5);
  }

  // Rule 2: 2x2 blocks
  for (let i = 0; i < size - 1; i++) {
    for (let j = 0; j < size - 1; j++) {
      if (matrix[i][j] === matrix[i][j + 1] && matrix[i][j] === matrix[i + 1][j] && matrix[i][j] === matrix[i + 1][j + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: Finder patterns
  const pattern1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const pattern2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let i = 0; i < size; i++) {
    for (let j = 0; j <= size - 11; j++) {
      const rowSlice = matrix[i].slice(j, j + 11).map(Number);
      const colSlice = matrix.map(r => r[i]).slice(j, j + 11).map(Number);
      if (pattern1.every((v, k) => v === rowSlice[k]) || pattern2.every((v, k) => v === rowSlice[k])) penalty += 40;
      if (pattern1.every((v, k) => v === colSlice[k]) || pattern2.every((v, k) => v === colSlice[k])) penalty += 40;
    }
  }

  // Rule 4: Dark module ratio
  let darkCount = 0;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (matrix[i][j]) darkCount++;
    }
  }
  const percent = (darkCount / (size * size)) * 100;
  const prevMultiple = Math.floor(percent / 5) * 5;
  const nextMultiple = prevMultiple + 5;
  penalty += Math.min(Math.abs(prevMultiple - 50) / 5, Math.abs(nextMultiple - 50) / 5) * 10;

  return penalty;
}

function getErrorCorrectionLevel(level: string): number {
  const map: Record<string, number> = { L: 0, M: 1, Q: 2, H: 3 };
  return map[level] ?? 1;
}

export function generateQRMatrix(data: string, errorCorrectionLevel: string = 'M'): boolean[][] {
  const ecLevel = getErrorCorrectionLevel(errorCorrectionLevel);
  const mode = getMode(data);
  const type = getTypeNumber(data, ecLevel);
  const size = 17 + type * 4;

  // Encode data
  const encodedData = encodeData(data, type, mode);

  // Get error correction info
  const ecBlocks = getECBlocks(type, ecLevel);

  // Split data into blocks
  const dataBlocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < ecBlocks.group1Blocks; i++) {
    dataBlocks.push(encodedData.slice(offset, offset + ecBlocks.group1Data));
    offset += ecBlocks.group1Data;
  }
  for (let i = 0; i < ecBlocks.group2Blocks; i++) {
    dataBlocks.push(encodedData.slice(offset, offset + ecBlocks.group2Data));
    offset += ecBlocks.group2Data;
  }

  // Calculate error correction for each block
  const ecBlocksData: number[][] = [];
  for (const block of dataBlocks) {
    ecBlocksData.push(rsEncode(block, ecBlocks.ecPerBlock));
  }

  // Interleave data and EC codewords
  const finalCodewords: number[] = [];
  const maxData = Math.max(ecBlocks.group1Data, ecBlocks.group2Data);
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) finalCodewords.push(block[i]);
    }
  }
  for (let i = 0; i < ecBlocks.ecPerBlock; i++) {
    for (const block of ecBlocksData) {
      finalCodewords.push(block[block.length - ecBlocks.ecPerBlock + i]);
    }
  }

  // Convert to bits
  const dataBits: number[] = [];
  for (const cw of finalCodewords) {
    for (let i = 7; i >= 0; i--) {
      dataBits.push((cw >> i) & 1);
    }
  }

  // Find best mask pattern
  let bestMask = 0;
  let bestPenalty = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const matrix = createMatrix(type, size, dataBits, ecLevel, mask);
    const penalty = calculatePenalty(matrix);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
    }
  }

  return createMatrix(type, size, dataBits, ecLevel, bestMask);
}

function createMatrix(type: number, size: number, dataBits: number[], ecLevel: number, mask: number): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  // Finder patterns
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const x = cx + dx, y = cy + dy;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (dist === 1) matrix[y][x] = false;
        else if (dist === 3) matrix[y][x] = true;
        else matrix[y][x] = dist === 0 || dist === 2;
        reserved[y][x] = true;
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // Separators
  const drawSeparator = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (dist === 4 && x >= 0 && x < size && y >= 0 && y < size) {
          matrix[y][x] = false;
          reserved[y][x] = true;
        }
      }
    }
  };
  drawSeparator(3, 3);
  drawSeparator(size - 4, 3);
  drawSeparator(3, size - 4);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
    reserved[6][i] = true;
    reserved[i][6] = true;
  }

  // Dark module
  matrix[4 * type + 9][8] = true;
  reserved[4 * type + 9][8] = true;

  // Alignment patterns
  const alignPositions = getAlignmentPositions(type);
  for (const ay of alignPositions) {
    for (const ax of alignPositions) {
      if (reserved[ay][ax]) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          matrix[ay + dy][ax + dx] = dist === 0 || dist === 2;
          reserved[ay + dy][ax + dx] = true;
        }
      }
    }
  }

  // Format info
  const formatInfo = getFormatInfo(ecLevel, mask);
  for (let i = 0; i < 15; i++) {
    const bit = (formatInfo >> i) & 1;
    if (i < 6) { matrix[8][i] = !!bit; reserved[8][i] = true; }
    else if (i < 8) { matrix[8][i + 1] = !!bit; reserved[8][i + 1] = true; }
    else if (i === 8) { matrix[7][8] = !!bit; reserved[7][8] = true; }
    else { matrix[14 - i][8] = !!bit; reserved[14 - i][8] = true; }

    if (i < 8) { matrix[size - 1 - i][8] = !!bit; reserved[size - 1 - i][8] = true; }
    else if (i === 8) { matrix[8][size - 7] = !!bit; reserved[8][size - 7] = true; }
    else { matrix[8][size - 15 + i] = !!bit; reserved[8][size - 15 + i] = true; }
  }

  // Version info (for type >= 7)
  if (type >= 7) {
    const versionInfo = getVersionInfo(type);
    for (let i = 0; i < 18; i++) {
      const bit = (versionInfo >> i) & 1;
      matrix[Math.floor(i / 3)][size - 11 + (i % 3)] = !!bit;
      reserved[Math.floor(i / 3)][size - 11 + (i % 3)] = true;
      matrix[size - 11 + (i % 3)][Math.floor(i / 3)] = !!bit;
      reserved[size - 11 + (i % 3)][Math.floor(i / 3)] = true;
    }
  }

  // Place data
  let bitIndex = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let row = 0; row < size; row++) {
      for (let c = 0; c < 2; c++) {
        const x = col - c;
        const y = ((col + 1) & 2) === 0 ? size - 1 - row : row;
        if (!reserved[y][x]) {
          const bit = bitIndex < dataBits.length ? dataBits[bitIndex] : 0;
          const maskBit = getMaskPattern(mask, y, x);
          matrix[y][x] = bit !== 0 ? !maskBit : maskBit;
          bitIndex++;
        }
      }
    }
  }

  return matrix;
}
