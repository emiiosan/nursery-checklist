// ─── Types ────────────────────────────────────────────────────────
export interface Garden {
  id: string;
  name: string;
  visitDate: string;
  checked: Record<string, boolean>;
  scores: Record<string, number>;
  memo: string;
}

export interface FamilyData {
  pin: string;
  gardens: Garden[];
  updatedAt: number;
}

// ─── Checklist categories ─────────────────────────────────────────
export const CHECKLIST_CATEGORIES = [
  {
    id: "environment", label: "🏠 施設・環境", color: "#f9a825",
    items: [
      "施設全体が清潔に保たれているか",
      "採光・換気が十分か",
      "トイレや手洗い場が子どもの目線に合っているか",
      "乳児と幼児の部屋が分かれているか",
      "プールはあるか",
      "ベビーカー・自転車置き場はあるか",
      "抱っこ紐置きなどのロッカーはあるか",
      "セキュリティ対策（門扉の施錠など）が整っているか",
      "災害時の避難経路・避難訓練の対応はどうか",
      "移転の予定はないか",
    ],
  },
  {
    id: "staff", label: "👩‍🏫 保育士・スタッフ", color: "#e91e8c",
    items: [
      "子どもへの接し方・コミュニケーションが温かいか",
      "保育士同士の雰囲気・関係性は良さそうか",
      "保育士の人数は市の規定より多いか",
      "男性保育士の人数・女児への接し方はどうか",
      "看護師は常駐しているか",
      "スタッフの定着率はどうか（離職率を確認）",
      "園長・主任と話しやすい雰囲気があるか",
    ],
  },
  {
    id: "childcare", label: "🍼 保育内容・教育方針", color: "#43a047",
    items: [
      "保育方針・教育理念が明確に説明されているか",
      "モンテッソーリ教育など特色ある教育はあるか",
      "英語・体操・リトミックなどのプログラムはあるか",
      "公園・外遊びにどのくらいの頻度で行くか",
      "年齢に合った制作物・活動が行われているか",
      "午睡（お昼寝）の管理はどのように行われているか",
      "汗をかいた後のシャワー・お着替えの対応はあるか",
    ],
  },
  {
    id: "meal", label: "🍱 給食・おやつ", color: "#ff7043",
    items: [
      "給食は園内調理か外部委託か",
      "おやつは手作りか市販か",
      "母乳を預けられるか・使用ミルクのブランドは何か",
      "アレルギー対応の方針はどうか",
      "給食・おやつのメニューを事前に確認できるか",
    ],
  },
  {
    id: "illness", label: "🤒 体調不良・呼び出し基準", color: "#8e24aa",
    items: [
      "何度から呼び出しになるか",
      "様子を見る時間・判断フローはあるか",
      "病児・病後児保育の対応はあるか",
    ],
  },
  {
    id: "communication", label: "📋 連絡・保護者対応", color: "#1e88e5",
    items: [
      "連絡ツールはアプリか紙の連絡帳か",
      "写真販売・フォト共有サービスはあるか",
      "緊急時の連絡体制は整っているか",
      "保護者会・個人面談の頻度はどうか",
      "保育参観への参加は可能か",
      "登降園時に子どもの様子を伝えてもらえるか",
    ],
  },
  {
    id: "practical", label: "🎒 実務・費用・持ち物", color: "#00897b",
    items: [
      "保育料・実費の内訳を確認したか",
      "おむつ・エプロンなどのサブスクリプションサービスはあるか",
      "慣らし保育のスケジュールはどうか",
      "0歳児の保育時間はどうか",
    ],
  },
  {
    id: "extended", label: "⏰ 延長保育・送迎", color: "#546e7a",
    items: [
      "延長保育の時間・料金はどうか",
      "延長保育の利用者割合はどのくらいか",
      "延長保育に対する園の考え方はどうか",
      "ファミサポ・シッターによる送迎は可能か",
      "送迎方法（徒歩・自転車・車）は可能か",
    ],
  },
  {
    id: "events", label: "🎉 イベント・行事", color: "#c0392b",
    items: [
      "保護者参加のイベント数はどのくらいか",
      "運動会・発表会は土日開催か",
    ],
  },
  {
    id: "impression", label: "✨ 全体的な印象", color: "#f06292",
    items: [
      "園全体の雰囲気が明るいか",
      "子どもたちが楽しそうに過ごしているか",
      "質問に丁寧に答えてもらえたか",
      "「ここに預けたい」と直感的に感じたか",
    ],
  },
] as const;

// ─── Score categories (100pts total) ─────────────────────────────
export const SCORE_CATEGORIES = [
  {
    id: "sc_staff", label: "👩‍🏫 保育士・スタッフ", color: "#e91e8c", maxPoints: 25,
    criteria: [
      { id: "s1", label: "子どもへの接し方・コミュニケーション", max: 10 },
      { id: "s2", label: "保育士同士の雰囲気", max: 5 },
      { id: "s3", label: "保育士の人数（規定より多いか）", max: 5 },
      { id: "s4", label: "看護師の常駐有無", max: 5 },
    ],
  },
  {
    id: "sc_impression", label: "✨ 総合的な雰囲気・印象", color: "#f06292", maxPoints: 20,
    criteria: [
      { id: "i1", label: "園全体の雰囲気・明るさ", max: 10 },
      { id: "i2", label: "子どもたちが楽しそうか", max: 10 },
    ],
  },
  {
    id: "sc_env", label: "🏠 施設・安全・環境", color: "#f9a825", maxPoints: 20,
    criteria: [
      { id: "e1", label: "清潔さ・整理整頓", max: 5 },
      { id: "e2", label: "セキュリティ対策", max: 5 },
      { id: "e3", label: "乳児・幼児の部屋が分かれているか", max: 5 },
      { id: "e4", label: "ベビーカー・自転車置き場など利便性", max: 5 },
    ],
  },
  {
    id: "sc_childcare", label: "🍼 保育・教育内容", color: "#43a047", maxPoints: 20,
    criteria: [
      { id: "c1", label: "保育方針・理念への共感", max: 8 },
      { id: "c2", label: "外遊び・活動の充実度", max: 7 },
      { id: "c3", label: "特色あるプログラム（英語・体操など）", max: 5 },
    ],
  },
  {
    id: "sc_practical", label: "🎒 実務・利便性", color: "#00897b", maxPoints: 15,
    criteria: [
      { id: "p1", label: "延長保育・送迎の柔軟性", max: 5 },
      { id: "p2", label: "連絡ツール・保護者対応の充実度", max: 5 },
      { id: "p3", label: "費用の納得感", max: 5 },
    ],
  },
] as const;

export const TOTAL_CHECKLIST = CHECKLIST_CATEGORIES.reduce((s, c) => s + c.items.length, 0);
export const MAX_SCORE = SCORE_CATEGORIES.reduce((s, c) => s + c.maxPoints, 0); // 100

export function calcTotal(scores: Record<string, number>): number {
  return SCORE_CATEGORIES.reduce((total, cat) =>
    total + cat.criteria.reduce((s, cr) => s + (Number(scores[cr.id]) || 0), 0), 0);
}

export function newGarden(name = ""): Garden {
  return {
    id: Date.now().toString(),
    name,
    visitDate: "",
    checked: {},
    scores: {},
    memo: "",
  };
}
