import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("image") as File | null;
  if (!file) {
    return NextResponse.json({ error: "画像ファイルが必要です" }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString("base64");
  const mediaType = (file.type || "image/jpeg") as
    | "image/jpeg"
    | "image/png"
    | "image/gif"
    | "image/webp";

  const message = await client.messages.create({
    model: "claude-opus-4-7",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mediaType, data: base64 },
          },
          {
            type: "text",
            text: `この納品書・請求書の画像から以下の情報をJSON形式で抽出してください。
フィールドが読み取れない場合はnullを使用してください。

{
  "vendorName": "業者名（文字列）",
  "invoiceDate": "納品日・請求日（YYYY-MM-DD形式）",
  "items": [
    {
      "productName": "商品名",
      "quantity": 数量（整数）,
      "unitPrice": 単価（整数、円）,
      "amount": 金額（整数、円）
    }
  ],
  "totalAmount": 合計金額（整数、円）,
  "note": "備考など（文字列、なければnull）"
}

JSONのみを返してください。説明文は不要です。`,
          },
        ],
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return NextResponse.json({ error: "OCR結果の解析に失敗しました" }, { status: 422 });
  }

  try {
    const result = JSON.parse(jsonMatch[0]);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "JSONの解析に失敗しました" }, { status: 422 });
  }
}
