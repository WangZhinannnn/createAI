export interface KnowledgePoint {
  grade: string;
  topic: string;
  domain: '数与代数' | '图形与几何' | '统计与概率' | '综合与实践';
  difficulty: number;
}

export const KNOWLEDGE_POINTS: KnowledgePoint[] = [
  { grade: '一年级上', topic: '1-10 的认识与加减法', domain: '数与代数', difficulty: 1 },
  { grade: '一年级上', topic: '11-20 各数的认识', domain: '数与代数', difficulty: 1 },
  { grade: '一年级上', topic: '认识图形（立体）', domain: '图形与几何', difficulty: 1 },
  { grade: '一年级下', topic: '20 以内退位减法', domain: '数与代数', difficulty: 2 },
  { grade: '一年级下', topic: '认识图形（平面）', domain: '图形与几何', difficulty: 1 },
  { grade: '一年级下', topic: '100 以内数的认识', domain: '数与代数', difficulty: 2 },
  { grade: '一年级下', topic: '认识人民币', domain: '数与代数', difficulty: 2 },

  { grade: '二年级上', topic: '100 以内加减法（笔算）', domain: '数与代数', difficulty: 2 },
  { grade: '二年级上', topic: '表内乘法（2~9 的乘法口诀）', domain: '数与代数', difficulty: 2 },
  { grade: '二年级上', topic: '长度单位（厘米、米）', domain: '图形与几何', difficulty: 2 },
  { grade: '二年级上', topic: '角的初步认识', domain: '图形与几何', difficulty: 2 },
  { grade: '二年级下', topic: '表内除法', domain: '数与代数', difficulty: 2 },
  { grade: '二年级下', topic: '万以内数的认识', domain: '数与代数', difficulty: 2 },
  { grade: '二年级下', topic: '图形的运动（对称、平移、旋转初步）', domain: '图形与几何', difficulty: 2 },
  { grade: '二年级下', topic: '数据收集整理', domain: '统计与概率', difficulty: 2 },

  { grade: '三年级上', topic: '万以内的加法和减法（笔算）', domain: '数与代数', difficulty: 2 },
  { grade: '三年级上', topic: '多位数乘一位数', domain: '数与代数', difficulty: 3 },
  { grade: '三年级上', topic: '时、分、秒', domain: '数与代数', difficulty: 2 },
  { grade: '三年级上', topic: '长方形和正方形', domain: '图形与几何', difficulty: 2 },
  { grade: '三年级上', topic: '分数的初步认识', domain: '数与代数', difficulty: 3 },
  { grade: '三年级下', topic: '除数是一位数的除法', domain: '数与代数', difficulty: 3 },
  { grade: '三年级下', topic: '两位数乘两位数', domain: '数与代数', difficulty: 3 },
  { grade: '三年级下', topic: '面积（长方形/正方形面积）', domain: '图形与几何', difficulty: 3 },
  { grade: '三年级下', topic: '年、月、日', domain: '数与代数', difficulty: 2 },
  { grade: '三年级下', topic: '小数的初步认识', domain: '数与代数', difficulty: 3 },

  { grade: '四年级上', topic: '大数的认识（亿以内）', domain: '数与代数', difficulty: 3 },
  { grade: '四年级上', topic: '三位数乘两位数', domain: '数与代数', difficulty: 3 },
  { grade: '四年级上', topic: '除数是两位数的除法', domain: '数与代数', difficulty: 4 },
  { grade: '四年级上', topic: '角的度量', domain: '图形与几何', difficulty: 3 },
  { grade: '四年级上', topic: '平行四边形和梯形', domain: '图形与几何', difficulty: 3 },
  { grade: '四年级下', topic: '四则运算与运算定律', domain: '数与代数', difficulty: 4 },
  { grade: '四年级下', topic: '小数的意义和性质', domain: '数与代数', difficulty: 3 },
  { grade: '四年级下', topic: '小数的加法和减法', domain: '数与代数', difficulty: 3 },
  { grade: '四年级下', topic: '三角形', domain: '图形与几何', difficulty: 3 },
  { grade: '四年级下', topic: '平均数与条形统计图', domain: '统计与概率', difficulty: 3 },

  { grade: '五年级上', topic: '小数乘法', domain: '数与代数', difficulty: 4 },
  { grade: '五年级上', topic: '小数除法', domain: '数与代数', difficulty: 4 },
  { grade: '五年级上', topic: '简易方程', domain: '数与代数', difficulty: 4 },
  { grade: '五年级上', topic: '多边形的面积', domain: '图形与几何', difficulty: 4 },
  { grade: '五年级上', topic: '可能性', domain: '统计与概率', difficulty: 3 },
  { grade: '五年级下', topic: '因数与倍数', domain: '数与代数', difficulty: 4 },
  { grade: '五年级下', topic: '长方体和正方体（表面积/体积）', domain: '图形与几何', difficulty: 4 },
  { grade: '五年级下', topic: '分数的意义和性质', domain: '数与代数', difficulty: 4 },
  { grade: '五年级下', topic: '分数的加法和减法', domain: '数与代数', difficulty: 4 },
  { grade: '五年级下', topic: '折线统计图', domain: '统计与概率', difficulty: 3 },

  { grade: '六年级上', topic: '分数乘法', domain: '数与代数', difficulty: 4 },
  { grade: '六年级上', topic: '分数除法', domain: '数与代数', difficulty: 5 },
  { grade: '六年级上', topic: '位置与方向（二）', domain: '图形与几何', difficulty: 4 },
  { grade: '六年级上', topic: '圆（周长/面积）', domain: '图形与几何', difficulty: 5 },
  { grade: '六年级上', topic: '百分数（一）', domain: '数与代数', difficulty: 4 },
  { grade: '六年级上', topic: '扇形统计图', domain: '统计与概率', difficulty: 3 },
  { grade: '六年级下', topic: '负数的初步认识', domain: '数与代数', difficulty: 3 },
  { grade: '六年级下', topic: '百分数（二）·利率/折扣/成数', domain: '数与代数', difficulty: 4 },
  { grade: '六年级下', topic: '圆柱与圆锥', domain: '图形与几何', difficulty: 5 },
  { grade: '六年级下', topic: '比例（正比例/反比例）', domain: '数与代数', difficulty: 5 },
  { grade: '六年级下', topic: '鸽巢问题', domain: '综合与实践', difficulty: 4 },
];

export const GRADE_OPTIONS = [
  '一年级上', '一年级下', '二年级上', '二年级下',
  '三年级上', '三年级下', '四年级上', '四年级下',
  '五年级上', '五年级下', '六年级上', '六年级下',
];

export function getTopicsByGrade(grade: string): KnowledgePoint[] {
  return KNOWLEDGE_POINTS.filter((k) => k.grade === grade);
}
