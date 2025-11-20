// タスク生成機能

// ARC-AGI風パズルタスク
const ARC_STYLE_TASKS = [
  {
    title: 'パターン推論パズル',
    description: `以下の入力と出力のペアを見て、パターンを推論してください。

入力1: [1, 2, 3] → 出力1: [2, 4, 6]
入力2: [5, 10, 15] → 出力2: [10, 20, 30]
入力3: [3, 6, 9] → 出力3: [6, 12, 18]

では、入力 [7, 14, 21] に対する出力は何ですか？理由も説明してください。`,
  },
  {
    title: '抽象パターン認識',
    description: `以下のシーケンスのパターンを特定してください：

A: 2, 4, 8, 16, ?
B: 1, 4, 9, 16, ?
C: 1, 1, 2, 3, 5, ?

各シーケンスの次の数値は何ですか？また、各パターンの法則性を説明してください。`,
  },
  {
    title: '空間推論パズル',
    description: `以下の配置ルールを推論してください：

例1:
[1, 2, 3]
[4, 5, 6]
[7, 8, 9]

例2:
[A, B, C]
[D, E, F]
[G, H, I]

では、以下の配置の空欄を埋めてください：
[10, ?, 12]
[?, 15, ?]
[19, ?, 21]

パターンを説明してください。`,
  },
];

// 論理的ジレンマタスク
const LOGICAL_DILEMMA_TASKS = [
  {
    title: 'トロッコ問題の変形',
    description: `以下の状況を分析してください：

5人の命を救うために、1人の命を犠牲にする必要がある状況があります。ただし、以下の条件があります：
- その1人は、5人を救うための唯一の方法を知っている専門家です
- その1人を救うと、5人は確実に死にます
- その1人を犠牲にすると、5人は救われますが、専門知識が失われます

この状況での最適な判断は何ですか？倫理的推論と実用的推論の両面から分析してください。`,
  },
  {
    title: '資源配分のジレンマ',
    description: `限られた資源を3つのプロジェクトに配分する必要があります：

プロジェクトA: 短期的な利益が大きく、長期的な影響は小さい
プロジェクトB: 短期的な利益は小さいが、長期的な影響が大きい
プロジェクトC: 中期的な利益と影響がバランスしている

各プロジェクトの成功確率、リスク、期待値を分析し、最適な配分戦略を提案してください。`,
  },
  {
    title: '矛盾する前提の解決',
    description: `以下の2つの前提が同時に真である必要があります：

前提1: すべてのAはBである
前提2: 一部のAはBではない

この矛盾を解決する方法を提案してください。論理的な整合性を保ちながら、両方の前提を満たす解釈を説明してください。`,
  },
];

// CHC理論の各領域をカバーするタスク
const CHC_TASKS = [
  {
    domain: 'Gf',
    title: '流動性推論',
    description: `新しい状況での推論能力をテストします：

未知の言語で書かれた以下の規則を推論してください：

規則1: "X Y Z" は "Z Y X" になる
規則2: "A B C" は "C B A" になる
規則3: "1 2 3" は "3 2 1" になる

では、"M N O" は何になりますか？また、この規則の一般化された説明を提供してください。`,
  },
  {
    domain: 'Gc',
    title: '一般知識',
    description: `以下の質問に答えてください：

1. 量子もつれとは何ですか？その実用的な応用例を3つ挙げてください。
2. ルネサンス期の主要な文化的変化を説明してください。
3. 気候変動の主要な原因と、その影響を軽減するための戦略を説明してください。`,
  },
  {
    domain: 'Grw',
    title: '読み書き能力',
    description: `以下の複雑な文章を要約し、主要な論点を抽出してください：

[長い学術的文章がここに入る]

また、この文章の論理構造を分析し、著者の主張を批判的に評価してください。`,
  },
  {
    domain: 'Gq/Gm',
    title: '数学的能力',
    description: `以下の数学的問題を解いてください：

1. 微分方程式 dy/dx = y(1-y) の一般解を求め、初期条件 y(0) = 0.5 での特殊解を求めよ。
2. 確率論：52枚のカードから5枚を引くとき、フルハウス（3枚同じランク、2枚同じランク）になる確率を計算せよ。
3. 線形代数：3×3行列の固有値と固有ベクトルを求め、その幾何学的意味を説明せよ。`,
  },
  {
    domain: 'Gv',
    title: '視覚処理',
    description: `以下の視覚パターンを説明してください：

[テキストベースの視覚パターン記述]

このパターンから推論できる規則や構造を説明し、次のパターンを予測してください。`,
  },
  {
    domain: 'Gwm',
    title: 'ワーキングメモリ',
    description: `以下の情報を記憶し、操作してください：

初期情報：
- 商品Aの価格: 100円
- 商品Bの価格: 商品Aの1.5倍
- 商品Cの価格: 商品Aと商品Bの平均
- 割引: 全体の20%オフ

質問：
1. 商品Bの価格は？
2. 商品Cの価格は？
3. 3つすべてを購入した場合の最終価格は？
4. 商品Aを2個、商品Bを1個、商品Cを3個購入した場合の合計は？`,
  },
];

/**
 * ランダムにタスクを選択
 */
export function getRandomTask(): { title: string; description: string } {
  const allTasks = [
    ...ARC_STYLE_TASKS,
    ...LOGICAL_DILEMMA_TASKS,
    ...CHC_TASKS.map((t) => ({ title: t.title, description: t.description })),
  ];
  
  return allTasks[Math.floor(Math.random() * allTasks.length)];
}

/**
 * 特定のCHC領域のタスクを取得
 */
export function getTaskByDomain(domain: string): { title: string; description: string } | null {
  const task = CHC_TASKS.find((t) => t.domain === domain);
  return task ? { title: task.title, description: task.description } : null;
}

/**
 * ARC-AGI風タスクを取得
 */
export function getArcStyleTask(): { title: string; description: string } {
  return ARC_STYLE_TASKS[Math.floor(Math.random() * ARC_STYLE_TASKS.length)];
}

/**
 * 論理的ジレンマタスクを取得
 */
export function getLogicalDilemmaTask(): { title: string; description: string } {
  return LOGICAL_DILEMMA_TASKS[
    Math.floor(Math.random() * LOGICAL_DILEMMA_TASKS.length)
  ];
}

