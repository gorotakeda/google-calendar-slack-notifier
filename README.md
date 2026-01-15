# Google Calendar Slack Notifier

Googleカレンダーの予定を段階的にSlackへ自動通知するシステムです。

## 特徴

- **無料で動作** - Google Apps Scriptを使用、サーバー不要
- **段階的通知** - 15分前・10分前・5分前の3段階で通知
- **Google Meet対応** - 会議リンクをワンクリックで参加可能
- **カスタマイズ可能** - 通知タイミングを自由に設定

## 通知イメージ

```
📅 週次ミーティング
⏰ 14:00 開始（あと15分）
💻 Google Meetに参加

🟡 週次ミーティング
⏰ 14:00 開始（あと10分）
💻 Google Meetに参加

🔴 週次ミーティング
⏰ 14:00 開始（あと5分）
💻 Google Meetに参加
```

## クイックスタート

### 必要なもの

- Googleアカウント
- Slackワークスペースの管理権限

### セットアップ手順

詳細は [SETUP.md](./SETUP.md) を参照してください。

1. **Slack Webhook URLを取得** - Slack Appを作成してIncoming Webhookを有効化
2. **Google Apps Scriptにデプロイ** - `calendar-slack-notifier.gs`をコピー＆ペースト
3. **トリガーを設定** - 5分おきに自動実行

## カスタマイズ

### 通知タイミングを変更

```javascript
// デフォルト: 15分前、10分前、5分前の3回
const NOTIFY_MINUTES_BEFORE_LIST = [15, 10, 5];

// 10分前と5分前の2回だけにする場合
const NOTIFY_MINUTES_BEFORE_LIST = [10, 5];

// 30分前から5分刻みで通知する場合
const NOTIFY_MINUTES_BEFORE_LIST = [30, 25, 20, 15, 10, 5];
```

## ファイル構成

```
├── README.md                    # このファイル
├── SETUP.md                     # 詳細なセットアップガイド
└── calendar-slack-notifier.gs   # メインスクリプト
```

## License

MIT License - 詳細は [LICENSE](./LICENSE) を参照
