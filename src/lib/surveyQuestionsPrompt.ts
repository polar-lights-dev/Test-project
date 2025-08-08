import { SurveyQuestion } from "@/types/review";

export const defaultSurveyQuestions: SurveyQuestion[] = [
 
  {
    type: "radio",
    label: "来店回数を教えてください",
    options: ["初めて", "2回目", "リピート"],
  },
  {
    type: "checkbox",
    label: "注文されたメニューを選んでください",
    options: [
      "煮干しまぜそば",
      "濃厚つけ麺",
      "飛魚そば",
      "貝だし醤油そば",
      "味噌ラーメン",
    ],
  },
  {
    type: "checkbox",
    label: "サービスの良かったところを選択してください（最大3個まで）",
    options: [
      "笑顔が素敵",
      "元気で活気のある接客",
      "礼儀正しく丁寧な対応",
      "親しみやすいスタッフ",
      "テーブルが常に清潔",
      "配膳がスムーズ",
      "常連にも初めてのお客さんにも優しい",
      "子供用の椅子が用意されている",
    ],
    maxSelections: 3,
  },
  {
    type: "checkbox",
    label: "味について良かったところを選択してください（最大3個まで）",
    options: [
      "濃厚でクリーミー",
      "深みのある味わい",
      "濃厚なのにくどくない",
      "食べ応え満点",
      "魚介の香りがふんわり広がる",
      "とろとろの角煮チャーシュー",
    ],
    maxSelections: 3,
  },
  {
    type: "text",
    label: "自由にご感想をお書きください（任意）",
  },
  
];

export const defaultReviewPrompt = `
Below are survey responses from ramen shop customers.
Based on this content, please create a natural and attractive review of about 200 to 300 characters.
Please make sure to include the following elements naturally in the text:
- Name of the ordered menu
- Characteristics of the taste (from the options)
- Service and atmosphere of the staff
- Place name and search keyword such as "Gotanda" or "Ramen" (must be included)
`;

export const defaultReplyPrompt = `
Below is a review posted by a customer.
As a store, please create a reply that politely conveys your gratitude and sympathy.
・Use polite language
・Use a natural tone with emotion
・Include "またのご来店を心よりお待ちしております。" at the end of the sentence.
・Aim to respond calmly and positively to negative content.
`;
