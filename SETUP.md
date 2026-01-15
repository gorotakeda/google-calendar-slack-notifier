# Googleカレンダー → Slack 通知システム セットアップガイド

会議の前に段階的にSlackへ自動通知するシステムです。

## 概要

- **技術**: Google Apps Script（無料・サーバー不要）
- **機能**: カレンダーの予定を **15分前・10分前・5分前** の3段階でSlackへ通知
- **対象**: 自分のGoogleカレンダーの予定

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

- 📅 15分前: 準備の合図
- 🟡 10分前: もうすぐ開始
- 🔴 5分前: 急いで参加

---

## Step 1: Slack Webhook URLを取得

### 1-1. Slack Appを作成

1. [Slack API](https://api.slack.com/apps) にアクセス
2. **「Create New App」** をクリック
3. **「From scratch」** を選択
4. アプリ名（例: `Calendar Notifier`）と通知先のワークスペースを選択
5. **「Create App」** をクリック

### 1-2. Incoming Webhookを有効化

1. 左メニューの **「Incoming Webhooks」** をクリック
2. **「Activate Incoming Webhooks」** を **On** に切り替え
3. 下にスクロールして **「Add New Webhook to Workspace」** をクリック
4. 通知を送信したい **チャンネル** を選択（例: `#general` や `#calendar-alerts`）
5. **「許可する」** をクリック

### 1-3. Webhook URLをコピー

**Webhook URL** が表示されます（以下のような形式）:
```
https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

このURLをコピーして保存してください。

---

## Step 2: Google Apps Scriptにデプロイ

### 2-1. 新しいプロジェクトを作成

1. [Google Apps Script](https://script.google.com) にアクセス
2. **「新しいプロジェクト」** をクリック
3. プロジェクト名を変更（例: `Calendar Slack Notifier`）

### 2-2. コードを貼り付け

1. 既存のコード（`function myFunction()...`）をすべて削除
2. `calendar-slack-notifier.gs` の内容をすべてコピー＆ペースト

### 2-3. Webhook URLを設定

コードの上部にある以下の行を編集:
```javascript
const SLACK_WEBHOOK_URL = 'YOUR_SLACK_WEBHOOK_URL_HERE';
```
↓ Step 1で取得したURLに置き換え:
```javascript
const SLACK_WEBHOOK_URL = 'https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXX';
```

### 2-4. 保存

**Ctrl+S** または **ファイル → 保存** で保存

---

## Step 3: テスト実行

### 3-1. テスト通知を送信

1. 上部のドロップダウンで **「testNotification」** を選択
2. **「実行」** ボタンをクリック
3. 初回は権限の承認が必要:
   - 「権限を確認」をクリック
   - 自分のGoogleアカウントを選択
   - 「詳細」→「〇〇（安全ではないページ）に移動」
   - 「許可」をクリック
4. Slackにテストメッセージが届くことを確認

### 3-2. カレンダー取得テスト

1. ドロップダウンで **「testCheckEvents」** を選択
2. **「実行」** をクリック
3. 下部の「実行ログ」に今後1時間の予定が表示される

---

## Step 4: トリガー（自動実行）を設定

### 4-1. 自動設定（推奨）

1. ドロップダウンで **「setupTrigger」** を選択
2. **「実行」** をクリック
3. 5分おきに自動実行されるトリガーが設定される

### 4-2. 手動設定（カスタマイズしたい場合）

1. 左メニューの **時計アイコン（トリガー）** をクリック
2. **「トリガーを追加」** をクリック
3. 以下を設定:
   - 実行する関数: `checkUpcomingEvents`
   - イベントのソース: 時間主導型
   - 時間ベースのトリガーのタイプ: 分ベースのタイマー
   - 間隔: 5分おき
4. **「保存」** をクリック

---

## Step 5: Calendar API を有効化（オプション）

Google Meetリンクを自動取得するには、Calendar APIを有効化します:

1. 左メニューの **「サービス」** の横にある **「+」** をクリック
2. **「Google Calendar API」** を選択
3. **「追加」** をクリック

---

## 動作確認

1. Googleカレンダーで20分後に開始するテスト予定を作成
2. 5分待つ（または `checkUpcomingEvents` を手動実行）
3. 15分前・10分前・5分前の3回、Slackに通知が届くことを確認

---

## カスタマイズ

### 通知タイミングを変更

```javascript
// デフォルト: 15分前、10分前、5分前の3回
const NOTIFY_MINUTES_BEFORE_LIST = [15, 10, 5];

// 10分前と5分前の2回だけにする場合
const NOTIFY_MINUTES_BEFORE_LIST = [10, 5];

// 30分前から5分刻みで通知する場合
const NOTIFY_MINUTES_BEFORE_LIST = [30, 25, 20, 15, 10, 5];

// 1回だけ（10分前のみ）にする場合
const NOTIFY_MINUTES_BEFORE_LIST = [10];
```

### 終日イベントも通知

`checkUpcomingEvents` 関数内の以下をコメントアウト:
```javascript
// if (event.isAllDayEvent()) {
//   return;
// }
```

### 特定のカレンダーのみ対象

```javascript
// デフォルトカレンダーの代わりに特定のカレンダーを使用
const calendar = CalendarApp.getCalendarById('calendar-id@group.calendar.google.com');
```

---

## トラブルシューティング

### 通知が届かない

1. Webhook URLが正しいか確認
2. `testNotification` を実行してテスト
3. 実行ログでエラーを確認

### 権限エラー

1. [Google Apps Script ダッシュボード](https://script.google.com) から権限を再設定
2. プロジェクトを開いて関数を再実行

### 重複通知

キャッシュが正常に動作しているか確認。スクリプトのキャッシュは最大6時間で自動削除されます。

---

## 完成！

これでGoogleカレンダーの会議前に、15分前・10分前・5分前の3段階で自動でSlackに通知が届くようになりました。
